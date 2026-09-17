# LOCATION: services/agent_service/tests/test_interview_tools.py

import asyncio
import uuid

from agent_service.tools import (
    CandidateQuestion,
    analyze_complexity,
    build_code_history_summary,
    calibrate_difficulty,
    fetch_session_transcript,
    retrieve_candidate_questions,
    run_in_sandbox,
)
from agent_service.tools.fetch_code_snapshots_tool import CodeSnapshotRecord
from datetime import datetime, timezone


def test_sandbox_execution_is_mocked_and_never_executes_code():
    result = run_in_sandbox(code="import os; os.system('rm -rf /')", language="python", test_cases=[{"a": 1}, {"a": 2}])
    assert result.mocked is True
    assert result.passed_tests == 2
    assert result.failed_tests == 0


def test_sandbox_execution_zero_test_cases_means_zero_passed():
    result = run_in_sandbox(code="pass", language="python", test_cases=None)
    assert result.passed_tests == 0


def test_complexity_analysis_detects_nested_loops():
    code = "for i in range(n):\n    for j in range(n):\n        pass"
    result = analyze_complexity(code=code, language="python")
    assert "O(n^2)" in result.time_complexity_estimate


def test_complexity_analysis_flat_code_is_o_n():
    code = "for i in range(n):\n    pass"
    result = analyze_complexity(code=code, language="python")
    assert result.time_complexity_estimate == "O(n)"


def test_complexity_analysis_no_loops_is_o_1():
    code = "return a + b"
    result = analyze_complexity(code=code, language="python")
    assert result.time_complexity_estimate == "O(1)"


def test_complexity_analysis_flags_long_lines():
    long_line = "x = " + "1 + " * 40 + "1"
    result = analyze_complexity(code=long_line, language="python")
    assert any("exceeds" in issue for issue in result.style_issues)


def test_difficulty_calibration_no_history_starts_medium():
    result = calibrate_difficulty(correctness_percentages=[])
    assert result.recommended_difficulty == "medium"
    assert result.average_correctness_pct is None


def test_difficulty_calibration_steps_up_on_strong_performance():
    result = calibrate_difficulty(correctness_percentages=[90.0, 95.0], current_difficulty="medium")
    assert result.recommended_difficulty == "hard"


def test_difficulty_calibration_steps_down_on_weak_performance():
    result = calibrate_difficulty(correctness_percentages=[20.0, 10.0], current_difficulty="medium")
    assert result.recommended_difficulty == "easy"


def test_difficulty_calibration_holds_steady_in_the_middle():
    result = calibrate_difficulty(correctness_percentages=[60.0, 65.0], current_difficulty="medium")
    assert result.recommended_difficulty == "medium"


def test_difficulty_calibration_never_goes_below_easy_or_above_hard():
    low = calibrate_difficulty(correctness_percentages=[5.0], current_difficulty="easy")
    high = calibrate_difficulty(correctness_percentages=[99.0], current_difficulty="hard")
    assert low.recommended_difficulty == "easy"
    assert high.recommended_difficulty == "hard"


def test_rag_question_retrieval_ranks_by_topic_overlap():
    pool = [
        CandidateQuestion(question_id="q1", title="Arrays 101", body="b", difficulty="medium", topic_tags=["arrays"]),
        CandidateQuestion(question_id="q2", title="Graphs 101", body="b", difficulty="medium", topic_tags=["graphs"]),
    ]
    ranked = retrieve_candidate_questions(difficulty_target="medium", topic_tags=["arrays"], exclude_ids=None, question_pool=pool)
    assert ranked[0][0].question_id == "q1"


def test_rag_question_retrieval_excludes_already_asked():
    pool = [CandidateQuestion(question_id="q1", title="Arrays 101", body="b", difficulty="medium", topic_tags=["arrays"])]
    ranked = retrieve_candidate_questions(difficulty_target="medium", topic_tags=["arrays"], exclude_ids=["q1"], question_pool=pool)
    assert ranked == []


def test_rag_question_retrieval_empty_pool_returns_empty():
    ranked = retrieve_candidate_questions(difficulty_target="medium", topic_tags=[], exclude_ids=None, question_pool=[])
    assert ranked == []


def test_fetch_session_transcript_always_unavailable_gap_flagged():
    """FIX-M9 gap: no chat_messages table exists yet -- this tool must
    never fabricate transcript content."""
    result = fetch_session_transcript(session_id=uuid.uuid4())
    assert result.available is False
    assert result.transcript_text == ""
    assert result.gap_reason is not None
    assert "chat_messages" in result.gap_reason


def test_build_code_history_summary_empty_snapshots():
    assert build_code_history_summary([]) == ""


def test_build_code_history_summary_formats_ordered_snapshots():
    snapshots = [
        CodeSnapshotRecord(snapshot_index=0, content="a = 1", language="python", diff_from_prev=None, captured_at=datetime.now(timezone.utc)),
        CodeSnapshotRecord(snapshot_index=1, content="a = 2", language="python", diff_from_prev="len 5 -> 5", captured_at=datetime.now(timezone.utc)),
    ]
    summary = build_code_history_summary(snapshots)
    assert "snapshot 0" in summary
    assert "snapshot 1" in summary
    assert "a = 1" in summary
    assert "a = 2" in summary