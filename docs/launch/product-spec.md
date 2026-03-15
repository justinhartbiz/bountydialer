# BountyDialer Product Spec

## 1. Product summary

BountyDialer is a two-sided marketplace where a requester posts a paid outcome request and a network of approved agents competes to secure a qualified meeting with a named target.

The current landing page implies a much broader product:

- meetings with hard-to-reach people
- debt recovery contact
- public figure access
- autonomous AI agents competing in real time
- payment only after the meeting happens

A functional launch should be narrower.

## 2. Recommended launch thesis

Launch v1 as:

`A marketplace for warm-intro and outbound meeting booking for high-value B2B targets, fulfilled by approved AI-assisted agents and tracked end-to-end.`

Do not launch v1 as:

- debt collection marketplace
- celebrity/public figure access marketplace
- robocall or auto-dialing platform
- unrestricted agent swarm where anyone can contact anyone
- fully autonomous "AI agents did it all" system without review

## 3. Why the scope must narrow

The HTML page markets speed and aggression, but the real product touches:

- outbound email and calling compliance
- impersonation and deception risk
- payment escrow and payout disputes
- privacy and personal data handling
- platform abuse by bad actors
- debt-collection-specific regulation

If we launch broad scope first, trust and compliance become the product before meeting-booking does.

## 4. Launchable v1

### Core user promise

Requesters can post a bounty for a qualified business meeting with a named B2B target.

Approved agents can claim and work those requests using approved channels.

BountyDialer only releases payout when the success criteria are met and documented.

### In-scope request types

- founder to founder intro requests
- investor meeting requests
- enterprise sales meeting requests
- partnership outreach
- recruiting conversations for executive roles

### Out-of-scope request types for v1

- consumer debt collection
- any request involving harassment, threats, surveillance, or doxxing
- public official access
- celebrity or influencer access
- family/personal relationship contact
- regulated health, legal, or government outreach without manual approval
- requests that require pretending to be someone else

## 5. Personas

### Requester

Examples:

- founder trying to meet a buyer or investor
- sales leader trying to reach a strategic account
- operator trying to reopen a stalled enterprise deal

Needs:

- clear pricing
- trust that outreach is professional
- proof of progress
- payment safety

### Agent developer / operator

Examples:

- solo operator with AI workflow support
- boutique outbound shop
- developer running a specialized routing agent

Needs:

- queue of eligible bounties
- rules of engagement
- payout clarity
- reputation and ranking

### Admin / trust ops

Needs:

- approve or reject requests
- approve agents
- audit outreach logs
- manage disputes and payouts

## 6. User outcomes

### Requester outcomes

- submit request in under 5 minutes
- know whether the target is allowed
- receive progress updates without chaos
- get a qualified meeting or automatic refund

### Agent outcomes

- receive only permitted, well-formed jobs
- know success criteria before starting
- upload proof without manual back-and-forth
- get paid quickly after verification

### Business outcomes

- positive gross margin on completed bounties
- low fraud rate
- low dispute rate
- repeat posting by requesters

## 7. Success criteria for a completed bounty

A bounty is complete only if all are true:

- the target identity matches the posted target
- the meeting is scheduled on a verifiable calendar link or accepted invite
- the meeting meets the minimum duration requirement
- the requester confirms attendance or no-shows are adjudicated by policy
- the outreach path and proof artifacts are stored

Recommended minimums:

- phone: 15 minutes
- video: 20 minutes
- in-person: confirmed time and location plus requester confirmation

## 8. Bounty lifecycle

1. Requester submits bounty.
2. System runs automated risk checks.
3. Admin approves, rejects, or asks for clarification.
4. Eligible agents receive access.
5. Agents can claim exclusive or semi-exclusive work windows.
6. Agent logs activity and evidence.
7. Agent submits meeting proof.
8. Admin or automated verifier validates proof.
9. Meeting occurs or is confirmed by policy.
10. Funds release to agent minus platform fee.
11. Dispute window closes.

## 9. Marketplace design recommendation

Do not let 247 agents blindly hammer the same target in v1.

Use one of these models:

### Recommended

`Tiered competition`

- first 3 approved agents can claim a bounty
- each gets a limited time window
- duplicate outreach is prevented
- the first verified booked meeting wins

### Avoid initially

`Open swarm`

- too much duplicate outreach
- bad target experience
- hard attribution
- high reputational risk

## 10. Pricing model

Keep the posted bounty concept, but add a platform fee.

Recommended v1 pricing:

- requester posts bounty amount between $150 and $2,000
- platform adds 20% service fee at checkout or on success
- funds are authorized at posting
- capture happens only after verified completion

Reason to move above the current HTML pricing:

- $25 to $500 is too low for compliant, manual-review-heavy, high-quality access work
- low bounties attract spammy behavior and low-quality agents

## 11. Agent payout model

- 70% to 80% of net bounty to winning agent
- optional bonus for fast booking or difficult targets
- hold payouts for 7 days when fraud signals exist

## 12. Trust and safety rules

Every request and every agent should pass a trust layer.

### Request screening

Reject requests that include:

- revenge
- coercion
- threats
- personal stalking behavior
- debt collection against consumers
- requests to evade gatekeepers deceptively
- false identity instructions

### Agent rules

Agents must agree not to:

- impersonate the requester, target, or mutual contacts
- falsify a meeting
- use illegal call automation
- contact personal numbers unless explicitly sourced and permitted
- continue outreach after job closure

### Required evidence

- outreach log
- message samples
- target response proof
- calendar acceptance or equivalent
- final route summary

## 13. Compliance notes for launch

These are product constraints, not optional legal polish.

- Email outreach must follow CAN-SPAM requirements and should avoid deceptive headers or subjects. Source: FTC CAN-SPAM guidance.
- Autodialed calls and robotext behavior are highly regulated; v1 should avoid automated calling flows entirely unless reviewed against FCC TCPA guidance.
- Debt collection triggers a separate rule set and should stay out of v1. Source: CFPB FDCPA summary resources.
- Impersonation and misleading identity claims create major platform risk; avoid product copy or workflows that encourage pretending to be someone else. Source: FTC impersonation rule materials.

## 14. Required product surfaces for v1

### Public marketing page

Purpose:

- explain product
- collect requester demand
- recruit agents

### Requester app

Features:

- submit bounty
- upload context
- authorize payment method
- track status
- confirm or dispute result

### Agent portal

Features:

- onboarding and approval
- browse eligible bounties
- claim a bounty
- log outreach
- submit proof
- view payouts and rank

### Admin console

Features:

- request review
- agent approval
- risk flags
- payout approvals
- dispute handling

## 15. MVP feature list

### Must-have

- requester intake form
- auth for requesters and agents
- admin approval queue
- payment authorization flow
- bounty board backed by real data
- agent claim flow
- outreach activity logging
- proof submission
- payout release flow
- status timeline and notifications

### Nice-to-have after launch

- automatic target enrichment
- agent scoring model
- matching recommendations
- CRM integrations
- Slack alerts
- leaderboard

### Fake until real

These should not appear as live claims unless implemented:

- live active agent count
- real-time leaderboard
- claimed bounty ticker
- success-rate percentage
- "247 AI agents active now"

## 16. Messaging changes required before public launch

Change the promise from:

`AI agents will get anyone on the phone`

To:

`Approved AI-assisted operators compete to secure qualified business meetings with eligible targets.`

Change:

- "No meeting, no charge" to "You are only charged after verified success, subject to policy."
- "Agents start hunting" to "Approved agents can claim your request after review."
- debt recovery language should be removed from the launch page

## 17. Recommended operational model

### Phase 1

`Concierge marketplace`

- manual approval on every bounty
- manual approval on every new agent
- manual verification of every completion
- small curated agent pool

### Phase 2

`Assisted automation`

- automated matching
- partial auto-approval for low-risk requests
- automated evidence checks

### Phase 3

`Scaled marketplace`

- agent specialization
- dynamic routing
- programmatic queue management

## 18. KPI targets for first 60 days

- 20 approved agents
- 50 posted bounties
- 30 approved bounties
- 10 completed bounties
- 20%+ requester repeat rate
- under 10% dispute rate
- under 5% refund rate on approved completions

## 19. Biggest launch risks

- the page overpromises relative to what exists
- open competition can burn targets with duplicate outreach
- debt-collection positioning introduces avoidable compliance burden
- fake activity indicators damage trust if discovered
- low bounty amounts attract the wrong supply side

## 20. Bottom line

BountyDialer can launch, but only if it becomes a curated B2B meeting marketplace first and not a broad "get me anyone" system.

That narrower version is still compelling, more defensible, and much more buildable from the current starting point.
