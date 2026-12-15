# CodeForensics — Multi-Signal Code Plagiarism & AI-Authorship Analysis

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://dsa-portal-beta.vercel.app)
[![Backend API](https://img.shields.io/badge/API-FastAPI_on_Render-009688?style=for-the-badge&logo=fastapi)](https://dsa-portal-4uw4.onrender.com/docs)
[![Inference](https://img.shields.io/badge/GPU_Inference-Modal-7C3AED?style=for-the-badge)](https://modal.com)
[![Gemini](https://img.shields.io/badge/Audit_Engine-Gemini_3.5_Flash--Lite-4285F4?style=for-the-badge&logo=google)](https://ai.google.dev)

**CodeForensics** is a C/C++ academic code-integrity platform built for university lab submissions and faculty plagiarism review. It combines **token-based Winnowing fingerprinting**, **AI-reference solution anchoring**, **neural token perplexity (`PolyCoder-160M`)**, and **shared-device proxy telemetry**, feeding flagged cases into a **human-in-the-loop `Gemini 3.5 Flash-Lite` forensic workflow** that distinguishes variable renaming from genuine algorithmic differences and generates targeted viva questions.

> **Live Demo Note:** [Open CodeForensics](https://dsa-portal-beta.vercel.app) — Hosted on Render's free tier; the first request after inactivity takes ~30–50 seconds to cold-start.

## Interface Preview

| Platform Overview | Faculty Flagged Queue (Peer / AI / Perplexity Breakdown) |
| :---: | :---: |
| ![Landing Page](docs/landing.png) | ![Flagged Queue](docs/flagged-queue.png) |

| Side-by-Side Matched Code Regions | Gemini 3.5 Flash-Lite Forensic Brief & Viva Question |
| :---: | :---: |
| ![Code Diff Viewer](docs/code-diff.png) | ![Gemini Forensic Brief](docs/gemini-brief.png) |

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend Layer · React + Vite + Tailwind (Vercel)"]
        S["Student Portal<br/>Code Submission · Deadlines · Rubric Grades"]
        F["Faculty Review Console<br/>Risk Matrix · Side-by-Side Diff · Viva Questions"]
    end

    subgraph Core["Application & Integrity Layer · FastAPI (Render)"]
        RBAC["Role-Based Access Control<br/>JWT Auth · Institutional Domain Guard"]
        TEL["Submission Telemetry<br/>Shared-Device & Proxy Flagging"]
        ORCH["Forensic Batch Orchestrator"]
    end

    subgraph Engine["Multi-Signal Detection & Triage Pipeline"]
        WIN["1. Structural Similarity<br/>Token-Based Winnowing Fingerprinting<br/>(Peer-to-Peer & Hidden AI-Reference)"]
        PPL["2. Neural Perplexity Service<br/>PolyCoder-160M on Modal<br/>Per-Line Surprise & Variance"]
        LLM["3. Human-in-the-Loop Audit<br/>Gemini 3.5 Flash-Lite + Pydantic<br/>Obfuscation vs. Logic Diff + Viva"]
    end

    DB[("PostgreSQL & Object Storage")]

    S -->|"C/C++ Source"| RBAC --> TEL --> DB
    F -->|"Trigger Evaluation"| ORCH
    ORCH --> WIN
    ORCH -->|"Async /score"| PPL
    WIN & PPL -->|"Composite Risk Score"| DB
    F -->|"Inspect Flagged Pair"| LLM -->|"Schema-Validated JSON"| F
```

## Preliminary Evaluation (Code Signals)

Evaluated across **60 labeled C/C++ submission pairs** to measure whether combining AI-reference anchoring and `PolyCoder-160M` perplexity reduces false positives caused by shared C++ boilerplate and standard algorithm templates. *(Note: Evaluates the three code-based signals only, excluding device/IP telemetry.)*

| Pipeline Configuration | Active Signals | F1 Score | False Positives | Impact |
| :--- | :--- | :---: | :---: | :--- |
| **Structural-Only Baseline** | Token-Based Winnowing (`copydetect`) | `0.66` | `24` | Over-flags short, idiomatic C/C++ solutions sharing I/O boilerplate |
| **CodeForensics (Multi-Signal)** | Winnowing + AI-Reference Match + `PolyCoder-160M` Perplexity | **`0.71`** | **`19`** | **+0.05 F1 improvement** and **20.8% reduction in false positives** |

## Core Engineering Highlights

* **Multi-Signal Detection Pipeline:**
  * **Token-Based Winnowing (`copydetect`):** Tokenizes C/C++ source via Pygments and applies k-gram Winnowing fingerprinting to resist whitespace, comment, and identifier-renaming edits across peer pairs and hidden AI-generated reference solutions.
  * **Decoupled `PolyCoder-160M` Perplexity Worker:** Hosts `NinedayWang/PolyCoder-160M` on **Modal** to score per-line token perplexity and variance without memory overhead on the main FastAPI server.
* **Schema-Validated AI Triage (`Gemini 3.5 Flash-Lite` + `Pydantic`):**
  * Enforces strict **Pydantic** response schemas so faculty receive structured audit cards separating cosmetic renaming from logic divergence alongside **code-specific viva questions**.
* **Classroom Governance & Proxy Guardrails:**
  * Role-based access control (Professor vs. Student), institutional email domain enforcement, deadline enforcement, rubric grading, and shared-device/IP anomaly flagging.

## Limitations & Ethics

* **Benchmark Sample Size:** The +0.05 F1 improvement and false-positive reduction (`24` $\to$ `19`) are preliminary findings on 60 C/C++ pairs; larger multi-course validation is needed.
* **Short & Formulaic C++ Code:** Introductory DSA problems share standard headers (`#include <bits/stdc++.h>`) and I/O templates, which can yield low perplexity and high token overlap even on independent solutions.
* **Shared Campus Wi-Fi Collisions:** Same-IP and device-session telemetry can trigger false flags on shared hostel or lab networks and is surfaced strictly as a soft indicator, never an automated penalty.
* **Human-in-the-Loop Decision Making:** Automated scores and Gemini viva prompts assist faculty triage only; instructors make all final academic integrity determinations.

## Repository Layout

```text
├── backend/         # FastAPI service, RBAC, proxy telemetry, batch forensic pipeline, Gemini Pydantic schemas
├── frontend/        # React, Vite, and Tailwind CSS faculty & student dashboards
├── modal_worker/    # Containerized PolyCoder-160M perplexity inference service
└── docs/            # UI screenshots (landing.png, flagged-queue.png, code-diff.png, gemini-brief.png)
```

<details>
<summary><strong>Local Development Setup (Click to expand)</strong></summary>

1. **Backend (`Python 3.11+`):**
   ```bash
   cd backend
   python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   cp .env.example .env
   uvicorn app.main:app --reload --port 8000
   ```
2. **Frontend (`Node 18+`):**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. **Optional Workers:** Set `HF_SPACE_URL` (Modal perplexity endpoint) and `GEMINI_API_KEY` in `backend/.env`.
</details>