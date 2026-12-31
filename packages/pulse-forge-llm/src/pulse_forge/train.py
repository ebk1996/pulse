import argparse
from pathlib import Path
import yaml
from datasets import load_dataset
from peft import LoraConfig
from transformers import AutoModelForCausalLM, AutoTokenizer
from trl import SFTConfig, SFTTrainer


def main() -> None:
    parser = argparse.ArgumentParser(description='LoRA SFT trainer for PulseForge')
    parser.add_argument('--config', required=True, help='Path to YAML config')
    args = parser.parse_args()

    cfg = yaml.safe_load(Path(args.config).read_text(encoding='utf-8'))
    model_id = cfg['model_name_or_path']

    tokenizer = AutoTokenizer.from_pretrained(model_id, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(
        model_id,
        dtype='auto',
        device_map='auto',
    )

    lora_cfg = cfg['lora']
    peft_config = LoraConfig(
        r=int(lora_cfg['r']),
        lora_alpha=int(lora_cfg['lora_alpha']),
        lora_dropout=float(lora_cfg['lora_dropout']),
        bias='none',
        task_type='CAUSAL_LM',
        target_modules=list(lora_cfg['target_modules']),
    )

    dataset = load_dataset('json', data_files=cfg['train_file'], split='train')

    sft_args = SFTConfig(
        output_dir=cfg['output_dir'],
        learning_rate=float(cfg['learning_rate']),
        num_train_epochs=float(cfg['num_train_epochs']),
        per_device_train_batch_size=int(cfg['per_device_train_batch_size']),
        gradient_accumulation_steps=int(cfg['gradient_accumulation_steps']),
        bf16=bool(cfg.get('bf16', True)),
        logging_steps=10,
        save_strategy='epoch',
    )

    trainer = SFTTrainer(
        model=model,
        args=sft_args,
        train_dataset=dataset,
        processing_class=tokenizer,
        peft_config=peft_config,
    )
    trainer.train()
    trainer.save_model(cfg['output_dir'])
    tokenizer.save_pretrained(cfg['output_dir'])


if __name__ == '__main__':
    main()
