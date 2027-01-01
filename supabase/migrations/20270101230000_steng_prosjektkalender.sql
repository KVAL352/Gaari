-- project_calendar hadde `FOR SELECT USING (true)`. Anon-nøkkelen er offentlig,
-- så hvem som helst kunne lese den interne kalenderen direkte fra databasen.
-- Tabellen ble ikke tatt med i 20260821150000_rls_lock_personal_data.sql.
--
-- Service role berøres ikke av RLS og beholder tilgangen.
-- /api/calendar.ics og /admin/calendar leser med anon og slutter å virke.
-- Begge fjernes, så det er med vilje.

DROP POLICY IF EXISTS "anon_read_calendar" ON project_calendar;

REVOKE ALL ON project_calendar FROM anon, authenticated;
