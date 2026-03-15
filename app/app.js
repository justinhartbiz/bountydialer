import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const draftStorageKey = "bountydialer-pending-bounty";

const els = {
  authCard: document.getElementById("auth-card"),
  appCard: document.getElementById("app-card"),
  authForm: document.getElementById("auth-form"),
  fullNameLabel: document.getElementById("full-name-label"),
  logoutButton: document.getElementById("logout-button"),
  authMessage: document.getElementById("auth-message"),
  globalMessage: document.getElementById("global-message"),
  sessionMeta: document.getElementById("session-meta"),
  requesterArea: document.getElementById("requester-area"),
  agentArea: document.getElementById("agent-area"),
  adminArea: document.getElementById("admin-area"),
  accountStatus: document.getElementById("account-status"),
  agentStatus: document.getElementById("agent-status"),
  requesterForm: document.getElementById("requester-form"),
  requesterList: document.getElementById("requester-list"),
  paymentSummary: document.getElementById("payment-summary")
};

let supabase;
let session;
let config;
let accountState;

function setButtonBusy(button, isBusy, busyText) {
  if (!button) return;
  if (!button.dataset.defaultText) {
    button.dataset.defaultText = button.textContent;
  }
  button.disabled = isBusy;
  button.textContent = isBusy ? busyText : button.dataset.defaultText;
}

function moneyFromCents(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format((amount || 0) / 100);
}

function setMessage(target, text, tone = "neutral") {
  target.textContent = text || "";
  target.className = `message ${tone}`;
}

function getRole(user) {
  return user?.user_metadata?.role || "requester";
}

function getAccessToken() {
  return session?.access_token;
}

async function api(path, options = {}) {
  const headers = {
    "content-type": "application/json",
    ...(options.headers || {})
  };

  const token = getAccessToken();
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "Request failed.");
  }

  return payload;
}

function renderSignedOut() {
  els.authCard.hidden = false;
  els.appCard.hidden = true;
  els.sessionMeta.textContent = "";
  accountState = null;
  renderAccountState();
}

function renderSignedIn() {
  const user = session.user;
  const role = accountState?.profile?.default_role || getRole(user);

  els.authCard.hidden = true;
  els.appCard.hidden = false;
  els.sessionMeta.textContent = `${user.email} · ${role}`;

  els.requesterArea.hidden = role !== "requester" && role !== "admin";
  els.agentArea.hidden = role !== "agent" && role !== "admin";
  els.adminArea.hidden = role !== "admin";
}

function renderAccountState() {
  if (!accountState) {
    els.accountStatus.innerHTML = "<div>No account state loaded yet.</div>";
    if (els.agentStatus) {
      els.agentStatus.innerHTML = "<div>No agent record loaded yet.</div>";
    }
    return;
  }

  const profile = accountState.profile;
  const agents = accountState.agents || [];
  els.accountStatus.innerHTML = `
    <div><strong>User:</strong> ${accountState.user.email}</div>
    <div><strong>Role:</strong> ${profile?.default_role || accountState.user.role}</div>
    <div><strong>Profile row:</strong> ${profile ? "present" : "missing"}</div>
    <div><strong>Agent rows:</strong> ${agents.length}</div>
  `;

  if (els.agentStatus) {
    if (!agents.length) {
      els.agentStatus.innerHTML = "<div>No agent record attached to this user.</div>";
    } else {
      els.agentStatus.innerHTML = agents.map((agent) => `
        <div><strong>${agent.display_name}</strong> · ${agent.agent_kind} · ${agent.status}</div>
      `).join("");
    }
  }
}

function syncAuthFormMode() {
  const mode = els.authForm.mode.value;
  const isSignup = mode === "signup";
  els.fullNameLabel.hidden = !isSignup;
  els.authForm.fullName.required = isSignup;
}

function renderBounties(items) {
  if (!items.length) {
    els.requesterList.innerHTML = `
      <article class="list-card empty">
        <h3>No bounties yet</h3>
        <p>Your first submitted bounty will show up here after Stripe authorizes the payment method.</p>
      </article>
    `;
    return;
  }

  els.requesterList.innerHTML = items.map((item) => `
    <article class="list-card">
      <div class="pill-row">
        <span class="pill">${item.status.replaceAll("_", " ")}</span>
        <span class="pill">${item.request_type.replaceAll("_", " ")}</span>
        <span class="pill">${item.meeting_type.replaceAll("_", " ")}</span>
      </div>
      <h3>${item.target_name} · ${item.target_company}</h3>
      <p>${moneyFromCents(item.bounty_amount_cents)} bounty</p>
      <p class="muted">${item.notes || "No notes provided."}</p>
    </article>
  `).join("");
}

async function refreshRequesterList() {
  if (!session) return;
  try {
    const payload = await api("/api/requester/bounties", { method: "GET" });
    renderBounties(payload.bounties || []);
  } catch (error) {
    els.requesterList.innerHTML = `
      <article class="list-card empty">
        <h3>Database not ready yet</h3>
        <p>${error.message}</p>
      </article>
    `;
  }
}

async function bootstrapAccount() {
  if (!session) return;

  await api("/api/auth/bootstrap", {
    method: "POST",
    body: JSON.stringify({})
  });

  accountState = await api("/api/auth/me", {
    method: "GET"
  });

  renderSignedIn();
  renderAccountState();
}

function buildDraft(form) {
  const bountyAmountCents = Number(form.amount.value) * 100;
  const platformFeeCents = Math.round(bountyAmountCents * 0.2);

  return {
    target_name: form.targetName.value.trim(),
    target_company: form.targetCompany.value.trim(),
    request_type: form.requestType.value,
    meeting_type: form.meetingType.value,
    bounty_amount_cents: bountyAmountCents,
    platform_fee_cents: platformFeeCents,
    total_authorization_cents: bountyAmountCents + platformFeeCents,
    minimum_minutes: Number(form.minimumMinutes.value),
    notes: form.notes.value.trim()
  };
}

function updatePaymentSummary() {
  const form = els.requesterForm;
  const bountyAmountCents = Number(form.amount.value || 0) * 100;
  const platformFeeCents = Math.round(bountyAmountCents * 0.2);
  const total = bountyAmountCents + platformFeeCents;

  els.paymentSummary.innerHTML = `
    <div><strong>Bounty:</strong> ${moneyFromCents(bountyAmountCents)}</div>
    <div><strong>Platform fee:</strong> ${moneyFromCents(platformFeeCents)}</div>
    <div><strong>Card authorization hold:</strong> ${moneyFromCents(total)}</div>
  `;
}

async function finalizeCheckoutFromUrl() {
  const url = new URL(window.location.href);
  const checkoutState = url.searchParams.get("checkout");
  const sessionId = url.searchParams.get("session_id");

  if (!checkoutState) return;

  if (checkoutState === "cancelled") {
    setMessage(els.globalMessage, "Checkout was cancelled. Your draft bounty is still saved locally.", "warn");
    url.searchParams.delete("checkout");
    window.history.replaceState({}, "", url);
    return;
  }

  if (!sessionId || checkoutState !== "success") return;

  const rawDraft = localStorage.getItem(draftStorageKey);
  if (!rawDraft) {
    setMessage(els.globalMessage, "No pending bounty draft was found after checkout.", "warn");
    return;
  }

  try {
    const draft = JSON.parse(rawDraft);
    const checkout = await api(`/api/stripe/checkout-session?session_id=${encodeURIComponent(sessionId)}`, {
      method: "GET"
    });

    if (!checkout.payment_intent_id) {
      throw new Error("Stripe checkout completed, but no payment intent was returned.");
    }

    await api("/api/requester/bounties", {
      method: "POST",
      body: JSON.stringify({
        ...draft,
        provider_checkout_session_id: checkout.id,
        provider_payment_intent_id: checkout.payment_intent_id
      })
    });

    localStorage.removeItem(draftStorageKey);
    setMessage(els.globalMessage, "Bounty submitted and payment method authorized. It is now in the review queue.", "success");
    await refreshRequesterList();
  } catch (error) {
    setMessage(els.globalMessage, error.message, "error");
  } finally {
    url.searchParams.delete("checkout");
    url.searchParams.delete("session_id");
    window.history.replaceState({}, "", url);
  }
}

async function bootstrap() {
  const response = await fetch("/api/config");
  config = await response.json();
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);

  const sessionResult = await supabase.auth.getSession();
  session = sessionResult.data.session;

  supabase.auth.onAuthStateChange((_event, nextSession) => {
    session = nextSession;
    if (session) {
      bootstrapAccount()
        .then(() => refreshRequesterList())
        .then(() => finalizeCheckoutFromUrl())
        .catch((error) => setMessage(els.globalMessage, error.message, "error"));
    } else {
      renderSignedOut();
    }
  });

  if (session) {
    await bootstrapAccount();
    await refreshRequesterList();
    await finalizeCheckoutFromUrl();
  } else {
    renderSignedOut();
  }
}

els.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const email = form.email.value.trim();
  const password = form.password.value;
  const role = form.role.value;
  const mode = form.mode.value;
  const fullName = form.fullName.value.trim();

  try {
    setButtonBusy(submitButton, true, mode === "signup" ? "Creating account..." : "Signing in...");
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role,
            full_name: fullName || undefined
          }
        }
      });
      if (error) throw error;

      if (data.session) {
        session = data.session;
        await bootstrapAccount();
        await refreshRequesterList();
        setMessage(els.authMessage, "Account created and signed in.", "success");
      } else {
        setMessage(
          els.authMessage,
          "Account created. Email confirmation is likely enabled, so confirm your email and then sign in.",
          "success"
        );
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setMessage(els.authMessage, "Signed in.", "success");
    }
  } catch (error) {
    setMessage(els.authMessage, error.message, "error");
  } finally {
    setButtonBusy(submitButton, false);
  }
});

els.authForm.mode.addEventListener("change", syncAuthFormMode);

els.logoutButton.addEventListener("click", async () => {
  await supabase.auth.signOut();
  setMessage(els.globalMessage, "Signed out.", "neutral");
});

els.requesterForm.addEventListener("input", updatePaymentSummary);
els.requesterForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const draft = buildDraft(form);

  try {
    localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    const payload = await api("/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify(draft)
    });
    window.location.href = payload.checkoutUrl;
  } catch (error) {
    setMessage(els.globalMessage, error.message, "error");
  }
});

updatePaymentSummary();
syncAuthFormMode();
bootstrap().catch((error) => {
  setMessage(els.globalMessage, error.message, "error");
});
