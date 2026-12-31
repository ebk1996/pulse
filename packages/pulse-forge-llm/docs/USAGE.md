# Usage

1. Prepare JSONL training data (`instruction`, `input`, `output` or `messages`).
2. Train LoRA/QLoRA adapter:
   `python -m pulse_forge.train --config configs/lora_sft.yaml`
3. Merge adapter into standalone weights:
   `python -m pulse_forge.merge --base $BASE_MODEL_ID --adapter outputs/lora --out outputs/merged`
4. Benchmark perplexity & task accuracy:
   `python -m pulse_forge.eval --model outputs/merged --data data/eval.jsonl`
5. Import into Ollama using `Modelfile.template`.
