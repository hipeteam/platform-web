import sys
import re

sys.stdout.reconfigure(encoding='utf-8')
with open('dev-frontend/src/features/anima-arena/services/beastCatalog.ts', 'r', encoding='utf-8') as f:
    text = f.read()

for target in ['flame_raptor', 'leviathan_cannon', 'thunder_monarch', 'aqua_turtle', 'dew_moth']:
    m = re.search(rf'{target}:\s*{{(.*?)\n  }},', text, re.DOTALL)
    if m:
        print(f'=== {target} ===')
        print(m.group(0))
