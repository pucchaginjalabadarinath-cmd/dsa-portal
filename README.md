# DSA Portal — Plagiarism & AI-use Detection

Team **LL suffering** | Track 2 (Campus) | Can You Hack It?

A DSA assignment portal where professors post questions + an AI-generated
reference solution (hidden from students), students submit code, and after
the deadline a batch job flags likely-copied or likely-AI-generated
submissions using two signals: peer/AI-reference code similarity
(`copydetect`) and per-line perplexity (`PolyCoder-160M`).

Full architecture and decisions: see `HANDOFF.md`. Issue-by-issue spec:
see `ISSUES.md`.

---

## Run it locally (fastest way to see it working)

You need Python 3.11+ and Node 18+. No external accounts required for local
use — auth, DB, and file storage all default to zero-config local backends.

### 1. Backend

```bash
cd backend
python3 -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # defaults already work locally, edit if you want
uvicorn app.main:app --reload --port 8000
```

Backend is now at http://localhost:8000 (interactive docs at
http://localhost:8000/docs). It creates `backend/dev.db` (SQLite) and a
`backend/uploads/` folder automatically on first run — nothing else to set up.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env        # default VITE_API_BASE_URL=http://localhost:8000 is correct
npm run dev
```

Open http://localhost:5173. Sign up as a professor, create an assignment,
add a question with an AI-reference solution upload, then sign up a second
account as a student (different browser / incognito tab) to submit code.
After a submission or two, go back to the professor account, open the
question, hit **Run Analysis**, then **View Flagged Students**.

`COLLEGE_EMAIL_DOMAIN` in `backend/.env` is blank by default so any email
works locally — set it to your real college domain before deploying.

The perplexity signal will show as 0% locally until you deploy the HF Space
(step 3 below) and point `HF_SPACE_URL` at it — everything else (peer
similarity, AI-reference similarity, the whole UI) works fully without it.

### 3. (Optional but recommended) Perplexity model — Hugging Face Space

This hosts the ~700MB PolyCoder-160M model *outside* the main backend, so
Render's free tier doesn't OOM.

1. Create a free Hugging Face account -> New Space -> SDK **Docker** -> CPU
   Basic (free, no card).
2. Push the contents of `hf_space/` (this repo) as the Space's repo root
   (`app.py`, `Dockerfile`, `requirements.txt`, `README.md`).
3. Wait for it to build (~5 min first time — downloads model weights).
4. Copy the Space's URL, e.g. `https://<you>-polycoder-perplexity.hf.space`,
   and set `HF_SPACE_URL=https://<you>-polycoder-perplexity.hf.space/score`
   in `backend/.env`. Restart the backend.
5. Sanity check: `curl -X POST https://<you>-polycoder-perplexity.hf.space/score -H "Content-Type: application/json" -d '{"code":"int main() { return 0; }"}'`
   should return `{"avg": ..., "variance": ..., "n_lines": ...}` within
   ~10-30s (free Spaces cold-start after inactivity).

---

## Deploying for real (so others can use it, not just you)

All free tier, no credit card, per `RESOURCES.md`.

1. **Push this repo to GitHub** (new repo, or your team's existing one).
2. **Database + storage (optional upgrade from local):** create a free
   Supabase project. Grab its Postgres connection string for
   `DATABASE_URL`. If you also want Supabase Storage instead of local disk,
   grab `SUPABASE_URL` + `SUPABASE_SERVICE_KEY`, create a bucket, and set
   `STORAGE_BACKEND=supabase`.
3. **Backend -> Render:** New -> Web Service -> connect the GitHub repo,
   root directory `backend/`, Render auto-detects the `Dockerfile`. Add all
   env vars from `backend/.env.example` in Render's dashboard (real values
   this time — `DATABASE_URL`, `JWT_SECRET`, `COLLEGE_EMAIL_DOMAIN`,
   `HF_SPACE_URL`, `FRONTEND_ORIGIN` = your Vercel URL once you have it).
   Deploy. Note the resulting URL, e.g. `https://dsa-portal-api.onrender.com`.
4. **Perplexity model -> Hugging Face Space:** see step 3 above if you
   haven't already. Point the Render backend's `HF_SPACE_URL` at it.
5. **Frontend -> Vercel:** New Project -> import the GitHub repo, root
   directory `frontend/`, framework preset "Vite". Add env var
   `VITE_API_BASE_URL=https://dsa-portal-api.onrender.com` (your Render
   URL from step 3). Deploy. Vercel gives you a `https://your-app.vercel.app`
   URL — that's the link you share.
6. Go back to Render and set `FRONTEND_ORIGIN` to that Vercel URL (for
   CORS), redeploy the backend.

That's it — `https://your-app.vercel.app` is the live site. Render's free
tier spins down after inactivity, so the first request after a while takes
~30-50s to wake back up; that's normal on free tier, not a bug.

## Repo layout

```
backend/     FastAPI app (see HANDOFF.md "Repo structure" for the full tree)
frontend/    React + Vite + Tailwind
hf_space/    Standalone HF Space app hosting the perplexity model
cyhi-logs/   Session/decision log — don't edit by hand, cyhi CLI manages it
```
