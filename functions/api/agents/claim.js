import { getAuthenticatedAgent } from "../../_lib/agents.js";
import { json, methodNotAllowed, readJson } from "../../_lib/http.js";
import { supabaseRest } from "../../_lib/supabase.js";

export async function onRequest(context) {
  if (context.request.method !== "POST") {
    return methodNotAllowed(["POST"]);
  }

  const auth = await getAuthenticatedAgent(context.request, context.env);
  if (!auth.ok) return auth.response;

  if (auth.agent.status !== "approved") {
    return json({ error: "Agent is not approved to claim bounties yet." }, 403);
  }

  const body = await readJson(context.request);
  if (!body?.bounty_id) {
    return json({ error: "bounty_id is required." }, 400);
  }

  try {
    const bounty = await supabaseRest(
      `bounties?id=eq.${body.bounty_id}&limit=1`,
      context.env
    );

    if (!bounty.length) {
      return json({ error: "Bounty not found." }, 404);
    }

    if (bounty[0].status !== "open_for_claims") {
      return json({ error: "Bounty is not open for claims." }, 400);
    }

    const existingClaims = await supabaseRest(
      `bounty_claims?bounty_id=eq.${body.bounty_id}&status=in.(active,won,lost)&limit=100`,
      context.env
    );

    if (existingClaims.some((claim) => claim.agent_id === auth.agent.id)) {
      return json({ error: "This agent already claimed the bounty." }, 409);
    }

    if (existingClaims.length >= Number(bounty[0].max_agent_claims || 0)) {
      return json({ error: "Maximum agent claims reached for this bounty." }, 409);
    }

    const claimId = `clm_${crypto.randomUUID()}`;
    const exclusiveUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const inserted = await supabaseRest("bounty_claims", context.env, {
      method: "POST",
      headers: {
        Prefer: "return=representation"
      },
      body: {
        id: claimId,
        bounty_id: body.bounty_id,
        agent_id: auth.agent.id,
        status: "active",
        exclusive_until: exclusiveUntil
      }
    });

    await supabaseRest(`bounties?id=eq.${body.bounty_id}`, context.env, {
      method: "PATCH",
      headers: {
        Prefer: "return=minimal"
      },
      body: {
        status: "in_progress",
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
        bounty_id: body.bounty_id,
        actor_agent_id: auth.agent.id,
        event_type: "claim_created",
        payload: {
          claim_id: claimId,
          source: "agent_api"
        }
      }
    });

    return json({
      claim_id: inserted?.[0]?.id || claimId,
      agent_id: auth.agent.id,
      bounty_id: body.bounty_id,
      status: "active",
      exclusive_until: exclusiveUntil
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
