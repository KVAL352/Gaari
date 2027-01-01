# Kvartalssjekk: sikkerhet

Neste gang: 1. mars 2027 (påminnelse i `scripts/reminders.json`).

## 1. Kjør skriptet

```
cd scripts
npx tsx sikkerhetssjekk.ts
```

Det leser bare. `gh` og `supabase` må være logget inn; ellers blir linja «kunne ikke sjekkes».

## 2. For hånd

- [ ] Roter `ADMIN_PASSWORD` og `ADMIN_SESSION_SECRET`.
- [ ] Roter `CALENDAR_FEED_TOKEN`.
- [ ] Vurder å rotere `GEMINI_API_KEY` og `RESEND_API_KEY`.
- [ ] Les CSP-brudd i Vercel-loggene.
- [ ] Gå gjennom 2FA-lista i `docs/security-2fa-plan.md`.

Skriv aldri verdien av en nøkkel i chatten, i en fil eller i en commit.
