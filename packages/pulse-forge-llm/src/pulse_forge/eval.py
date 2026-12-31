import argparse
import json
import math
from pathlib import Path
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer


def main() -> None:
    parser = argparse.ArgumentParser(description='Evaluate merged checkpoint perplexity')
    parser.add_argument('--model', required=True)
    parser.add_argument('--data', required=True)
    args = parser.parse_args()

    tokenizer = AutoTokenizer.from_pretrained(args.model, use_fast=True)
    model = AutoModelForCausalLM.from_pretrained(args.model, dtype='auto', device_map='auto')
    model.eval()

    losses = []
    for line in Path(args.data).read_text(encoding='utf-8').splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        text = row.get('prompt', '') + '\n' + row.get('expected', '')
        inputs = tokenizer(text, return_tensors='pt').to(model.device)
        with torch.no_grad():
            out = model(**inputs, labels=inputs['input_ids'])
            losses.append(float(out.loss))

    mean_loss = sum(losses) / max(1, len(losses))
    ppl = math.exp(min(mean_loss, 20.0))
    print(json.dumps({'samples': len(losses), 'loss': mean_loss, 'perplexity': ppl}, indent=2))


if __name__ == '__main__':
    main()
