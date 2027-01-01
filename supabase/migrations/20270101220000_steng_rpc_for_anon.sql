-- Fjern kjøretilgangen til SECURITY DEFINER-funksjonene for anon og innloggede.
--
-- Supabase Security Advisor flagget tre funksjoner 1. januar 2027. De to
-- loggfunksjonene sto åpne fordi serverkoden kalte dem med anon-nøkkelen, så
-- hvem som helst kunne øke dagens visningsteller. Serveren bruker nå
-- service_role (src/lib/server/promotions.ts), så anon trenger ikke tilgangen.

REVOKE EXECUTE ON FUNCTION log_collection_impression(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION log_placement_impression(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION log_collection_impression(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION log_placement_impression(UUID, TEXT, TEXT) TO service_role;

-- rls_auto_enable() er en hendelsestrigger som ble opprettet utenfor
-- migrasjonene, så den finnes ikke i en fersk database. Triggeren kjører
-- uavhengig av kjøretilgangen.
DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
END
$$;
