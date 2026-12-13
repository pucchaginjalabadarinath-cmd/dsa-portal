"""Glue script: given a question_id, pulls all submissions + the AI
reference, runs similarity_service + perplexity_service, calls
flag_scoring, and commits FlagSummary rows.

Runnable standalone:
    python scripts/run_analysis.py --question-id 3

Importable as `run_analysis(question_id, db)` for the background task in
routers/flags.py — one implementation, not two.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import Question, Submission, SimilarityPair, AiSimilarity, PerplexityScore, FlagSummary
from app.services import similarity_service, perplexity_service, flag_scoring
from app.storage import download_file


def _to_tempfile(file_bytes: bytes, suffix: str) -> str:
    fd, path = tempfile.mkstemp(suffix=suffix)
    with os.fdopen(fd, "wb") as f:
        f.write(file_bytes)
    return path


def run_analysis(question_id: int, db: Session) -> dict:
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise ValueError(f"Question {question_id} not found")

    submissions = db.query(Submission).filter(Submission.question_id == question_id).all()
    if not submissions:
        return {"question_id": question_id, "flagged": 0, "message": "No submissions to analyze"}

    # Download every submission + the AI reference into local tempfiles
    # concurrently (copydetect and the perplexity model both need real file paths).
    tmp_paths = {}
    reference_tmp_path = None

    def _download_submission(sub):
        suffix = Path(sub.file_url).suffix or ".txt"
        return sub.student_id, _to_tempfile(download_file(sub.file_url), suffix)

    def _download_reference(ref_url: str):
        ref_suffix = Path(ref_url).suffix or ".txt"
        return _to_tempfile(download_file(ref_url), ref_suffix)

    with ThreadPoolExecutor(max_workers=5) as pool:
        sub_futures = [pool.submit(_download_submission, s) for s in submissions]
        ref_future = (
            pool.submit(_download_reference, question.ai_reference_url)
            if question.ai_reference_url
            else None
        )
        for fut in sub_futures:
            sid, path = fut.result()
            tmp_paths[sid] = path
        if ref_future is not None:
            reference_tmp_path = ref_future.result()

    try:
        # --- idempotency: delete-then-insert for this question ---
        db.query(SimilarityPair).filter(SimilarityPair.question_id == question_id).delete()
        db.query(AiSimilarity).filter(AiSimilarity.question_id == question_id).delete()
        db.query(FlagSummary).filter(FlagSummary.question_id == question_id).delete()

        # --- 1. peer-vs-peer similarity ---
        pair_rows = similarity_service.compare_all_students(tmp_paths)
        for row in pair_rows:
            db.add(SimilarityPair(
                question_id=question_id,
                student_a_id=row["student_a_id"],
                student_b_id=row["student_b_id"],
                score=row["score"],
                match_regions_json=json.dumps(row["match_regions_json"]),
            ))

        # Best peer match per student, for top_matched_peer_id + peer_similarity input.
        peer_similarity_by_student = {sid: 0.0 for sid in tmp_paths}
        top_matched_peer_by_student = {sid: None for sid in tmp_paths}
        for row in pair_rows:
            a, b, score = row["student_a_id"], row["student_b_id"], row["score"]
            if score > peer_similarity_by_student[a]:
                peer_similarity_by_student[a] = score
                top_matched_peer_by_student[a] = b
            if score > peer_similarity_by_student[b]:
                peer_similarity_by_student[b] = score
                top_matched_peer_by_student[b] = a

        # --- 2. vs AI reference similarity ---
        ai_ref_similarity_by_student = {sid: 0.0 for sid in tmp_paths}
        if reference_tmp_path:
            ref_rows = similarity_service.compare_to_reference(tmp_paths, reference_tmp_path)
            for row in ref_rows:
                db.add(AiSimilarity(
                    question_id=question_id,
                    student_id=row["student_id"],
                    score=row["score"],
                    match_regions_json=json.dumps(row["match_regions_json"]),
                ))
                ai_ref_similarity_by_student[row["student_id"]] = row["score"]

        # --- 3. perplexity, z-scored against the class (concurrent) ---
        with ThreadPoolExecutor(max_workers=5) as pool:
            ppl_futures = {
                sid: pool.submit(perplexity_service.file_stats, path)
                for sid, path in tmp_paths.items()
            }
            class_stats = {sid: fut.result() for sid, fut in ppl_futures.items()}
        question.scorer_status = (
            "ok"
            if class_stats and all(s.get("ok", True) for s in class_stats.values())
            else "offline"
        )
        perplexity_zscores_by_student = {}
        for sid, stats in class_stats.items():
            z = perplexity_service.zscore_against_class(stats, list(class_stats.values()))
            perplexity_zscores_by_student[sid] = z

            submission = next(s for s in submissions if s.student_id == sid)
            existing_ppl = (
                db.query(PerplexityScore).filter(PerplexityScore.submission_id == submission.id).first()
            )
            if existing_ppl:
                db.delete(existing_ppl)
            db.add(PerplexityScore(
                submission_id=submission.id,
                avg_ppl=stats["avg"],
                variance_ppl=stats["variance"],
                zscore_avg=z["zscore_avg"],
                zscore_variance=z["zscore_variance"],
            ))

        # --- 4. combine into FlagSummary rows ---
        flag_rows = flag_scoring.compute_flag_summaries(
            question_id=question_id,
            student_ids=list(tmp_paths.keys()),
            peer_similarity_by_student=peer_similarity_by_student,
            ai_ref_similarity_by_student=ai_ref_similarity_by_student,
            perplexity_zscores_by_student=perplexity_zscores_by_student,
            top_matched_peer_by_student=top_matched_peer_by_student,
        )
        for row in flag_rows:
            db.add(FlagSummary(**row))

        db.commit()
        return {"question_id": question_id, "flagged": len(flag_rows), "message": "Analysis complete"}
    finally:
        for path in tmp_paths.values():
            Path(path).unlink(missing_ok=True)
        if reference_tmp_path:
            Path(reference_tmp_path).unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--question-id", type=int, required=True)
    args = parser.parse_args()

    session = SessionLocal()
    try:
        result = run_analysis(args.question_id, session)
        print(json.dumps(result, indent=2))
    finally:
        session.close()
