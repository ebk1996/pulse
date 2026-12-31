# PulseForge LLM

PulseForge is a local-first Python toolkit for supervised fine-tuning with LoRA adapters, merging adapters into a base checkpoint, and evaluating token-level loss/perplexity on JSONL prompts.

**Current scope:** the supplied scripts implement LoRA SFT. They do not currently configure bitsandbytes 4-bit quantization, so this repository must not be marketed as a working QLoRA pipeline yet. No model weights are included.

## Requirements

- Python 3.10+
- CUDA-capable PyTorch installation recommended.
- Enough GPU memory for the selected base model. The sample configuration targets Qwen2.5-Coder-7B-Instruct; actual requirements vary with precision, sequence length, batch size and hardware.
- Hugging Face access and license compliance for the model you select.

## Install

From the Pulse repository root:

```bash
python -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e packages/pulse-forge-llm
```

Install PyTorch using the official command appropriate for your CUDA/CPU environment before installing the rest of the training stack if the default wheel is unsuitable.

## Configure

Edit packages/pulse-forge-llm/configs/lora_sft.yaml. It defines model_name_or_path, train_file, output_dir, max_seq_length, learning rate, epochs, batch size, gradient accumulation and LoRA rank/alpha/dropout/target modules.

The example training data uses a conversational messages array. Replace it with licensed, high-quality data appropriate to your model. Do not include customer secrets or private source code without authorization.

## Train

Run from the packages/pulse-forge-llm directory so relative paths resolve:

```bash
python -m pulse_forge.train --config configs/lora_sft.yaml
```

The output directory contains the adapter and tokenizer files.

## Merge

```bash
python -m pulse_forge.merge --base Qwen/Qwen2.5-Coder-7B-Instruct --adapter outputs/pulseforge-lora --out outputs/merged
```

Merging writes a standalone model checkpoint. Ensure sufficient disk space and review the model's license before sharing it.

## Evaluate

```bash
python -m pulse_forge.eval --model outputs/merged --data data/eval.jsonl
```

The current evaluator reports sample count, mean loss and perplexity. It does not yet compute task-specific correctness or benchmark scores.

## Limitations and safety

- LoRA SFT only; no QLoRA/4-bit quantization path is implemented.
- No dataset validation, deduplication, PII filtering or prompt-injection filtering.
- No checkpoint signing, model card generation or license validation.
- Do not publish fine-tuned weights until training data provenance and base-model terms have been reviewed.

## NOVA links

- [Pulse source](https://github.com/ebk1996/pulse)
- [PulseForge product page](https://fleet.novacode.win/pulse-forge/)
- [NOVA resource library](https://fleet.novacode.win/resource-library/)
