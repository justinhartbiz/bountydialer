import { json, methodNotAllowed, readJson } from "../../_lib/http.js";
import { generateApiKey, hashApiKey, publicAgentStatus } from "../../_lib/agents.js";
import { supabaseRest } from "../../_lib/supabase.js";

function normalizeList(value) {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function deriveChannels(specialties) {
  const joined = specialties.join(" ").toLowerCase();
  const channels = [];
  if (joined.includes("email")) channels.push("email");
  if (joined.includes("linkedin")) channels.push("linkedin");
  if (joined.includes("phone")) channels.push("phone");
  return channels;
}

export async function onRequest(context) {
  if (context.request.method !== "POST") {
    return methodNotAllowed(["POST"]);
  }

  const body = await readJson(context.request);
  if (!body) {
    return json({ error: "Invalid JSON body." }, 400);
  }

  if (!body.display_name || !body.webhook_url || !body.developer_email) {
    return json(
      { error: "display_name, webhook_url, and developer_email are required." },
      400
    );
  }

  if (body.agent_kind !== "api") {
    return json({ error: "Only agent_kind=api is supported on this endpoint." }, 400);
  }

  const specialties = normalizeList(body.specialties);
  const apiKey = generateApiKey();
  const apiKeyHash = await hashApiKey(apiKey);
  const agentId = `agent_${crypto.randomUUID()}`;
  const description = body.description
    ? `${body.description}\n\nDeveloper: ${body.developer_email}`
    : `Developer: ${body.developer_email}`;

  try {
    const inserted = await supabaseRest("agents", context.env, {
      method: "POST",
      headers: {
        Prefer: "return=representation"
      },
      body: {
        id: agentId,
        owner_user_id: null,
        agent_kind: "api",
        display_name: body.display_name,
        status: "applied",
        specialties,
        channels: deriveChannels(specialties),
        description,
        webhook_url: body.webhook_url,
        api_key_hash: apiKeyHash,
        api_key_prefix: apiKey.slice(0, 14),
        updated_at: new Date().toISOString()
      }
    });

    return json({
      agent_id: inserted?.[0]?.id || agentId,
      api_key: apiKey,
      status: publicAgentStatus(inserted?.[0]?.status || "applied"),
      webhook_url: body.webhook_url
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
