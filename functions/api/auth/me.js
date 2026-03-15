import { getAuthenticatedUser, supabaseRest } from "../../_lib/supabase.js";
import { json, methodNotAllowed } from "../../_lib/http.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return methodNotAllowed(["GET"]);
  }

  const auth = await getAuthenticatedUser(context.request, context.env);
  if (!auth.ok) return auth.response;

  try {
    const profile = await supabaseRest(
      `profiles?user_id=eq.${auth.user.id}&limit=1`,
      context.env
    );
    const agents = await supabaseRest(
      `agents?owner_user_id=eq.${auth.user.id}&limit=5`,
      context.env
    );

    return json({
      user: {
        id: auth.user.id,
        email: auth.user.email,
        role: auth.user.user_metadata?.role || "requester"
      },
      profile: profile?.[0] || null,
      agents
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
