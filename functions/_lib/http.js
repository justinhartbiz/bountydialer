export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers
    }
  });
}

export function methodNotAllowed(allowed) {
  return json(
    { error: `Method not allowed. Use ${allowed.join(", ")}.` },
    405,
    { Allow: allowed.join(", ") }
  );
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
