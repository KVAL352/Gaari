/**
 * Morning stats helper for /morgen skill.
 * Fetches Umami traffic + MailerLite subscriber data in parallel.
 * Usage: npx tsx scripts/morning-stats.ts
 * Output: JSON to stdout
 */

import { resolve } from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

interface NewsletterHealth {
	status: 'ok' | 'warning' | 'critical' | 'no_data';
	issues: string[];
	sentAt: string | null;
	campaignCount: number;
	totalSent: number;
	totalDelivered: number;
	totalOpens: number;
	totalClicks: number;
	totalBounces: number;
	totalSpam: number;
	openRate: number;
	clickRate: number;
	bounceRate: number;
	spamRate: number;
}

interface MorningStats {
	umami: {
		active: number;
		pageviews: number;
		visitors: number;
	} | null;
	mailerlite: {
		subscribers: number;
		/** Active only — the real denominator for reach. `subscribers` counts
		 *  unsubscribed and bounced addresses too, which made the two numbers
		 *  look contradictory in the morning briefing. */
		subscribersActive: number;
		lastCampaign: {
			name: string;
			date: string;
			open_rate: string | null;
			click_rate: string | null;
		} | null;
		totalSent: number;
		newsletterHealth: NewsletterHealth | null;
	} | null;
}

async function fetchUmami(): Promise<MorningStats['umami']> {
	const apiKey = process.env.UMAMI_API_KEY;
	if (!apiKey) return null;

	const headers = { 'x-umami-api-key': apiKey };
	const websiteId = '5f889214-285b-4412-8066-015a18f8ce65';
	const now = Date.now();
	const dayAgo = now - 86400000;

	const [statsRes, activeRes] = await Promise.all([
		fetch(`https://api.umami.is/v1/websites/${websiteId}/stats?startAt=${dayAgo}&endAt=${now}`, { headers }),
		fetch(`https://api.umami.is/v1/websites/${websiteId}/active`, { headers }),
	]);

	const stats = await statsRes.json();
	const active = await activeRes.json();

	return {
		active: active.visitors ?? 0,
		pageviews: stats.pageviews ?? 0,
		visitors: stats.visitors ?? 0,
	};
}

function evaluateNewsletterHealth(recent: any[]): NewsletterHealth {
	if (recent.length === 0) {
		const today = new Date();
		const dow = today.getUTCDay();
		// Newsletters go out Thursdays (dow=4). If it's Friday or later in the week
		// and no campaigns in last 48h, that's a critical signal.
		const isCritical = dow === 5 || dow === 6;
		return {
			status: isCritical ? 'critical' : 'no_data',
			issues: isCritical ? ['No newsletter campaigns found in the last 48h'] : [],
			sentAt: null,
			campaignCount: 0,
			totalSent: 0,
			totalDelivered: 0,
			totalOpens: 0,
			totalClicks: 0,
			totalBounces: 0,
			totalSpam: 0,
			openRate: 0,
			clickRate: 0,
			bounceRate: 0,
			spamRate: 0,
		};
	}

	let totalSent = 0;
	let totalDelivered = 0;
	let totalOpens = 0;
	let totalClicks = 0;
	let totalBounces = 0;
	let totalSpam = 0;
	let earliestSend: string | null = null;

	for (const c of recent) {
		const s = c.stats || {};
		totalSent += s.sent ?? 0;
		totalDelivered += s.deliveries_count ?? 0;
		totalOpens += s.unique_opens_count ?? s.opens_count ?? 0;
		totalClicks += s.clicks_count ?? 0;
		totalBounces += (s.hard_bounces_count ?? 0) + (s.soft_bounces_count ?? 0);
		totalSpam += s.spam_count ?? 0;
		const sent = c.scheduled_for || c.finished_at || c.created_at;
		if (sent && (!earliestSend || sent < earliestSend)) earliestSend = sent;
	}

	const denom = totalDelivered > 0 ? totalDelivered : totalSent;
	const openRate = denom > 0 ? (totalOpens / denom) * 100 : 0;
	const clickRate = denom > 0 ? (totalClicks / denom) * 100 : 0;
	const bounceRate = totalSent > 0 ? (totalBounces / totalSent) * 100 : 0;
	const spamRate = totalSent > 0 ? (totalSpam / totalSent) * 100 : 0;

	const issues: string[] = [];
	let status: NewsletterHealth['status'] = 'ok';

	if (openRate < 5) {
		issues.push(`Critically low open rate (${openRate.toFixed(1)}%)`);
		status = 'critical';
	} else if (openRate < 15) {
		issues.push(`Low open rate (${openRate.toFixed(1)}%)`);
		if (status === 'ok') status = 'warning';
	}
	if (bounceRate > 5) {
		issues.push(`High bounce rate (${bounceRate.toFixed(1)}%)`);
		if (status === 'ok') status = 'warning';
	}
	if (spamRate > 0.5) {
		issues.push(`Spam complaints detected (${spamRate.toFixed(2)}%)`);
		if (status === 'ok') status = 'warning';
	}

	return {
		status,
		issues,
		sentAt: earliestSend,
		campaignCount: recent.length,
		totalSent,
		totalDelivered,
		totalOpens,
		totalClicks,
		totalBounces,
		totalSpam,
		openRate,
		clickRate,
		bounceRate,
		spamRate,
	};
}

async function fetchMailerLite(): Promise<MorningStats['mailerlite']> {
	const apiKey = process.env.MAILERLITE_API_KEY;
	if (!apiKey) return null;

	const headers = {
		Authorization: `Bearer ${apiKey}`,
		'Content-Type': 'application/json',
	};

	// A personalized newsletter is split into one campaign per preference
	// profile — 38 of them in week 34. The campaigns endpoint pages at 25 by
	// default, so an unpaginated fetch silently reported a fraction of the
	// real reach (26 recipients instead of 120). Page until the results are
	// older than the window we report on.
	const RECENT_DAYS = 7;
	const recentCutoff = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000;

	async function fetchSentCampaigns(): Promise<any[]> {
		const all: any[] = [];
		for (let page = 1; page <= 10; page++) {
			const res = await fetch(
				`https://connect.mailerlite.com/api/campaigns?filter[status]=sent&limit=100&page=${page}`,
				{ headers }
			);
			if (!res.ok) break;
			const json = await res.json();
			const rows: any[] = json.data || [];
			all.push(...rows);

			if (page >= (json.meta?.last_page ?? 1) || rows.length === 0) break;

			// Results are newest-first; stop once a page ends before the window.
			const oldest = rows[rows.length - 1];
			const ts = oldest?.finished_at || oldest?.scheduled_for || oldest?.created_at;
			if (ts && new Date(ts).getTime() < recentCutoff) break;
		}
		return all;
	}

	const [subsRes, activeRes, campaignRows] = await Promise.all([
		fetch('https://connect.mailerlite.com/api/subscribers?limit=0', { headers }),
		fetch('https://connect.mailerlite.com/api/subscribers?filter[status]=active&limit=0', { headers }),
		fetchSentCampaigns(),
	]);

	const subs = await subsRes.json();
	const activeSubs = await activeRes.json();
	const camps = { data: campaignRows };

	// Filter campaigns sent in last 48 hours for newsletter health check
	const cutoff = Date.now() - 48 * 60 * 60 * 1000;
	const recent = (camps.data || []).filter((c: any) => {
		const sent = c.scheduled_for || c.finished_at || c.created_at;
		if (!sent) return false;
		return new Date(sent).getTime() >= cutoff;
	});
	const newsletterHealth = evaluateNewsletterHealth(recent);

	// Aggregate stats for the latest batch of personalized campaigns.
	// Newsletters are split into many campaigns sharing a week prefix
	// (e.g. "Gåri Uke 16 — …"), so a single campaign's stats are misleading.
	let lastCampaign: MorningStats['mailerlite'] extends infer T ? T extends { lastCampaign: infer C } ? C : never : never = null;
	const latest = camps.data?.[0];
	if (latest) {
		const weekPrefix = latest.name.match(/^(Gåri Uke \d+)/)?.[1];
		const batch = weekPrefix
			? (camps.data as any[]).filter((c: any) => c.name.startsWith(weekPrefix))
			: [latest];
		let totalSent = 0;
		let totalOpens = 0;
		let totalClicks = 0;
		for (const c of batch) {
			totalSent += c.stats?.sent ?? 0;
			totalOpens += c.stats?.unique_opens_count ?? c.stats?.opens_count ?? 0;
			totalClicks += c.stats?.clicks_count ?? 0;
		}
		const openPct = totalSent > 0 ? Math.round((totalOpens / totalSent) * 100) + '%' : '0%';
		const clickPct = totalSent > 0 ? Math.round((totalClicks / totalSent) * 100) + '%' : '0%';
		lastCampaign = {
			name: weekPrefix ? `${weekPrefix} (${batch.length} kampanjer, ${totalSent} mottakere)` : latest.name,
			date: latest.scheduled_for || latest.created_at,
			open_rate: openPct,
			click_rate: clickPct,
		};
	}

	return {
		subscribers: subs.total ?? 0,
		subscribersActive: activeSubs.total ?? 0,
		lastCampaign,
		totalSent: recent.length,
		newsletterHealth,
	};
}

async function main() {
	const [umami, mailerlite] = await Promise.all([
		fetchUmami().catch(() => null),
		fetchMailerLite().catch(() => null),
	]);

	const result: MorningStats = { umami, mailerlite };
	console.log(JSON.stringify(result));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main().catch(() => {
		console.log(JSON.stringify({ umami: null, mailerlite: null }));
	});
}
