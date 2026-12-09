import * as cheerio from 'cheerio';
import { makeSlug, eventExists, insertEvent, fetchHTML, bergenOffset } from '../lib/utils.js';
import { generateDescription } from '../lib/ai-descriptions.js';

// Neverland Gaming (Åsane Ungdomslag), nvlb.no. robots.txt sjekket 2026-12-08 og
// 2026-12-09: /arrangementer.php og /arrangement.php?id=N er tillatt, mens
// /paamelding.php og /reserver-pc.php er Disallow. Vi henter bare oversikten og
// lenker aldri til påmeldingssidene. Oversikten har dato, tittel og pris, så
// detaljsidene (og påmeldingsskjemaet der) trengs ikke.
const SOURCE = 'nvlb';
const BASE = 'https://nvlb.no';
const LIST_URL = `${BASE}/arrangementer.php`;
const VENUE = 'Neverland Gaming, Fysak Åsane';
const ADDRESS = 'Åsane Senter 50B, 5116 Bergen';
// Fast bydel: mapBydel('fysak') gir Årstad, som er feil.
const BYDEL = 'Åsane';

const MONTHS: Record<string, number> = {
	januar: 1, februar: 2, mars: 3, april: 4, mai: 5, juni: 6,
	juli: 7, august: 8, september: 9, oktober: 10, november: 11, desember: 12,
};

/** «10. desember 2026 kl. 10:00» til ISO i UTC, med riktig Bergen-offset. */
export function parseNvlbDate(text: string): string | null {
	const m = text.match(/(\d{1,2})\.\s*([a-zæøå]+)\s+(\d{4})(?:\s+kl\.?\s*(\d{1,2})[:.](\d{2}))?/i);
	if (!m) return null;
	const month = MONTHS[m[2].toLowerCase()];
	if (!month) return null;
	const dateStr = `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
	const hh = (m[4] ?? '12').padStart(2, '0');
	const t = new Date(`${dateStr}T${hh}:${m[5] ?? '00'}:00${bergenOffset(dateStr)}`);
	return isNaN(t.getTime()) ? null : t.toISOString();
}

/** «Gratis» eller «50 kr» fra kortet. Tom streng når kilden ikke oppgir pris. */
export function parseNvlbPrice(text: string): string {
	if (/gratis/i.test(text)) return 'Gratis';
	const m = text.match(/(\d[\d\s]*)\s*kr/i);
	return m ? `${m[1].replace(/\s/g, '')} kr` : '';
}

export interface NvlbCard {
	id: string;
	title: string;
	dateStart: string;
	price: string;
	adult: boolean;
	imageUrl?: string;
}

export function parseList(html: string): NvlbCard[] {
	const $ = cheerio.load(html);
	const cards: NvlbCard[] = [];
	$('article.event-card').each((_, el) => {
		const card = $(el);
		const href = card.find('a[href*="arrangement.php?id="]').attr('href') ?? '';
		const id = href.match(/id=(\d+)/)?.[1];
		const title = card.find('h2').first().text().trim();
		const dateStart = parseNvlbDate(card.find('.eyebrow').first().text());
		if (!id || !title || !dateStart) return;
		const src = card.find('img').attr('src');
		cards.push({
			id,
			title,
			dateStart,
			price: parseNvlbPrice(card.find('strong').last().text()),
			// Kilden skriver 18+ i kortteksten, ikke alltid i tittelen (Warzone Night).
			adult: /\b18\s*\+/.test(card.text()),
			imageUrl: src ? new URL(src, BASE).toString() : undefined,
		});
	});
	return cards;
}

export async function scrape(): Promise<{ found: number; inserted: number }> {
	console.log(`\n[${SOURCE}] Scraping Neverland Gaming...`);
	const html = await fetchHTML(LIST_URL);
	if (!html) {
		console.warn(`[${SOURCE}] Fant ikke ${LIST_URL}`);
		return { found: 0, inserted: 0 };
	}

	const cards = parseList(html);
	let inserted = 0;
	const now = Date.now();

	for (const c of cards) {
		if (new Date(c.dateStart).getTime() < now - 6 * 3600_000) continue;

		const sourceUrl = `${BASE}/arrangement.php?id=${c.id}`;
		if (await eventExists(sourceUrl)) continue;

		// 18+ fra kortteksten. insertEvent ser bare tittel og vår egen beskrivelse.
		const ageGroup = c.adult ? '18+' : 'all';
		const dateStr = c.dateStart.slice(0, 10);

		const aiDesc = await generateDescription({
			title: c.title,
			venue: VENUE,
			category: 'culture',
			date: new Date(c.dateStart),
			price: c.price,
		});

		const ok = await insertEvent({
			slug: makeSlug(c.title.replace(/\s*18\+\s*/g, ' ').trim(), dateStr),
			title_no: c.title,
			description_no: aiDesc.no,
			description_en: aiDesc.en,
			title_en: aiDesc.title_en,
			category: 'culture',
			date_start: c.dateStart,
			venue_name: VENUE,
			address: ADDRESS,
			bydel: BYDEL,
			price: c.price,
			ticket_url: sourceUrl,
			source: SOURCE,
			source_url: sourceUrl,
			image_url: c.imageUrl,
			age_group: ageGroup,
			language: 'no',
			status: 'approved',
		});
		if (ok) {
			console.log(`  + ${c.title} (${dateStr})`);
			inserted++;
		}
	}

	console.log(`[${SOURCE}] Done: found ${cards.length}, inserted ${inserted}`);
	return { found: cards.length, inserted };
}
