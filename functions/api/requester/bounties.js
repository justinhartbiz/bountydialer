import { getAuthenticatedUser, supabaseRest } from "../../_lib/supabase.js";
import { json, methodNotAllowed, readJson } from "../../_lib/http.js";
import { stripeRequest } from "../../_lib/stripe.js";

function ensureRequesterRole(user) {
  const role = user.user_metadata?.role || "requester";
  return role === "requester" || role === "admin";
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!["GET", "POST"].includes(request.method)) {
    return methodNotAllowed(["GET", "POST"]);
  }

  const auth = await getAuthenticatedUser(request, env);
  if (!auth.ok) return auth.response;
  if (!ensureRequesterRole(auth.user)) {
    return json({ error: "Requester role required." }, 403);
  }

  try {
    if (request.method === "GET") {
      const bounties = await supabaseRest(
        `bounties?requester_user_id=eq.${auth.user.id}&order=created_at.desc`,
        env
      );

      return json({ bounties });
    }

    const body = await readJson(request);
    if (!body) {
      return json({ error: "Invalid JSON body." }, 400);
    }

    const bountyId = `bou_${crypto.randomUUID()}`;
    const paymentId = `pay_${crypto.randomUUID()}`;

    const bountyAmountCents = Number(body.bounty_amount_cents || 0);
    const platformFeeCents = Number(body.platform_fee_cents || 0);
    const totalAuthorizationCents = Number(body.total_authorization_cents || 0);
    const minimumMinutes = Number(body.minimum_minutes || 20);

    if (!body.target_name || !body.target_company) {
      return json({ error: "Target name and company are required." }, 400);
    }

    if (bountyAmountCents < 15000) {
      return json({ error: "Minimum bounty is $150 for Phase 1." }, 400);
    }

    if (!body.provider_payment_intent_id) {
      return json({ error: "Missing authorized Stripe payment intent." }, 400);
    }

    const paymentIntent = await stripeRequest(
      `payment_intents/${body.provider_payment_intent_id}`,
      env,
      { method: "GET" }
    );

    if (paymentIntent.metadata?.user_id !== auth.user.id) {
      return json({ error: "Payment intent does not belong to this user." }, 403);
    }

    if (Number(paymentIntent.amount) !== totalAuthorizationCents) {
      return json({ error: "Payment intent amount does not match bounty total." }, 400);
    }

    if (paymentIntent.status !== "requires_capture") {
      return json(
        { error: `Payment intent must be authorized for capture. Current status: ${paymentIntent.status}.` },
        400
      );
    }

    const inserted = await supabaseRest("bounties", env, {
      method: "POST",
      headers: {
        Prefer: "return=representation"
      },
      body: {
        id: bountyId,
        requester_user_id: auth.user.id,
        target_name: body.target_name,
        target_company: body.target_company,
        request_type: body.request_type,
        meeting_type: body.meeting_type,
        bounty_amount_cents: bountyAmountCents,
        platform_fee_cents: platformFeeCents,
        notes: body.notes || null,
        success_criteria: {
          minimum_minutes: minimumMinutes
        },
        assignment_mode: "curated_competition",
        max_agent_claims: 3,
        status: "under_review",
        risk_level: "medium"
      }
    });

    await supabaseRest("payments", env, {
      method: "POST",
      headers: {
        Prefer: "return=minimal"
      },
      body: {
        id: paymentId,
        bounty_id: bountyId,
        provider: "stripe",
        provider_payment_intent_id: body.provider_payment_intent_id,
        provider_checkout_session_id: body.provider_checkout_session_id || null,
        authorization_status: "authorized",
        gross_amount_cents: totalAuthorizationCents,
        platform_fee_cents: platformFeeCents
      }
    });

    await supabaseRest("bounty_events", env, {
      method: "POST",
      headers: {
        Prefer: "return=minimal"
      },
      body: {
        id: `evt_${crypto.randomUUID()}`,
        bounty_id: bountyId,
        actor_user_id: auth.user.id,
        event_type: "bounty_submitted",
        payload: {
          via: "requester_app"
        }
      }
    });

    return json({
      bounty: inserted?.[0] || null
    });
  } catch (error) {
    return json(
      {
        error: error.message,
        hint: "If the database is not provisioned yet, apply docs/launch/schema.sql in Supabase first."
      },
      500
    );
  }
}
