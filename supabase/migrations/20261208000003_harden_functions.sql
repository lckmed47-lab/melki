-- Trigger functions are not API endpoints.
revoke execute on function public.guard_listing(), public.guard_profile(), public.handle_new_user(),
  public.on_listing_change(), public.on_message(), public.on_profile_verified(), public.on_visit(),
  public.on_visit_after(), public.set_conversation_owner()
  from public, anon, authenticated;

alter function public.listing_matches(public.listings, jsonb) set search_path = public;
-- is_admin (used by RLS), increment_views and price_estimate stay callable on purpose.
