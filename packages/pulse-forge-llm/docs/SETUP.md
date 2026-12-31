# PulseForge Setup

## Requirements

- Python 3.10 or newer.
- A CUDA-capable PyTorch environment is recommended for the supplied 7B model configuration.
- Hugging Face access and acceptance of the selected model's license.
- Sufficient local storage for model weights, datasets, adapter checkpoints and merged output.

## Install

From the Pulse repository root:

```bash
python -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e packages/pulse-forge-llm
```

Install a PyTorch wheel matching your hardware using the official PyTorch installation selector if the default package is not appropriate.

## Configure

Edit packages/pulse-forge-llm/configs/lora_sft.yaml. The script reads model_name_or_path, train_file, output_dir, sequence length, training hyperparameters and LoRA settings from this file.

The .env.example file is a convenience reference only; the scripts do not automatically load .env files. Hugging Face credentials should be supplied through the supported HF_TOKEN environment variable or the Hugging Face CLI login. Never commit tokens.

The supplied config targets Qwen2.5-Coder-7B-Instruct. Confirm the model license and estimate VRAM/disk requirements before downloading.
