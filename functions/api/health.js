import { json, methodNotAllowed } from "../_lib/http.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return methodNotAllowed(["GET"]);
  }

  return json({
    ok: true,
    service: "bountydialer",
    time: new Date().toISOString()
  });
}
