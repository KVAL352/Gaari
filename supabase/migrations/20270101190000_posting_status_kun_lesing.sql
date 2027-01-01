-- social_posting_status hadde `FOR ALL TO anon USING (true)`. Anon-nøkkelen er
-- offentlig, så hvem som helst kunne skrive og slette i tabellen direkte, uten
-- å gå innom nettsiden. Å sperre endepunktet alene hjelper derfor ikke.
--
-- Skriving går nå via /admin/posting-status med service role, som ikke berøres
-- av RLS. Anon beholder lesing, fordi /api/posting-status og morgen-skillen
-- bruker den.
--
-- REKKEFØLGE: kjøres ETTER at koden er ute. Kjøres den før, slutter
-- avkryssingen i /r/week/ å virke til koden er på plass.

DROP POLICY IF EXISTS social_posting_status_all ON social_posting_status;
DROP POLICY IF EXISTS social_posting_status_les ON social_posting_status;
CREATE POLICY social_posting_status_les ON social_posting_status
	FOR SELECT TO anon USING (true);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON social_posting_status FROM anon;
