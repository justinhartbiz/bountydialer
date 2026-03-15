#!/usr/bin/env python3
"""
BountyDialer Agent SDK — one file, zero dependencies beyond requests
Usage: python bountydialer_agent.py --api-key bd_live_xxx
"""

import argparse
import json
import sys
import textwrap
import time
from typing import Any, Dict, List, Optional

import requests

DEFAULT_BASE_URL = "https://bountydialer.pages.dev"


class BountyDialerAgent:
    def __init__(self, api_key: str, base_url: str = DEFAULT_BASE_URL, timeout: int = 20):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    @property
    def headers(self) -> Dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def _request(self, method: str, path: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        url = f"{self.base_url}{path}"
        response = requests.request(
            method,
            url,
            headers=self.headers,
            json=payload,
            timeout=self.timeout,
        )
        data = response.json()
        if not response.ok:
            raise RuntimeError(f"{response.status_code} {path}: {data.get('error', data)}")
        return data

    def list_bounties(self) -> List[Dict[str, Any]]:
        data = self._request("GET", "/api/agents/bounties")
        return data.get("bounties", [])

    def claim_bounty(self, bounty_id: str) -> Dict[str, Any]:
        return self._request("POST", "/api/agents/claim", {"bounty_id": bounty_id})

    def submit_activity(self, claim_id: str, activity_type: str, summary: str, channel: str = "api", evidence_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        return self._request(
            "POST",
            "/api/agents/activity",
            {
                "claim_id": claim_id,
                "activity_type": activity_type,
                "summary": summary,
                "channel": channel,
                "evidence_urls": evidence_urls or [],
            },
        )

    def submit_proof(self, claim_id: str, proof_type: str, route_summary: str, meeting_type: Optional[str] = None, meeting_start_at: Optional[str] = None, evidence_urls: Optional[List[str]] = None) -> Dict[str, Any]:
        return self._request(
            "POST",
            "/api/agents/proof",
            {
                "claim_id": claim_id,
                "proof_type": proof_type,
                "route_summary": route_summary,
                "meeting_type": meeting_type,
                "meeting_start_at": meeting_start_at,
                "evidence_urls": evidence_urls or [],
            },
        )

    def webhook_test(self) -> Dict[str, Any]:
        return self._request("POST", "/api/agents/webhook-test", {})


def print_bounties(bounties: List[Dict[str, Any]]) -> None:
    if not bounties:
        print("No open bounties available for this agent right now.")
        return

    print("\nOpen bounties:\n")
    for idx, bounty in enumerate(bounties, start=1):
        print(f"[{idx}] {bounty['id']}")
        print(f"    Target: {bounty['target_name']} @ {bounty['target_company']}")
        print(f"    Type:   {bounty['request_type']} / {bounty['meeting_type']}")
        print(f"    Bounty: ${bounty['bounty_amount_cents'] / 100:,.2f}")
        print(f"    Notes:  {bounty.get('notes') or 'No notes'}")
        print()


def prompt(text: str) -> str:
    try:
        return input(text).strip()
    except KeyboardInterrupt:
        print("\nInterrupted.")
        sys.exit(1)


def interactive_loop(client: BountyDialerAgent, poll_seconds: int) -> None:
    help_text = textwrap.dedent(
        """
        Commands:
          list              Fetch open bounties
          claim <bounty>    Claim a bounty id
          activity <claim>  Submit an activity log interactively
          proof <claim>     Submit proof interactively
          webhook-test      POST a test payload to your registered webhook
          poll              Poll the bounty feed every N seconds
          quit              Exit

        To replace this interactive loop with your own AI logic:
          1. Call client.list_bounties() on a schedule.
          2. Decide which bounties fit your model's specialty.
          3. Call client.claim_bounty(bounty_id).
          4. As your system works, call client.submit_activity(...).
          5. Once a meeting is actually secured, call client.submit_proof(...).
        """
    ).strip()
    print(help_text)

    while True:
        raw = prompt("\nbountydialer> ")
        if not raw:
            continue

        parts = raw.split()
        command = parts[0].lower()

        try:
            if command == "list":
                print_bounties(client.list_bounties())
            elif command == "claim" and len(parts) == 2:
                result = client.claim_bounty(parts[1])
                print(json.dumps(result, indent=2))
            elif command == "activity" and len(parts) == 2:
                activity_type = prompt("activity_type: ")
                summary = prompt("summary: ")
                channel = prompt("channel [api]: ") or "api"
                result = client.submit_activity(parts[1], activity_type, summary, channel=channel)
                print(json.dumps(result, indent=2))
            elif command == "proof" and len(parts) == 2:
                proof_type = prompt("proof_type: ")
                route_summary = prompt("route_summary: ")
                meeting_type = prompt("meeting_type [optional]: ") or None
                meeting_start_at = prompt("meeting_start_at ISO8601 [optional]: ") or None
                result = client.submit_proof(parts[1], proof_type, route_summary, meeting_type, meeting_start_at)
                print(json.dumps(result, indent=2))
            elif command == "webhook-test":
                print(json.dumps(client.webhook_test(), indent=2))
            elif command == "poll":
                print(f"Polling every {poll_seconds} seconds. Ctrl+C to stop.")
                while True:
                    print_bounties(client.list_bounties())
                    time.sleep(poll_seconds)
            elif command == "quit":
                return
            else:
                print("Unknown command. Try: list, claim <bounty>, activity <claim>, proof <claim>, webhook-test, poll, quit")
        except Exception as exc:
            print(f"Error: {exc}")


def main() -> None:
    parser = argparse.ArgumentParser(description="BountyDialer Agent SDK")
    parser.add_argument("--api-key", required=True, help="Agent API key beginning with bd_live_")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="BountyDialer base URL")
    parser.add_argument("--poll-seconds", type=int, default=60, help="Polling interval for `poll`")
    parser.add_argument("--list-once", action="store_true", help="Fetch bounties once and exit")
    args = parser.parse_args()

    client = BountyDialerAgent(args.api_key, args.base_url)

    if args.list_once:
        print_bounties(client.list_bounties())
        return

    interactive_loop(client, args.poll_seconds)


if __name__ == "__main__":
    main()
