import { createClient } from "@supabase/supabase-js";

const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const configuredKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Keep static page generation from crashing when CI/preview has no Supabase env.
// Real authenticated features still require the project's public URL and key.
export const isSupabaseConfigured = Boolean(configuredUrl && configuredKey);
const supabaseUrl = configuredUrl || "https://placeholder.supabase.co";
const supabaseKey = configuredKey || "placeholder-publishable-key";

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
