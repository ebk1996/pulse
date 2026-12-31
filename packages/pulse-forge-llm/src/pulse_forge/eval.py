import argparse
import json
import math
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate merged checkpoint perplexity")
    parser.add_argument("--model", required=True)
    parser.add_argument("--data", required=True)
    args = parser.parse_args()

    tokenizer = AutoTokenizer.from_pretrained(args.model, use_fast=True)
    model = AutoModelForCausalLM.from_pretrained(
        args.model, torch_dtype="auto", device_map="auto"
    )
    model.eval()

    losses = []
    for line_number, line in enumerate(Path(args.data).read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue
        row = json.loads(line)
        prompt = row.get("prompt")
        expected = row.get("expected")
        if not isinstance(prompt, str) or not isinstance(expected, str):
            raise ValueError(f"Evaluation row {line_number} must contain string prompt and expected fields.")
        text = prompt + "\n" + expected
        inputs = tokenizer(text, return_tensors="pt").to(model.device)
        with torch.no_grad():
            output = model(**inputs, labels=inputs["input_ids"])
            losses.append(float(output.loss))

    if not losses:
        raise ValueError("Evaluation dataset contains no valid samples.")
    mean_loss = sum(losses) / len(losses)
    perplexity = math.exp(min(mean_loss, 20.0))
    print(json.dumps({"samples": len(losses), "loss": mean_loss, "perplexity": perplexity}, indent=2))


if __name__ == "__main__":
    main()
