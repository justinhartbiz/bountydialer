import { getAuthenticatedUser } from "../../_lib/supabase.js";
import { json, methodNotAllowed } from "../../_lib/http.js";
import { stripeRequest } from "../../_lib/stripe.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return methodNotAllowed(["GET"]);
  }

  const auth = await getAuthenticatedUser(context.request, context.env);
  if (!auth.ok) return auth.response;

  const url = new URL(context.request.url);
  const sessionId = url.searchParams.get("session_id");
  if (!sessionId) {
    return json({ error: "Missing session_id." }, 400);
  }

  try {
    const session = await stripeRequest(
      `checkout/sessions/${sessionId}?expand[]=payment_intent`,
      context.env,
      { method: "GET" }
    );

    if (session.metadata?.user_id !== auth.user.id) {
      return json({ error: "Session does not belong to this user." }, 403);
    }

    return json({
      id: session.id,
      status: session.status,
      payment_status: session.payment_status,
      payment_intent_id: session.payment_intent?.id || null,
      payment_intent_status: session.payment_intent?.status || null
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
