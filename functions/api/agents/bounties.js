import { getAuthenticatedAgent } from "../../_lib/agents.js";
import { json, methodNotAllowed } from "../../_lib/http.js";
import { supabaseRest } from "../../_lib/supabase.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return methodNotAllowed(["GET"]);
  }

  const auth = await getAuthenticatedAgent(context.request, context.env);
  if (!auth.ok) return auth.response;

  if (auth.agent.status !== "approved") {
    return json({ error: "Agent is not approved to receive live bounties yet." }, 403);
  }

  try {
    const bounties = await supabaseRest(
      "bounties?status=eq.open_for_claims&order=created_at.asc",
      context.env
    );

    return json({
      agent_id: auth.agent.id,
      bounties
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
