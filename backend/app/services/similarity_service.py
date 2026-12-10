"""Wraps `copydetect` (winnowing/k-gram fingerprinting, same family as
MOSS/JPlag). Verified against the installed copydetect API directly (not
guessed) — see cyhi-logs for the scratch test: identical files -> ~1.0,
unrelated files -> ~0.0, matched regions non-empty on the identical case.

No boilerplate-exclusion step (HANDOFF.md: sir provides no starter code,
so that filtering logic is unnecessary — do not reintroduce it).
"""
import itertools
from typing import Dict, List, Tuple

from copydetect import CodeFingerprint, compare_files

# copydetect tuning params. k = noise threshold (min match length in
# tokens), win_size = winnowing window. These are reasonable defaults for
# short DSA-assignment-sized C/C++ files; revisit if false-positive rate on
# short boilerplate-y solutions (e.g. "hello world"-scale) looks high.
K_GRAM = 25
WIN_SIZE = 20


def _char_offsets_to_line_ranges(text: str, starts, ends) -> List[dict]:
    """Converts copydetect's character-offset slices (into the *unfiltered*
    original file text) into 1-indexed line ranges for the diff viewer."""
    # Precompute cumulative line-start offsets once.
    line_starts = [0]
    for i, ch in enumerate(text):
        if ch == "\n":
            line_starts.append(i + 1)

    def offset_to_line(offset: int) -> int:
        # Binary search would be nicer; file sizes here are small (single
        # assignment submissions), so linear bisect via stdlib is fine.
        import bisect
        idx = bisect.bisect_right(line_starts, offset) - 1
        return max(idx, 0) + 1  # 1-indexed

    regions = []
    for s, e in zip(starts, ends):
        regions.append({
            "start_line": offset_to_line(int(s)),
            "end_line": offset_to_line(max(int(e) - 1, int(s))),
        })
    return regions


def _compare_pair(path_a: str, path_b: str) -> Tuple[float, List[dict], List[dict]]:
    fp_a = CodeFingerprint(path_a, K_GRAM, WIN_SIZE)
    fp_b = CodeFingerprint(path_b, K_GRAM, WIN_SIZE)
    token_overlap, (sim_a, sim_b), (slices_a, slices_b) = compare_files(fp_a, fp_b)

    score = float((sim_a + sim_b) / 2) if (sim_a or sim_b) else 0.0

    regions_a: List[dict] = []
    regions_b: List[dict] = []
    # Zero overlap short-circuits to a different (flat, empty) shape in
    # copydetect's return value than the "has overlap" case — guard on
    # token_overlap rather than array shape.
    if token_overlap:
        with open(path_a, "r", encoding="utf-8", errors="ignore") as f:
            text_a = f.read()
        with open(path_b, "r", encoding="utf-8", errors="ignore") as f:
            text_b = f.read()
        regions_a = _char_offsets_to_line_ranges(text_a, slices_a[0], slices_a[1])
        regions_b = _char_offsets_to_line_ranges(text_b, slices_b[0], slices_b[1])
    return score, regions_a, regions_b


def compare_all_students(file_paths: Dict[int, str]) -> List[dict]:
    """Pairwise similarity across every student pair for one question.
    Returns rows shaped like SimilarityPair (minus id/question_id, which
    the caller fills in)."""
    rows = []
    for (student_a, path_a), (student_b, path_b) in itertools.combinations(file_paths.items(), 2):
        score, regions_a, regions_b = _compare_pair(path_a, path_b)
        rows.append({
            "student_a_id": student_a,
            "student_b_id": student_b,
            "score": score,
            "match_regions_json": {"a": regions_a, "b": regions_b},
        })
    return rows


def compare_to_reference(file_paths: Dict[int, str], reference_path: str) -> List[dict]:
    """Each student vs. the professor's AI-generated reference solution.
    Returns rows shaped like AiSimilarity."""
    rows = []
    for student_id, path in file_paths.items():
        score, regions_student, regions_ref = _compare_pair(path, reference_path)
        rows.append({
            "student_id": student_id,
            "score": score,
            "match_regions_json": {"student": regions_student, "reference": regions_ref},
        })
    return rows
