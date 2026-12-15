import math
from typing import List
import modal

MODEL_NAME = "NinedayWang/PolyCoder-160M"

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "fastapi==0.115.0",
        "transformers>=4.23.0",
        "torch",
        extra_index_url="https://download.pytorch.org/whl/cpu",
    )
    .run_commands(
        f'python -c "from transformers import AutoModelForCausalLM, AutoTokenizer; '
        f"AutoTokenizer.from_pretrained('{MODEL_NAME}'); "
        f"AutoModelForCausalLM.from_pretrained('{MODEL_NAME}')\""
    )
)

app = modal.App("dsa-perplexity", image=image)


@app.cls(cpu=2.0, memory=2048, scaledown_window=60)
class PerplexityModel:
    @modal.enter()
    def load_model(self):
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.torch = torch
        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
        self.model = AutoModelForCausalLM.from_pretrained(MODEL_NAME)
        self.model.eval()

    @modal.method()
    def compute(self, code: str) -> dict:
        lines: List[str] = [ln for ln in code.splitlines() if ln.strip()]
        scores = []
        for line in lines:
            inputs = self.tokenizer(line, return_tensors="pt")
            if inputs["input_ids"].shape[1] < 2:
                continue
            with self.torch.no_grad():
                out = self.model(**inputs, labels=inputs["input_ids"])
            scores.append(float(math.exp(out.loss.item())))

        if not scores:
            return {"avg": 0.0, "variance": 0.0, "n_lines": 0}
        avg = sum(scores) / len(scores)
        variance = sum((s - avg) ** 2 for s in scores) / len(scores)
        return {"avg": avg, "variance": variance, "n_lines": len(scores)}


@app.function(image=image)
@modal.asgi_app()
def fastapi_app():
    from fastapi import FastAPI
    from pydantic import BaseModel

    web_app = FastAPI(title="PolyCoder Perplexity Scorer")

    class ScoreRequest(BaseModel):
        code: str

    class ScoreResponse(BaseModel):
        avg: float
        variance: float
        n_lines: int

    @web_app.post("/score", response_model=ScoreResponse)
    def score(req: ScoreRequest):
        return PerplexityModel().compute.remote(req.code)

    @web_app.get("/health")
    def health():
        return {"status": "ok", "model": MODEL_NAME}

    return web_app