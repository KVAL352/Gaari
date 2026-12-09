import { error, fail, redirect } from '@sveltejs/kit';
import { supabase } from '#lib/server/supabase';
import { notifyCorrection } from '#lib/server/email';
import { isEditableField } from '#lib/corrections';
import { seedEvents } from '#lib/data/seed-events';
import { erIngenRadFunnet, loggIkkeTilgjengelig } from '#lib/server/ikke-tilgjengelig';
import { seedTillatt } from '#lib/server/seed-tillatt';
import type { GaariEvent } from '#lib/types';
import type { PageServerLoad, Actions } from './$types';

const EVENT_COLUMNS = 'id,slug,title_no,title_en,description_no,description_en,category,date_start,date_end,venue_name,address,bydel,price,ticket_url,source_url,image_url,image_credit,age_group,language,status,is_sold_out,is_canary';

function mapPrice(e: Record<string, unknown>): GaariEvent {
	const price = e.price;
	return {
		...e,
		price: price === '' || price === null ? '' : isNaN(Number(price)) ? price : Number(price)
	} as GaariEvent;
}

export const config = {
	// 7-day ISR on event detail pages: ~1900 unique URLs × 2 languages × crawl-
	// driven revalidation drove ISR Writes 4.5× over Vercel Hobby tier (200K/mo).
	// Event-detail content (title, date, venue, AI desc) is effectively
	// immutable after creation. 7 days cuts writes per URL ~7× vs daily refresh.
	// Listings (homepage/collections) stay at 1h since they're time-sensitive.
	//
	// This is the outer bound, not how fast a correction reaches visitors. The
	// s-maxage below is what actually governs: a page goes stale after an hour,
	// and the next request serves the stale copy while regenerating behind it.
	// So a DB fix shows up within roughly an hour of the first visit after it.
	// There is no on-demand purge — nothing in the repo calls a revalidation
	// endpoint, so don't reach for one when a correction feels slow.
	//
	// ISR lagrer også feilsvar: en 410 ble målt som HIT med økende Age (8. og
	// 9. des 2026). Derfor setter 410- og 503-greinene egne hoder i catch under.
	isr: { expiration: 604800 }
};

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	try {
		// Fetch event by slug
		const { data: event, error: err } = await supabase
			.from('events')
			.select(EVENT_COLUMNS)
			.eq('slug', params.slug)
			.single();

		if (err) throw err;

		const mapped = mapPrice(event);

		// «Flere i samme kategori»: de fire neste som starter fra nå.
		//
		// Uten datofilteret sorterte spørringen hele kategorien stigende og tok
		// de fire eldste radene. Det ble langvarige arrangementer som startet for
		// måneder siden (Testival, 31. aug., med pristeksten «Billetter kommer for
		// salg i august 2026»), på hver eneste side i kategorien. `date_start`,
		// ikke «ikke avsluttet» som forsiden bruker: med bare fire plasser skal
		// de gå til det som kommer, ikke til det som alt har pågått lenge.
		// Lokkeduene (is_canary) holdes ute her som på forsiden og i feedene.
		const relatedPromise = supabase
			.from('events')
			.select(EVENT_COLUMNS)
			.eq('category', mapped.category)
			.eq('status', 'approved')
			.eq('is_canary', false)
			.neq('id', mapped.id)
			.gte('date_start', new Date().toISOString())
			.order('date_start', { ascending: true })
			.limit(4);

		const { data: relatedData } = await relatedPromise;
		const related: GaariEvent[] = (relatedData || []).map(mapPrice);

		setHeaders({
			'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200'
		});

		return { event: mapped, related };
	} catch (dbFeil) {
		// Databasen svarte, men raden finnes ikke: videre til 410/302 under.
		// Alt annet er at databasen ikke svarer. Da skal vi ikke svare 410 («borte,
		// fjern fra indeksen») på en adresse som finnes, men 503 og en logglinje.
		if (!seedTillatt && !erIngenRadFunnet(dbFeil)) {
			loggIkkeTilgjengelig(`arrangement:${params.slug}`, dbFeil);
			// En kort databasefeil skal ikke bli liggende lagret i ISR.
			setHeaders({ 'Cache-Control': 'no-store', 'Vercel-CDN-Cache-Control': 'no-store' });
			throw error(503, 'Arrangementene kan ikke vises akkurat nå');
		}
		// Seed-data bare lokalt.
		const event = seedTillatt ? seedEvents.find(e => e.slug === params.slug) : undefined;
		if (!event) {
			// Check if this looks like an expired event slug (ends with -YYYY-MM-DD)
			const isEventSlug = /\d{4}-\d{2}-\d{2}$/.test(params.slug);
			if (isEventSlug) {
				// Try to find a current event with the same title prefix (handles date corrections)
				const titlePrefix = params.slug.replace(/-\d{4}-\d{2}-\d{2}$/, '');
				const { data: similar } = await supabase
					.from('events')
					.select('slug')
					.like('slug', `${titlePrefix}-%`)
					.eq('status', 'approved')
					.gte('date_start', new Date().toISOString())
					.order('date_start', { ascending: true })
					.limit(1);
				if (similar?.length) {
					const lang = params.lang === 'en' ? 'en' : 'no';
					redirect(301, `/${lang}/events/${similar[0].slug}`);
				}
				// No match: 410 Gone tells search engines to drop it from the index.
				// Lagres bare i 60 s: ellers arver et nytt arrangement med samme slug
				// «avsluttet» i opptil 7 døgn (Check Links rød 6. og 7. des 2026).
				setHeaders({
					'Cache-Control': 'public, max-age=0, s-maxage=60',
					'Vercel-CDN-Cache-Control': 'max-age=60'
				});
				throw error(410, 'This event has ended');
			}
			// Unknown slug: 302 redirect to relevant collection
			const lang = params.lang === 'en' ? 'en' : 'no';
			const fallback = lang === 'no' ? 'denne-helgen' : 'this-weekend';
			redirect(302, `/${lang}/${fallback}`);
		}

		const related = seedEvents
			.filter(e => e.category === event.category && e.id !== event.id && e.status === 'approved')
			.slice(0, 4);

		return { event, related };
	}
};

export const actions: Actions = {
	correction: async ({ request }) => {
		const data = await request.formData();
		const event_id = data.get('event_id');
		const field = data.get('field');
		const suggested_value = data.get('suggested_value');
		const reason = data.get('reason') || null;
		const email = data.get('email') || null;

		if (!event_id || !field || !suggested_value) {
			return fail(400, { correctionError: true });
		}

		// Reject unknown field names at the boundary — only real, editable event
		// columns may be the target of a correction.
		if (!isEditableField(String(field))) {
			return fail(400, { correctionError: true });
		}

		// Length limits to prevent abuse
		const sv = String(suggested_value).slice(0, 1000);
		const r = reason ? String(reason).slice(0, 1000) : null;
		const e = email ? String(email).slice(0, 254) : null;

		const { error: err } = await supabase.from('edit_suggestions').insert({
			event_id,
			field: String(field).slice(0, 100),
			suggested_value: sv,
			reason: r,
			email: e,
			status: 'pending'
		});

		if (err) return fail(500, { correctionError: true });

		const eventTitle = (data.get('event_title') as string) || 'Unknown event';
		const eventSlug = (data.get('event_slug') as string) || '';
		notifyCorrection({
			eventTitle,
			eventSlug,
			field: field as string,
			suggestedValue: suggested_value as string,
			reason: reason as string | null
		}).catch((err) => console.error('Failed to send correction notification:', err));

		return { correctionSuccess: true };
	}
};
