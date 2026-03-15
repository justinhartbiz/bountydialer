import { getAuthenticatedUser } from "../../_lib/supabase.js";
import { json, methodNotAllowed, readJson } from "../../_lib/http.js";
import { stripeRequest } from "../../_lib/stripe.js";

function calculatePlatformFee(bountyAmountCents) {
  return Math.round(bountyAmountCents * 0.2);
}

export async function onRequest(context) {
  if (context.request.method !== "POST") {
    return methodNotAllowed(["POST"]);
  }

  const auth = await getAuthenticatedUser(context.request, context.env);
  if (!auth.ok) return auth.response;

  const body = await readJson(context.request);
  if (!body) {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const bountyAmountCents = Number(body.bounty_amount_cents || 0);
  if (bountyAmountCents < 15000) {
    return json({ error: "Minimum bounty is $150 for Phase 1." }, 400);
  }

  const platformFeeCents = calculatePlatformFee(bountyAmountCents);
  const totalAuthorizationCents = bountyAmountCents + platformFeeCents;
  const origin = context.env.SITE_URL || new URL(context.request.url).origin;

  try {
    const session = await stripeRequest("checkout/sessions", context.env, {
      form: {
        mode: "payment",
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][product_data][name]": `Bounty for ${body.target_name}`,
        "line_items[0][price_data][product_data][description]": `${body.request_type} · ${body.meeting_type}`,
        "line_items[0][price_data][unit_amount]": bountyAmountCents,
        "line_items[0][quantity]": 1,
        "line_items[1][price_data][currency]": "usd",
        "line_items[1][price_data][product_data][name]": "BountyDialer platform fee",
        "line_items[1][price_data][unit_amount]": platformFeeCents,
        "line_items[1][quantity]": 1,
        customer_email: auth.user.email,
        "payment_intent_data[capture_method]": "manual",
        "payment_intent_data[metadata][user_id]": auth.user.id,
        "payment_intent_data[metadata][target_name]": body.target_name,
        "payment_intent_data[metadata][target_company]": body.target_company,
        "metadata[user_id]": auth.user.id,
        "metadata[target_name]": body.target_name,
        "metadata[target_company]": body.target_company,
        success_url: `${origin}/app/index.html?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/app/index.html?checkout=cancelled`
      }
    });

    return json({
      checkoutUrl: session.url,
      checkoutSessionId: session.id,
      platform_fee_cents: platformFeeCents,
      total_authorization_cents: totalAuthorizationCents
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
