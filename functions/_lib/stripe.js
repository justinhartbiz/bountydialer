function encodeForm(data) {
  const form = new URLSearchParams();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    form.append(key, String(value));
  });
  return form;
}

export async function stripeRequest(path, env, options = {}) {
  const method = options.method || "POST";
  const headers = {
    authorization: `Bearer ${env.STRIPE_SECRET_KEY}`
  };

  let body;
  if (options.form) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    body = encodeForm(options.form);
  }

  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers,
    body
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message || "Stripe request failed.");
  }

  return payload;
}
