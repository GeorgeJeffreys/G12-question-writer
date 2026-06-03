import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// SERVICE-ROLE client — bypasses RLS. ONLY for the local seed script.
//
// Do NOT import this from any file under src/app or any component. It reads the
// service-role key, which must never reach the browser or Vercel. This module
// throws if the key is missing so a misconfigured environment fails loudly.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "createAdminClient requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
