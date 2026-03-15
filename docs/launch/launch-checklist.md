# BountyDialer Launch Checklist

## 1. Product decisions

- Narrow launch scope to B2B meeting access only.
- Remove debt recovery from public copy and intake forms.
- Replace fake live metrics with either real data or neutral placeholders.
- Set minimum viable bounty floor high enough to support quality supply.

## 2. UX changes to current page

- Replace static forms with real submit flows.
- Add explicit policy language around eligible targets and prohibited requests.
- Add a trust section explaining agent approval and proof verification.
- Change the leaderboard and ticker to use real completed data only.

## 3. Backend build

- Create auth and role model.
- Create bounty submission endpoint and validation.
- Create admin review queue.
- Create approved agent onboarding and claim flow.
- Create evidence upload and verification flow.
- Create payment authorization and payout release logic.

## 4. Ops setup

- Define bounty approval SOP.
- Define agent approval SOP.
- Define proof review SOP.
- Define dispute resolution SOP.
- Define refund policy and completion policy.

## 5. Compliance setup

- Write platform terms and acceptable use policy.
- Write outbound communication policy for agents.
- Review payment flow and payout obligations.
- Keep calling automation disabled until compliance review is complete.

## 6. Launch assets

- marketing page with updated messaging
- requester dashboard
- agent portal
- admin console
- internal test script for bounty lifecycle

## 7. Dry run before launch

- create 5 fake requesters
- create 5 approved agents
- post 10 test bounties
- run at least 3 full bounty completions end to end
- test dispute, refund, and payout edge cases

## 8. Go-live gate

Do not launch publicly until all are true:

- payments authorize and capture correctly
- one verified completion has paid out successfully in staging
- audit logs exist for all status changes
- prohibited request categories are blocked
- at least one admin can operate the queue manually
