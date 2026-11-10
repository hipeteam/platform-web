import sys
import re

sys.stdout.reconfigure(encoding='utf-8')

def extract_evolutions(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        text = f.read()
    pattern = re.compile(r'^\s*([a-z0-9_]+):\s*{(.*?)\n\s*},', re.M | re.DOTALL)
    beasts = {}
    for m in pattern.finditer(text):
        s_id = m.group(1)
        if s_id in ['tank', 'beast', 'ancient', 'mythic', 'arcane', 'aberrant', 'fighter', 'attacker', 'assassin', 'ranged', 'support', 'controller', 'control', 'fire', 'water']:
            continue
        body = m.group(2)
        get_val = lambda k: (re.search(rf'{k}:\s*[\'"]([^\'"]+)[\'"]', body) or [None, None])[1]
        get_num = lambda k: (re.search(rf'{k}:\s*([0-9]+)', body) or [None, None])[1]

        name = get_val('name') or s_id
        archetype = get_val('archetype') or ''
        group = get_val('group') or ''
        element = get_val('element') or ''
        stage = int(get_num('stage') or 1)
        evolvesTo = get_val('evolvesTo')
        evolveLevel = int(get_num('evolveLevel') or 16) if evolvesTo else None
        desc = get_val('description') or ''

        beasts[s_id] = {
            'id': s_id,
            'name': name,
            'archetype': archetype,
            'group': group,
            'element': element,
            'stage': stage,
            'evolvesTo': evolvesTo,
            'evolveLevel': evolveLevel,
            'desc': desc
        }
    return beasts

all_beasts = {}
all_beasts.update(extract_evolutions('dev-frontend/src/features/anima-arena/services/beastCatalog.ts'))
all_beasts.update(extract_evolutions('dev-frontend/src/features/anima-arena/services/beastCatalogP3.ts'))
all_beasts.update(extract_evolutions('dev-frontend/src/features/anima-arena/services/beastCatalogP4.ts'))

print(f'Total species scanned: {len(all_beasts)}')
print('\n=== ALL EVOLUTION LINKS IN CODEBASE ===')
for s_id, b in all_beasts.items():
    if b['evolvesTo']:
        target = all_beasts.get(b['evolvesTo'])
        target_name = target['name'] if target else b['evolvesTo']
        target_arch = target['archetype'] if target else '?'
        target_group = target['group'] if target else '?'
        same_arch = '✓ CÙNG LOÀI' if (target and target['archetype'] == b['archetype']) else '❌ KHÁC LOÀI'
        print(f"{b['name']} ({s_id}, {b['archetype']}) Lv.{b['evolveLevel']} ➔ {target_name} ({b['evolvesTo']}, {target_arch}) | {same_arch}")
