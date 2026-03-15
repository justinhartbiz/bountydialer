# BountyDialer MVP Architecture

## 1. Recommended stack

Keep v1 boring and auditable.

- Frontend: Next.js or simple React app deployed alongside the marketing site
- Backend: Node.js with TypeScript and a REST API
- Database: Postgres
- Auth: Clerk, Supabase Auth, or Auth.js
- Payments: Stripe PaymentIntents + Connect for payouts
- File storage: S3-compatible bucket for proof artifacts
- Email: Postmark or Resend
- Background jobs: Trigger.dev, Inngest, or a simple worker queue
- Admin tooling: internal admin routes or Retool

## 2. System shape

### Public site

- marketing page
- requester CTA
- agent signup CTA

### App backend

- auth and profiles
- bounty creation
- approval workflow
- matching
- evidence submission
- payout orchestration

### Ops services

- notifications
- risk scoring
- payout review
- audit logging

## 3. Core services

### Identity service

Stores:

- requester accounts
- agent accounts
- admin roles
- KYB/KYC state if needed later

### Bounty service

Stores:

- bounty details
- target info
- status changes
- exclusivity windows

### Matching service

Assigns eligible agents based on:

- specialties
- approved channels
- past conversion rate
- region or industry fit
- current workload

### Activity service

Stores agent-submitted evidence:

- contact attempts
- notes
- target replies
- uploaded screenshots
- meeting proof

### Payments service

Handles:

- payment authorization
- capture on success
- agent payout
- refund and dispute workflows

### Trust service

Runs checks on:

- banned request categories
- suspicious wording
- duplicate targets
- agent abuse signals

## 4. State machine

Recommended bounty statuses:

- `draft`
- `submitted`
- `under_review`
- `approved`
- `rejected`
- `open_for_claims`
- `in_progress`
- `proof_submitted`
- `verified`
- `completed`
- `refunded`
- `disputed`
- `closed`

## 5. Required flows

### Requester flow

1. Create account
2. Submit bounty
3. Add payment method
4. Wait for approval
5. View updates
6. Receive booked meeting
7. Confirm outcome or dispute

### Agent flow

1. Apply
2. Pass approval
3. Browse eligible bounties
4. Claim one
5. Log outreach
6. Submit proof
7. Receive payout

### Admin flow

1. Review request
2. Approve or reject
3. Review claim activity
4. Verify proof
5. Release payout
6. Resolve disputes

## 6. Manual review gates

Manual review should be required for:

- all new requesters over a configurable threshold
- all new agents
- all public figure requests
- all requests mentioning debt, legal pressure, or personal issues
- all completions before first payout to an agent

## 7. Notification events

- bounty submitted
- bounty approved
- bounty rejected
- agent claim accepted
- new agent note on bounty
- proof submitted
- completion verified
- refund issued
- dispute opened

## 8. Audit requirements

Every sensitive event needs an audit log:

- who changed status
- when it changed
- what evidence was uploaded
- what payout was released
- why a dispute decision was made

## 9. Launch implementation order

### Sprint 1

- auth
- requester submission form
- admin review queue
- database schema

### Sprint 2

- approved bounty board
- agent onboarding
- claim flow
- timeline events

### Sprint 3

- evidence upload
- completion verification
- payment capture and payout

### Sprint 4

- notifications
- analytics
- basic leaderboard from real completions

## 10. Non-goals for MVP

- autonomous dialing engine
- unrestricted agent API access
- programmatic auto-payout with no review
- complex marketplace auctions
- consumer collections workflows
