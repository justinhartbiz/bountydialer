import { json } from "./http.js";

function getBearerToken(request) {
  const header = request.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" ? token : null;
}

export async function getAuthenticatedUser(request, env) {
  const token = getBearerToken(request);
  if (!token) {
    return {
      ok: false,
      response: json({ error: "Missing bearer token." }, 401)
    };
  }

  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    return {
      ok: false,
      response: json({ error: "Invalid or expired session." }, 401)
    };
  }

  return {
    ok: true,
    token,
    user: await response.json()
  };
}

export async function supabaseRest(path, env, init = {}) {
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    accept: "application/json",
    ...init.headers
  };

  const requestInit = {
    method: init.method || "GET",
    headers
  };

  if (init.body !== undefined) {
    requestInit.body =
      typeof init.body === "string" ? init.body : JSON.stringify(init.body);
    requestInit.headers["content-type"] = "application/json";
  }

  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, requestInit);
  const text = await response.text();

  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      data?.error_description ||
      text ||
      `Supabase request failed with ${response.status}`;
    throw new Error(message);
  }

  return data;
}
