import sys
import json
import re

sys.stdout.reconfigure(encoding='utf-8')

with open('dev-frontend/src/features/anima-arena/services/beastCatalog.ts', 'r', encoding='utf-8') as f:
    text_bc = f.read()

with open('dev-frontend/src/features/anima-arena/services/beastCatalogP3.ts', 'r', encoding='utf-8') as f:
    text_p3 = f.read()

with open('dev-frontend/src/features/anima-arena/services/beastCatalogP4.ts', 'r', encoding='utf-8') as f:
    text_p4 = f.read()

with open('dev-frontend/src/features/anima-arena/services/beastModelCatalog.ts', 'r', encoding='utf-8') as f:
    text_bmc = f.read()

mapped = dict(re.findall(r'([a-z0-9_]+):\s*[\'"]([^\'"]+)[\'"]', text_bmc))

def extract_all(text):
    results = {}
    pattern = re.compile(r'^\s*([a-z0-9_]+):\s*{(.*?)\n\s*},', re.M | re.DOTALL)
    for m in pattern.finditer(text):
        s_id = m.group(1)
        if s_id in ['tank', 'beast', 'ancient', 'mythic', 'arcane', 'aberrant', 'fighter', 'attacker', 'assassin', 'ranged', 'support', 'controller', 'control', 'fire', 'water']:
            continue
        body = m.group(2)
        get_val = lambda k: (re.search(rf'{k}:\s*[\'"]([^\'"]+)[\'"]', body) or [None, None])[1]
        get_num = lambda k: (re.search(rf'{k}:\s*([0-9]+)', body) or [None, None])[1]

        name = get_val('name') or s_id
        title = get_val('title') or ''
        elem = get_val('element') or 'unknown'
        role = get_val('role') or 'unknown'
        rarity = get_val('rarity') or 'Common'
        group = get_val('group') or 'beast'
        stage = int(get_num('stage') or 1)
        evolvesTo = get_val('evolvesTo')
        evolveLevel = int(get_num('evolveLevel') or 16) if evolvesTo else None
        pokedexId = int(get_num('pokedexId') or 0)
        desc = get_val('description') or ''

        results[s_id] = {
            'id': s_id,
            'name': name,
            'title': title,
            'element': elem,
            'role': role,
            'rarity': rarity,
            'group': group,
            'stage': stage,
            'evolvesTo': evolvesTo,
            'evolveLevel': evolveLevel,
            'description': desc,
            'modelUrl': mapped.get(s_id, None),
            'artworkUrl': f"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{pokedexId}.png" if pokedexId else "",
            'spriteGif': f"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/{pokedexId}.gif" if pokedexId else ""
        }
    return results

all_beasts = {**extract_all(text_bc), **extract_all(text_p3), **extract_all(text_p4)}
beasts_list = list(all_beasts.values())
modeled_count = sum(1 for b in beasts_list if b['modelUrl'])

output_data = {
    "beasts": beasts_list,
    "externalTargets": {}
}

# 1. Write beast-data.json
with open('dev-frontend/public/beast-data.json', 'w', encoding='utf-8') as f:
    json.dump(output_data, f, ensure_ascii=False, indent=2)

# 2. Update beast-evolution-matrix.html
with open('dev-frontend/public/beast-evolution-matrix.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Update KPI
html = re.sub(r'(<div class="kpi-num" id="kpi-total"[^>]*>)[0-9]+(</div>)', rf'\g<1>{modeled_count}\g<2>', html)

# Replace DATA in script
idx1 = html.find('const DATA =')
idx2 = html.find('const BEASTS =', idx1)
if idx1 != -1 and idx2 != -1:
    json_str = json.dumps(output_data, ensure_ascii=False, indent=2)
    html = html[:idx1] + f'const DATA = {json_str};\n    ' + html[idx2:]

# Also update family descriptions if any mentions Hỏa Khủng Long
html = html.replace('Hỏa Khủng Long', 'Hỏa Tích Chiến Tướng')
html = html.replace('Huyền Vũ Thần Pháo', 'Huyền Vũ Thần Quy')
html = html.replace('Lôi Đình Cuồng Thú', 'Lôi Đình Thử Vương')

with open('dev-frontend/public/beast-evolution-matrix.html', 'w', encoding='utf-8') as f:
    f.write(html)

print(f'Synchronized {len(beasts_list)} beasts ({modeled_count} 3D modeled) with beast-data.json and beast-evolution-matrix.html')
