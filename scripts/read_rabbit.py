import sys

sys.stdout.reconfigure(encoding='utf-8')
with open('platform-web/src/features/anima-arena/services/beastCatalog.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, l in enumerate(lines[90:130], 91):
    print(f'{i}: {l}', end='')
