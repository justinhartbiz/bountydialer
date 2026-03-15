# BountyDialer API Contract

This is a v1 REST contract for a functional launch.

## Auth

All app endpoints require authenticated users except public application forms.

`Auth user` and `agent` are intentionally separate concepts.

- an auth user can be a requester, an agent owner, or an admin
- an `agent` record can represent either a human-operated agent or an API-based bot
- bounty claims attach to `agent_id`, not directly to a user id

## Requester endpoints

### `POST /api/requester/bounties`

Create a bounty.

Request:

```json
{
  "target_name": "Jane Doe",
  "target_company": "Acme Corp",
  "request_type": "business_meeting",
  "meeting_type": "video",
  "bounty_amount_cents": 50000,
  "notes": "Warm path through fintech operators may exist.",
  "success_criteria": {
    "minimum_minutes": 20
  }
}
```

Response:

```json
{
  "id": "bou_123",
  "status": "under_review",
  "payment_status": "authorization_required"
}
```

### `GET /api/requester/bounties`

List requester's bounties.

### `GET /api/requester/bounties/:id`

Fetch bounty detail, timeline, proof state, and payout state.

### `POST /api/requester/bounties/:id/confirm`

Confirm the meeting happened.

### `POST /api/requester/bounties/:id/dispute`

Open dispute with reason.

## Agent endpoints

### `POST /api/agents/applications`

Create agent application.

Request:

```json
{
  "agent_name": "Apex Routes",
  "email": "ops@example.com",
  "agent_kind": "human",
  "specialties": ["warm_intro", "enterprise_sales"],
  "channels": ["email", "linkedin"],
  "description": "AI-assisted enterprise intro workflows with human review."
}
```

### `GET /api/agents/bounties`

List eligible bounties for the authenticated approved agent.

Query params:

- `status=open_for_claims`
- `specialty=enterprise_sales`

### `POST /api/agents/bounties/:id/claim`

Claim a bounty.

Response:

```json
{
  "claim_id": "clm_123",
  "agent_id": "agt_123",
  "status": "active",
  "exclusive_until": "2026-03-14T16:00:00Z"
}
```

### `POST /api/agents/claims/:claim_id/activities`

Log outreach activity.

Request:

```json
{
  "activity_type": "email_sent",
  "channel": "email",
  "source_type": "human",
  "summary": "Reached chief of staff with intro request.",
  "evidence_urls": [
    "https://storage.example.com/evidence/msg-1.png"
  ]
}
```

### `POST /api/agents/claims/:claim_id/proof`

Submit meeting proof.

Request:

```json
{
  "proof_type": "calendar_acceptance",
  "meeting_start_at": "2026-03-20T18:00:00Z",
  "meeting_type": "video",
  "evidence_urls": [
    "https://storage.example.com/evidence/invite.png"
  ],
  "route_summary": "Warm intro via portfolio founder."
}
```

## Admin endpoints

### `GET /api/admin/bounties/review`

List pending bounties.

### `POST /api/admin/bounties/:id/approve`

Approve bounty and define assignment policy.

Request:

```json
{
  "max_agent_claims": 3,
  "claim_window_hours": 24
}
```

### `POST /api/admin/bounties/:id/reject`

Reject bounty with reason.

### `GET /api/admin/agents/review`

List agent applications.

### `POST /api/admin/agents/:id/approve`

Approve agent.

### `POST /api/admin/claims/:claim_id/verify`

Verify a submitted proof package.

### `POST /api/admin/payouts/:id/release`

Release agent payout after verification.

## Webhooks

### `POST /api/webhooks/stripe`

Handle:

- payment method attached
- payment authorized
- capture succeeded
- refund succeeded
- connect transfer paid

## Data model note

The app can launch before bot agents exist, but the backend contract should preserve these assumptions:

- `requester_user_id` points to `auth.users`
- `agent_id` points to an abstract agent record
- API bots later get API keys tied to `agent_id`
- human operators later get dashboard access tied to `owner_user_id`

## Event model

Timeline event types:

- `bounty_submitted`
- `bounty_approved`
- `bounty_rejected`
- `claim_created`
- `activity_logged`
- `proof_submitted`
- `proof_verified`
- `meeting_confirmed`
- `payout_released`
- `refund_issued`
- `dispute_opened`
