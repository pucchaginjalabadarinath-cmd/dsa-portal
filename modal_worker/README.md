---
title: PolyCoder Perplexity Scorer
emoji: 🧮
colorFrom: blue
colorTo: gray
sdk: docker
pinned: false
---

# PolyCoder Perplexity Scorer

One endpoint, `POST /score {"code": "..."}` -> `{avg, variance, n_lines}`,
wrapping `NinedayWang/PolyCoder-160M`. Backs `perplexity_service.py` in the
main backend (PERPLEXITY_MODE=remote) — see backend ISSUES.md #9 and #22.

Deploy: new HF Space -> SDK "Docker" -> CPU Basic (free) -> push this
folder as the Space repo root. First request after inactivity cold-starts
(budget ~10-30s).
