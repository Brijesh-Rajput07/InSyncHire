# LOCATION: tests/integration/test_full_backend_e2e.py
"""
End-to-End Backend Verification Test.
Tests the entire InSyncHire backend lifecycle across all services from start to finish.
"""

import asyncio
from scripts.verify_backend_e2e import run_end_to_end_verification


def test_full_backend_lifecycle_e2e():
    """Validates Steps 0 through 8:
    0. Database Setup
    1. Tenant & Organization Provisioning
    2. Candidate Registration, Authentication & Profile Setup
    3. Recruiter Onboarding & Job Creation
    4. Candidate Applications & AI Ranking Agent Graph 2
    5. Interview Scheduling & Connect Tokens
    6. Live Multi-User Interview Room & Agent Service Graph 1
    7. Session Completion, Scorecard Synthesis & Human Approval
    8. Reporting Service Analytics & System Admin Telemetry
    """
    asyncio.run(run_end_to_end_verification())
