# LOCATION: services/interview_service/interview_service/pdf_generator.py

"""
Clean, self-contained PDF generator for InSyncHire interview scorecards.
Produces standards-compliant PDF 1.4 documents without requiring third-party C-extensions.
"""

from __future__ import annotations

import textwrap
from typing import Any

from .models import Scorecard


def render_scorecard_pdf(scorecard: Scorecard) -> bytes:
    """Renders a structured Scorecard model into valid PDF-1.4 document bytes."""
    lines_to_render: list[tuple[str, str, int]] = []  # (font, text, spacing_after)

    lines_to_render.append(("/F2", "INSYNCHIRE INTERVIEW SCORECARD", 14))
    lines_to_render.append(("/F1", "Confidential Evaluation Report", 22))

    # Metadata box
    status_str = "FINAL (APPROVED)" if scorecard.is_final else "DRAFT"
    lines_to_render.append(("/F2", f"Status: {status_str}", 14))
    lines_to_render.append(("/F1", f"Scorecard ID: {scorecard.scorecard_id}", 14))
    lines_to_render.append(("/F1", f"Session ID:   {scorecard.session_id}", 14))
    lines_to_render.append(("/F1", f"Candidate ID: {scorecard.candidate_user_id}", 14))
    if scorecard.created_at:
        lines_to_render.append(("/F1", f"Evaluated At: {scorecard.created_at.strftime('%Y-%m-%d %H:%M:%S UTC')}", 18))

    # Overall Recommendation
    rec = scorecard.overall_recommendation or "N/A"
    lines_to_render.append(("/F2", f"OVERALL RECOMMENDATION: {rec}", 20))

    # Summary section
    lines_to_render.append(("/F2", "Executive Summary:", 14))
    for wrapped_line in textwrap.wrap(scorecard.overall_summary or "No summary provided.", width=75):
        lines_to_render.append(("/F1", f"  {wrapped_line}", 14))
    lines_to_render.append(("/F1", "", 10))

    # Recommendation Rationale
    lines_to_render.append(("/F2", "Recommendation Rationale:", 14))
    for wrapped_line in textwrap.wrap(scorecard.recommendation_rationale or "No rationale provided.", width=75):
        lines_to_render.append(("/F1", f"  {wrapped_line}", 14))
    lines_to_render.append(("/F1", "", 10))

    # Dimension Scores
    dims = scorecard.dimensions or {}
    if isinstance(dims, dict) and dims:
        lines_to_render.append(("/F2", "Evaluated Dimensions:", 14))
        for dim_name, dim_val in dims.items():
            if isinstance(dim_val, dict):
                score = dim_val.get("score", "N/A")
                narrative = dim_val.get("narrative", "")
                lines_to_render.append(("/F2", f"  * {dim_name.replace('_', ' ').title()}: {score}/5", 13))
                if narrative:
                    for wrapped_line in textwrap.wrap(narrative, width=70):
                        lines_to_render.append(("/F1", f"      {wrapped_line}", 13))
            else:
                lines_to_render.append(("/F1", f"  * {dim_name}: {dim_val}", 13))
        lines_to_render.append(("/F1", "", 10))

    # Integrity Summary
    integrity = scorecard.integrity_summary or {}
    if isinstance(integrity, dict) and integrity:
        sig_count = integrity.get("signals_count", 0)
        lines_to_render.append(("/F2", f"Integrity Verification: {sig_count} signal(s) recorded during session", 14))
        lines_to_render.append(("/F1", "", 10))

    # Evidence Citations
    citations = scorecard.evidence_citations or []
    if citations and isinstance(citations, list):
        lines_to_render.append(("/F2", f"Evidence Citations ({len(citations)} referenced):", 13))
        for cit in citations[:5]:
            lines_to_render.append(("/F1", f"  - {cit}", 13))

    return _build_pdf_document(lines_to_render)


def _build_pdf_document(text_lines: list[tuple[str, str, int]]) -> bytes:
    """Assembles PDF 1.4 cross-reference table and streams."""
    stream_cmds: list[str] = [
        "BT",
        "50 740 Td",
    ]

    current_font = ""
    for font, text, dy in text_lines:
        if font != current_font:
            size = 14 if font == "/F2" and "INSYNCHIRE" in text else (11 if font == "/F2" else 10)
            stream_cmds.append(f"{font} {size} Tf")
            current_font = font
        escaped = (
            text.replace("\\", "\\\\")
            .replace("(", "\\(")
            .replace(")", "\\)")
        )
        stream_cmds.append(f"({escaped}) Tj")
        stream_cmds.append(f"0 -{dy} Td")

    stream_cmds.append("ET")
    content_stream = "\n".join(stream_cmds).encode("latin-1", errors="replace")

    objs: list[bytes] = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
        f"4 0 obj\n<< /Length {len(content_stream)} >>\nstream\n".encode("latin-1") + content_stream + b"\nendstream\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        b"6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    ]

    header = b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"
    body = b""
    offsets = [0]
    curr_offset = len(header)
    for obj in objs:
        offsets.append(curr_offset)
        body += obj
        curr_offset += len(obj)

    xref_offset = len(header) + len(body)
    xref = f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode("latin-1")
    for off in offsets[1:]:
        xref += f"{off:010d} 00000 n \n".encode("latin-1")

    trailer = f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("latin-1")
    return header + body + xref + trailer
