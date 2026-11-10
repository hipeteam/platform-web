import sys
import re

sys.stdout.reconfigure(encoding='utf-8')

with open('dev-frontend/src/features/anima-arena/services/beastCatalog.ts', 'r', encoding='utf-8') as f:
    text_bc = f.read()

pattern = re.compile(r'^\s*([a-z0-9_]+):\s*{(.*?)\n\s*},', re.M | re.DOTALL)
for m in pattern.finditer(text_bc):
    s_id = m.group(1)
    body = m.group(2)
    evolvesTo = re.search(r'evolvesTo:\s*[\'"]([^\'"]+)[\'"]', body)
    if evolvesTo:
        name = re.search(r'name:\s*[\'"]([^\'"]+)[\'"]', body).group(1)
        archetype = re.search(r'archetype:\s*[\'"]([^\'"]+)[\'"]', body).group(1)
        stage = re.search(r'stage:\s*([0-9]+)', body).group(1)
        level = re.search(r'evolveLevel:\s*([0-9]+)', body)
        lvl_str = level.group(1) if level else '16'
        print(f"[{s_id}] (Stage {stage}, {archetype}) '{name}' ➔ '{evolvesTo.group(1)}' at Lv.{lvl_str}")
