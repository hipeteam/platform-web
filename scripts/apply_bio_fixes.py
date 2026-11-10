import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('dev-frontend/src/features/anima-arena/services/beastCatalog.ts', 'r', encoding='utf-8') as f:
    c = f.read()

# 1. flame_raptor
c = c.replace("name: 'Hỏa Khủng Long',", "name: 'Hỏa Tích Chiến Tướng',")

# 2. aqua_turtle archetype ray -> turtle
c = c.replace("archetype: 'ray',\n    element: 'water',\n    role: 'tank',\n    rarity: 'Common',\n    stage: 1,\n    evolvesTo: 'tidal_tortoise',",
              "archetype: 'turtle',\n    element: 'water',\n    role: 'tank',\n    rarity: 'Common',\n    stage: 1,\n    evolvesTo: 'tidal_tortoise',")

# 3. dew_moth archetype slime -> phoenix
c = c.replace("name: 'Bướm Sương',\n    title: 'Cánh Sương Ban Mai',\n    group: 'arcane',\n    archetype: 'slime',",
              "name: 'Bướm Sương',\n    title: 'Cánh Sương Ban Mai',\n    group: 'arcane',\n    archetype: 'phoenix',")

# 4. static_finch archetype rodent -> phoenix
c = c.replace("name: 'Tước Tĩnh Điện',\n    title: 'Tước Nhỏ Tia Điện',\n    group: 'beast',\n    archetype: 'rodent',",
              "name: 'Tước Tĩnh Điện',\n    title: 'Tước Nhỏ Tia Điện',\n    group: 'beast',\n    archetype: 'phoenix',")

# 5. thunder_monarch name
c = c.replace("name: 'Lôi Đình Cuồng Thú',", "name: 'Lôi Đình Thử Vương',")

# 6. leviathan_cannon name
c = c.replace("name: 'Huyền Vũ Thần Pháo',", "name: 'Huyền Vũ Thần Quy',")

with open('dev-frontend/src/features/anima-arena/services/beastCatalog.ts', 'w', encoding='utf-8') as f:
    f.write(c)

print('Updated beastCatalog.ts with purebred biological names and archetypes.')
