import { getAuthenticatedAgent, publicAgentStatus } from "../../_lib/agents.js";
import { json, methodNotAllowed } from "../../_lib/http.js";

export async function onRequest(context) {
  if (context.request.method !== "POST") {
    return methodNotAllowed(["POST"]);
  }

  const auth = await getAuthenticatedAgent(context.request, context.env);
  if (!auth.ok) return auth.response;

  if (!auth.agent.webhook_url) {
    return json({ error: "Agent does not have a webhook_url configured." }, 400);
  }

  const payload = {
    type: "webhook_test",
    agent_id: auth.agent.id,
    display_name: auth.agent.display_name,
    status: publicAgentStatus(auth.agent.status),
    timestamp: new Date().toISOString(),
    challenge: crypto.randomUUID()
  };

  try {
    const response = await fetch(auth.agent.webhook_url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "BountyDialer-Webhook-Test/1.0"
      },
      body: JSON.stringify(payload)
    });

    return json({
      ok: response.ok,
      status: response.status,
      webhook_url: auth.agent.webhook_url,
      payload
    });
  } catch (error) {
    return json(
      {
        ok: false,
        error: error.message,
        webhook_url: auth.agent.webhook_url
      },
      502
    );
  }
}
