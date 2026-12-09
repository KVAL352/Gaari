# Scraper Sources

## General aggregators
| Source | File | Method |
|--------|------|--------|
| Bergen Kommune | `bergenkommune.ts` | AJAX `GetFilteredEventList` + detail pages. Uses billett detail URLs directly as ticket_url (not resolveTicketUrl). |
| StudentBergen | `studentbergen.ts` | JSON API `/api/calendar.json` |
| Bergen Live | `bergenlive.ts` | HTML scrape |

## Community calendars
| Source | File | Method |
|--------|------|--------|
| Hva skjer i Loddefjord | `loddefjord.ts` | AJAX endpoint `/wwdok/37199-0.html?type=items&datefrom=...`. Image URL pattern `/irisimage/{id}/{id}.jpg?maxheight=720`. 200+ events, Laksevåg bydel. Kilden bruker JS-basert navigering uten per-event URL — `source_url` lagres som `https://hvaskjeriloddefjord.no/#{urlText}` (fragment for unik dedup), `ticket_url` er arrangørens `url`-felt fra JSON eller forsiden som fallback. |

**Disabled scrapers:**
- ~~BarnasNorge~~ (`barnasnorge.ts`) — disabled Feb 25, 2026. All venues covered by dedicated scrapers. Issues: AI-generated stock images from Webflow CDN, address-based venue names, complex URL resolution.
- ~~Kulturikveld~~ — removed (unreliable, file deleted).
- ~~Eventbrite~~ (`eventbrite.ts`) — disabled Apr 6, 2026. Cloudflare blocks GHA datacenter IPs. Search API deprecated (Dec 2019). Low value (~2 events/day, most covered by other scrapers).

## Ticket platforms
| Source | File | Method |
|--------|------|--------|
| TicketCo | `ticketco.ts` | Multi-venue subdomains (Hulen, Kvarteret, Madam Felle, Landmark, Statsraad Lehmkuhl, Swing 'n Sweet, Mandelhuset, Bergen Pride, etc.) |
| Billetto | `billetto.ts` | Algolia API geo-search (25km Bergen radius) |
| Hoopla | `hoopla.ts` | Hoopla events platform |

## Performance venues
| Source | File | Method |
|--------|------|--------|
| Den Nationale Scene | `dns.ts` | HTML |
| Grieghallen | `grieghallen.ts` | HTML/JSON |
| Ole Bull Huset | `olebull.ts` | HTML |
| USF Verftet | `usfverftet.ts` | HTML |
| Forum Scene | `forumscene.ts` | HTML |
| Cornerteateret | `cornerteateret.ts` | HTML |
| Det Vestnorske Teateret | `dvrtvest.ts` | HTML |
| Bergen Internasjonale Teater (BIT) | `bitteater.ts` | HTML |
| Carte Blanche | `carteblanche.ts` | HTML |
| Bergen Filharmoniske | `harmonien.ts` | HTML |
| Fyllingsdalen Teater | `fyllingsdalenteater.ts` | HTML (EasyTicket select dropdown) |
| Ostre | `ostre.ts` | HTML calendar page (ekko.no/ostre) |

## Arts, culture & literature
| Source | File | Method |
|--------|------|--------|
| Bergen Kunsthall | `kunsthall.ts` | HTML |
| KODE | `kode.ts` | HTML |
| Litteraturhuset | `litthusbergen.ts` | HTML |
| Media City Bergen | `mediacity.ts` | HTML |
| BEK | `bek.ts` | WordPress REST API (`/wp-json/`) |
| Bergen Filmklubb | `bergenfilmklubb.ts` | HTML |
| Visningsrommet USF | `visningsromusf.ts` | HTML forsiden. Seasonal — programmet oppdateres halvårlig, returnerer 0 events graceful mellom semestre. |

## Libraries, museums & landmarks
| Source | File | Method |
|--------|------|--------|
| Akvariet i Bergen | `akvariet.ts` | Daily activity calendar (14-day lookahead) + dedicated overnatting article page |
| Bergen Bibliotek | `bergenbibliotek.ts` | HTML |
| Bymuseet i Bergen | `bymuseet.ts` | WordPress HTML, event sitemap |
| Museum Vest | `museumvest.ts` | Sitemap discovery + detail page scraping (3 Bergen museums) |
| Floyen | `floyen.ts` | HTML |

## Food, nightlife & recreation
| Source | File | Method |
|--------|------|--------|
| Bergen Kjott | `bergenkjott.ts` | RSS feed (`?format=rss`) + per-event JSON-LD Event schema. Tidligere `?format=json`, byttet 2026-05-28 da robots.txt blokkerer `/*?format=json`. |
| Colonialen | `colonialen.ts` | HTML |
| Rabrent | `raabrent.ts` | HTML |
| Paint'n Sip | `paintnsip.ts` | HTML |
| Brettspill-cafe | `brettspill.ts` | HTML |
| Bjorgvin Blues Club | `bjorgvinblues.ts` | HTML |
| Nordnes Sjobad | `nordnessjobad.ts` | HTML |
| O'Connor's Irish Pub | `oconnors.ts` | HTML (event cards with `<time datetime>`) |
| GG Bergen | `ggbergen.ts` | Google Calendar iCal feeds (3 public calendars, 30-day lookahead) |
| Neverland Gaming | `nvlb.ts` | nvlb.no/arrangementer.php, ett kall, Cheerio. Fast bydel Åsane. Aldri paamelding.php |
| Stene Matglede | `stenematglede.ts` | Squarespace eventlist (cooking courses, food events) |
| Swing 'n Sweet Jazzclub | `swingnsweetjazzclub.ts` | HTML (jazz events) |
| Bodega | `bodega.ts` | Google Calendar JSON API (public calendar, filters non-public events) |
| Bookibud | `bookibud.ts` | Partner REST API (bearer token, paginated). Bergen Street Food + Standup Bergen. Groups day-rows by `eventId`; prefixes big-screen football/F1 with «Storskjerm: » to avoid a dedup collision with `brann.ts` |

## Sports & outdoor
| Source | File | Method |
|--------|------|--------|
| SK Brann | `brann.ts` | HTML table (match schedule) |
| DNT Bergen | `dnt.ts` | HTML (guided tours) |
| Studio Vertikal | `studiovertikal.ts` | **Generator, ingen nettverkskall.** Booking går via GoActiveBooking/BRP uten offentlig programside. Tidene er oppgitt skriftlig av arrangøren 2026-07-01, som også ga tillatelse til innlegging (korrespondansen ligger i Avtaler). Seniorklatring genereres rullerende 8 uker frem (torsdager, kl. 11:00 t.o.m. 2026-08-06 pga sommeråpningstid, deretter kl. 10:00). Familiedager er fire faste lørdager med `hhmm: null` inntil arrangøren bekrefter klokkeslett — de hoppes over til feltet er fylt. `source_url` får dato som fragment (`/seniorklatring/#2026-08-06`) siden én side dekker alle øktene. |

## Festivals
| Source | File | Method |
|--------|------|--------|
| Borealis | `borealis.ts` | WordPress schedule tables, program listing page |
| Festspillene | `festspillene.ts` | HTML |
| Bergenfest | `bergenfest.ts` | HTML |
| Nattjazz | `nattjazz.ts` | Wix CMS JSON embedded in `/spilleplan2026` (slug-anchored, 1500-char field window) |
| Beyond the Gates | `beyondthegates.ts` | Squarespace menu blocks |
| VVV (climate festival) | `vvv.ts` | Squarespace carousel |
| Bergen Pride | `bergenpride.ts` | Vev SPA HTML (daily program pages) + TicketCo subdomain |
| BIFF | `biff.ts` | Filmgrail embedded JSON (Mars platform) |
| Jungelfest | `jungelfest.ts` | TicketCo umbrella event description |
| Generasjonsfestivalen | `generasjonsfestivalen.ts` | HTML program page, category-based classification |

## Other
| Source | File | Method |
|--------|------|--------|
| Det Akademiske Kvarter | `kvarteret.ts` | samfunnetibergen.no: sitemap + JSON-LD (schema.org/Event), UTC til lokal tid, bare 5xxx, hopper over velkomstuke/fadder/avlyst. Gammel `kvarteret.no/api/events` er død (404). Også dekket av TicketCo |
| Kulturhuset i Bergen | `kulturhusetibergen.ts` | Squarespace eventlist, room extraction |
| Bergen Chamber | `bergenchamber.ts` | HTML |
| ~~Oseana~~ | `oseana.ts` | DISABLED 2026-04-17 — outside Bergen coverage area |
