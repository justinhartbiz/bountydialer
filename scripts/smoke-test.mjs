import fs from "node:fs/promises";

const env = await loadEnvFile(new URL("../.dev.vars", import.meta.url));

const config = {
  siteUrl: env.SITE_URL || "https://bountydialer.pages.dev",
  supabaseUrl: env.SUPABASE_URL,
  anonKey: env.SUPABASE_ANON_KEY,
  serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY
};

if (!config.supabaseUrl || !config.anonKey || !config.serviceRoleKey) {
  console.error("Missing Supabase config in .dev.vars");
  process.exit(1);
}

const runId = Date.now();
const requesterEmail = `codex.requester.${runId}@gmail.com`;
const agentEmail = `codex.agent.${runId}@gmail.com`;
const password = "BountyDialer!123";

async function loadEnvFile(fileUrl) {
  try {
    const text = await fs.readFile(fileUrl, "utf8");
    return Object.fromEntries(
      text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#"))
        .map((line) => {
          const index = line.indexOf("=");
          return [line.slice(0, index), line.slice(index + 1)];
        })
    );
  } catch {
    return {};
  }
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(`${url} -> ${response.status}: ${JSON.stringify(data)}`);
  }

  return data;
}

async function createAdminUser(email, role, fullName) {
  return requestJson(`${config.supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: config.serviceRoleKey,
      authorization: `Bearer ${config.serviceRoleKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role,
        full_name: fullName
      }
    })
  });
}

async function signIn(email) {
  return requestJson(`${config.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: config.anonKey,
      "content-type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });
}

async function appRequest(path, token, options = {}) {
  return requestJson(`${config.siteUrl}${path}`, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...(options.headers || {})
    }
  });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

console.log("Running BountyDialer smoke test against", config.siteUrl);

const health = await requestJson(`${config.siteUrl}/api/health`);
assert(health.ok === true, "Health endpoint failed");
console.log("OK  health");

await createAdminUser(requesterEmail, "requester", "Smoke Requester");
const requesterSession = await signIn(requesterEmail);
const requesterToken = requesterSession.access_token;
assert(requesterToken, "Requester sign-in did not return an access token");
console.log("OK  requester auth");

const requesterBootstrap = await appRequest("/api/auth/bootstrap", requesterToken, {
  method: "POST",
  body: "{}"
});
assert(requesterBootstrap.profile?.default_role === "requester", "Requester bootstrap did not create requester profile");
console.log("OK  requester bootstrap");

const requesterCheckout = await appRequest("/api/stripe/create-checkout-session", requesterToken, {
  method: "POST",
  body: JSON.stringify({
    target_name: "Morgan Lee",
    target_company: "Northstar Security",
    request_type: "enterprise_sales",
    meeting_type: "video",
    bounty_amount_cents: 50000,
    minimum_minutes: 20,
    notes: "Smoke test bounty."
  })
});
assert(typeof requesterCheckout.checkoutUrl === "string" && requesterCheckout.checkoutUrl.includes("checkout.stripe.com"), "Checkout session was not created");
console.log("OK  stripe checkout session");

await createAdminUser(agentEmail, "agent", "Smoke Agent");
const agentSession = await signIn(agentEmail);
const agentToken = agentSession.access_token;
assert(agentToken, "Agent sign-in did not return an access token");
console.log("OK  agent auth");

const agentBootstrap = await appRequest("/api/auth/bootstrap", agentToken, {
  method: "POST",
  body: "{}"
});
assert(agentBootstrap.profile?.default_role === "agent", "Agent bootstrap did not create agent profile");
assert(agentBootstrap.agent?.agent_kind === "human", "Agent bootstrap did not create agent row");
console.log("OK  agent bootstrap");

console.log("Smoke test passed.");
