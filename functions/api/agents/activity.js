import { getAuthenticatedAgent } from "../../_lib/agents.js";
import { json, methodNotAllowed, readJson } from "../../_lib/http.js";
import { supabaseRest } from "../../_lib/supabase.js";

export async function onRequest(context) {
  if (context.request.method !== "POST") {
    return methodNotAllowed(["POST"]);
  }

  const auth = await getAuthenticatedAgent(context.request, context.env);
  if (!auth.ok) return auth.response;

  const body = await readJson(context.request);
  if (!body?.claim_id || !body?.activity_type || !body?.summary) {
    return json({ error: "claim_id, activity_type, and summary are required." }, 400);
  }

  try {
    const claims = await supabaseRest(
      `bounty_claims?id=eq.${body.claim_id}&agent_id=eq.${auth.agent.id}&limit=1`,
      context.env
    );

    if (!claims.length) {
      return json({ error: "Claim not found for this agent." }, 404);
    }

    const claim = claims[0];
    const activityId = `act_${crypto.randomUUID()}`;

    const inserted = await supabaseRest("claim_activities", context.env, {
      method: "POST",
      headers: {
        Prefer: "return=representation"
      },
      body: {
        id: activityId,
        claim_id: body.claim_id,
        actor_agent_id: auth.agent.id,
        source_type: "agent_api",
        activity_type: body.activity_type,
        channel: body.channel || null,
        summary: body.summary,
        evidence_urls: Array.isArray(body.evidence_urls) ? body.evidence_urls : []
      }
    });

    await supabaseRest("bounty_events", context.env, {
      method: "POST",
      headers: {
        Prefer: "return=minimal"
      },
      body: {
        id: `evt_${crypto.randomUUID()}`,
        bounty_id: claim.bounty_id,
        actor_agent_id: auth.agent.id,
        event_type: "activity_logged",
        payload: {
          claim_id: body.claim_id,
          activity_id: activityId,
          source: "agent_api"
        }
      }
    });

    return json({
      activity_id: inserted?.[0]?.id || activityId,
      claim_id: body.claim_id,
      status: "logged"
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
