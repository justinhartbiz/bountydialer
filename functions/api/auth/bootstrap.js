import { getAuthenticatedUser, supabaseRest } from "../../_lib/supabase.js";
import { json, methodNotAllowed } from "../../_lib/http.js";

function getDesiredRole(user) {
  const role = user.user_metadata?.role || "requester";
  return ["requester", "agent", "admin"].includes(role) ? role : "requester";
}

export async function onRequest(context) {
  if (context.request.method !== "POST") {
    return methodNotAllowed(["POST"]);
  }

  const auth = await getAuthenticatedUser(context.request, context.env);
  if (!auth.ok) return auth.response;

  const desiredRole = getDesiredRole(auth.user);

  try {
    const fullName =
      auth.user.user_metadata?.full_name ||
      auth.user.user_metadata?.name ||
      auth.user.email?.split("@")[0] ||
      null;

    const profile = await supabaseRest("profiles?on_conflict=user_id", context.env, {
      method: "POST",
      headers: {
        Prefer: "resolution=merge-duplicates,return=representation"
      },
      body: {
        user_id: auth.user.id,
        full_name: fullName,
        default_role: desiredRole,
        updated_at: new Date().toISOString()
      }
    });

    let agent = null;
    if (desiredRole === "agent") {
      const existingAgents = await supabaseRest(
        `agents?owner_user_id=eq.${auth.user.id}&limit=1`,
        context.env
      );

      if (existingAgents.length) {
        agent = existingAgents[0];
      } else {
        const insertedAgents = await supabaseRest("agents", context.env, {
          method: "POST",
          headers: {
            Prefer: "return=representation"
          },
          body: {
            id: `agt_${crypto.randomUUID()}`,
            owner_user_id: auth.user.id,
            agent_kind: "human",
            display_name: fullName || auth.user.email,
            status: "applied",
            specialties: [],
            channels: ["email"],
            description: "Created from BountyDialer auth bootstrap.",
            updated_at: new Date().toISOString()
          }
        });
        agent = insertedAgents?.[0] || null;
      }
    }

    return json({
      profile: profile?.[0] || null,
      agent
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
