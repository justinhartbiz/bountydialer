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
  if (!body?.claim_id || !body?.proof_type) {
    return json({ error: "claim_id and proof_type are required." }, 400);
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
    const proofId = `prf_${crypto.randomUUID()}`;

    const inserted = await supabaseRest("proof_submissions", context.env, {
      method: "POST",
      headers: {
        Prefer: "return=representation"
      },
      body: {
        id: proofId,
        claim_id: body.claim_id,
        proof_type: body.proof_type,
        meeting_start_at: body.meeting_start_at || null,
        meeting_type: body.meeting_type || null,
        route_summary: body.route_summary || null,
        evidence_urls: Array.isArray(body.evidence_urls) ? body.evidence_urls : [],
        status: "submitted"
      }
    });

    await supabaseRest(`bounties?id=eq.${claim.bounty_id}`, context.env, {
      method: "PATCH",
      headers: {
        Prefer: "return=minimal"
      },
      body: {
        status: "proof_submitted",
        updated_at: new Date().toISOString()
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
        event_type: "proof_submitted",
        payload: {
          claim_id: body.claim_id,
          proof_id: proofId,
          source: "agent_api"
        }
      }
    });

    return json({
      proof_id: inserted?.[0]?.id || proofId,
      claim_id: body.claim_id,
      status: "submitted"
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
