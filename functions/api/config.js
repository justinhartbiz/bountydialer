import { json, methodNotAllowed } from "../_lib/http.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return methodNotAllowed(["GET"]);
  }

  return json({
    supabaseUrl: context.env.SUPABASE_URL,
    supabaseAnonKey: context.env.SUPABASE_ANON_KEY,
    stripePublishableKey: context.env.STRIPE_PUBLISHABLE_KEY,
    siteUrl: context.env.SITE_URL || new URL(context.request.url).origin
  });
}
