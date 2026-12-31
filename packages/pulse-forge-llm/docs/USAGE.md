# PulseForge Usage

Run commands from the packages/pulse-forge-llm directory so the relative config and data paths resolve.

## 1. Prepare JSONL data

The trainer expects a JSONL file accepted by TRL SFTTrainer. The supplied example uses a conversational messages array with system, user and assistant roles. Use only data you are authorized to process.

## 2. Train a LoRA adapter

```bash
python -m pulse_forge.train --config configs/lora_sft.yaml
```

The current implementation is LoRA supervised fine-tuning. It does not configure bitsandbytes 4-bit loading and should not be described as QLoRA.

## 3. Merge adapter weights

```bash
python -m pulse_forge.merge --base Qwen/Qwen2.5-Coder-7B-Instruct --adapter outputs/pulseforge-lora --out outputs/merged
```

## 4. Evaluate perplexity

```bash
python -m pulse_forge.eval --model outputs/merged --data data/eval.jsonl
```

The evaluator reports sample count, mean loss and perplexity. Task-specific accuracy and benchmark scoring are not implemented.

## 5. Export

The current repository does not include a complete automated GGUF/Ollama export command. Follow the target runtime's official conversion/import instructions and validate the resulting model before distribution.
