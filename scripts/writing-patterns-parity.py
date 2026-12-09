#!/usr/bin/env python3
"""Regenerate src/lib/writing-patterns.parity.json from deslop.py itself.

The TypeScript port in src/lib/writing-patterns.ts must agree with the Python
checker it was ported from. This script runs the Python rules over each sample
text and records what they found, so the parity test compares against the
real checker rather than against numbers someone typed.

Usage:
    python3 scripts/writing-patterns-parity.py <path/to/deslop.py> [fixture.json]

The fixture's sample texts are read from the existing fixture and only the
expected values are rewritten, so adding a sample means adding its text to the
JSON and re-running this. Each text goes through deslop's `--text` path
(`_fold`, then `audit(..., 'analysis')`).
"""
import importlib.util
import json
import sys
from pathlib import Path

if len(sys.argv) < 2:
    sys.exit(__doc__)

spec = importlib.util.spec_from_file_location('deslop', sys.argv[1])
deslop = importlib.util.module_from_spec(spec)
spec.loader.exec_module(deslop)

fixture_path = Path(sys.argv[2] if len(sys.argv) > 2 else
                    Path(__file__).resolve().parent.parent / 'src/lib/writing-patterns.parity.json')
fixture = json.loads(fixture_path.read_text(encoding='utf-8'))

contrast_labels = {label for _, label in deslop.CONTRASTS}

for sample in fixture['samples']:
    text = deslop._fold(sample['text'])
    flat, _ = deslop._flatten(text)
    words = deslop.word_count(flat)
    hits = deslop.audit(text, 'analysis')
    contrasts = [h['match'] for h in hits['phrases'] if h['label'] in contrast_labels]
    dash_heavy = any(h['label'] == 'dash-heavy' for h in hits['punctuation'])
    sample['expected'] = {
        'words': words,
        'dashes': len(deslop.DASH.findall(flat)),
        'dashOver': dash_heavy,
        'contrasts': sorted(contrasts),
        'contrastAllowance': int(deslop.PROFILES['analysis']['budget']['phrases'] * words / 1000),
    }

fixture['generatedBy'] = 'scripts/writing-patterns-parity.py over deslop.py (profile analysis)'
fixture_path.write_text(json.dumps(fixture, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'wrote {len(fixture["samples"])} samples to {fixture_path}')
