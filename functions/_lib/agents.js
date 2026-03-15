import { json } from "./http.js";
import { supabaseRest } from "./supabase.js";

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashApiKey(apiKey) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(apiKey)
  );
  return toHex(digest);
}

export function generateApiKey() {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(bytes, (value) => alphabet[value % alphabet.length]).join("");
  return `bd_live_${token}`;
}

export function publicAgentStatus(status) {
  return status === "applied" ? "pending_approval" : status;
}

export async function getAuthenticatedAgent(request, env) {
  const header = request.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");

  if (scheme?.toLowerCase() !== "bearer" || !token?.startsWith("bd_live_")) {
    return {
      ok: false,
      response: json({ error: "Missing bot agent API key." }, 401)
    };
  }

  const apiKeyHash = await hashApiKey(token);
  const agents = await supabaseRest(
    `agents?api_key_hash=eq.${apiKeyHash}&limit=1`,
    env
  );

  if (!agents.length) {
    return {
      ok: false,
      response: json({ error: "Invalid agent API key." }, 401)
    };
  }

  return {
    ok: true,
    apiKey: token,
    agent: agents[0]
  };
}
