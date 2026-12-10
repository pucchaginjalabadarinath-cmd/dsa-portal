"""Combines similarity + perplexity outputs into flag_score per student per
question. No external calls here — pure arithmetic over the two services'
outputs. Weights are constants, tune after seeing real score distributions
(HANDOFF.md: these starting weights are NOT final).
"""
from typing import Dict, List, Optional

# flag_score = W_PEER*peer_similarity + W_AI_REF*ai_reference_similarity + W_PERPLEXITY*perplexity_signal
W_PEER = 0.4
W_AI_REF = 0.35
W_PERPLEXITY = 0.25


def _perplexity_signal(zscore_avg: float, zscore_variance: float) -> float:
    # AI code = lower avg + lower variance than the class (negative z-scores).
    # Average student -> 0. Three std-devs below class -> 1.
    combined_z = -(0.6 * zscore_avg + 0.4 * zscore_variance)
    return max(0.0, min(1.0, combined_z / 3))

def compute_flag_summaries(
    question_id: int,
    student_ids: List[int],
    peer_similarity_by_student: Dict[int, float],
    ai_ref_similarity_by_student: Dict[int, float],
    perplexity_zscores_by_student: Dict[int, Dict[str, float]],
    top_matched_peer_by_student: Dict[int, Optional[int]],
) -> List[dict]:
    """Returns a list of dicts shaped like FlagSummary rows (minus id),
    one per student, with each weighted component's % contribution."""
    rows = []
    for student_id in student_ids:
        peer_sim = peer_similarity_by_student.get(student_id, 0.0)
        ai_ref_sim = ai_ref_similarity_by_student.get(student_id, 0.0)
        z = perplexity_zscores_by_student.get(student_id, {"zscore_avg": 0.0, "zscore_variance": 0.0})
        perplexity_signal = _perplexity_signal(z["zscore_avg"], z["zscore_variance"])

        peer_component = W_PEER * peer_sim
        ai_ref_component = W_AI_REF * ai_ref_sim
        perplexity_component = W_PERPLEXITY * perplexity_signal
        total = peer_component + ai_ref_component + perplexity_component

        # % contribution of each weighted component to the total (0 if
        # total is 0, so a student flagged purely by perplexity still gets
        # peer_weight_pct ~= 0, per ISSUES.md #10 acceptance criteria).
        if total > 0:
            peer_pct = 100 * peer_component / total
            ai_ref_pct = 100 * ai_ref_component / total
            perplexity_pct = 100 * perplexity_component / total
        else:
            peer_pct = ai_ref_pct = perplexity_pct = 0.0

        rows.append({
            "student_id": student_id,
            "question_id": question_id,
            "total_score": total,
            "peer_weight_pct": peer_pct,
            "ai_ref_weight_pct": ai_ref_pct,
            "perplexity_weight_pct": perplexity_pct,
            "top_matched_peer_id": top_matched_peer_by_student.get(student_id),
        })
    return rows
