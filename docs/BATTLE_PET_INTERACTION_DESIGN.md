# Battle Pet World — Creature, Habitat & Social Interaction Design

**Document Status:** Creative & Systems Design Proposal (Read-Only Phase)  
**Target Feature:** `/pet-world` (`src/features/pet-world/`)  
**Scope:** Player-to-creature interaction model (Part G1–G2), Creature-to-creature social dynamics (Part G3–G4), 8 Living Biomes/Habitats (Part J), and Replayable Daily/Mini-Game/Social Loops (Part K).

---

## 1. Audit of Current Interaction Systems

### 1.1 What Exists Today in `InteractivePlaygroundStage.tsx`
The active Playground tab (`Tab 0` in `VirtualPetDashboard.tsx`) implements 6 basic client-side interactions:
1. **Tap Ground to Walk (`handleStageClick`)**: Moves `petPos` (`x: 15..85%, y: 40..75%`) over `1.6s` and spawns a `🐾` particle.
2. **Tap Creature to Pet (`handlePetDirect`)**: Plays `petSound.playPetPop()`, shows `"🥰 Thích quá, cảm ơn sen nhé!"`, spawns `💖` & `✨`, increases local `happiness` (`+5`), and calls `onBondGain(5)`.
3. **Drag-and-Drop Lift (`handleMouseDown` / `Move` / `Up`)**: Lets the user drag the creature with the mouse and drops it back to `y >= 50%` with `"✨ Tiếp đất an toàn!"`. *(Bug: No touch events `onTouchStart`/`onTouchMove`/`onTouchEnd` exist, so drag-and-drop is broken on mobile screens!)*
4. **Drop Food (`handleDropFood`)**: Drops a `🍗` icon at `x = 25%` or `75%`; creature walks over, pauses `1.5s`, gains `+10` local happiness and `+15` local toast bond.
5. **Drop Ball (`handleDropBall`)**: Drops a `⚽` icon; creature walks over, pauses `1.5s`, gains `+8` local happiness and `+10` local toast bond.
6. **Toggle Sleep (`toggleSleep`)**: Switches background gradient to night and floats `"Zzz..."`.

### 1.2 Critical Gaps in Current Interactions
- **Ephemeral Client-Only State**: `onBondGain` in `VirtualPetDashboard.tsx` (line 217) **only triggers a Snackbar toast** (`setToastMessage(...)`)! It never updates `activeCreature.bond` in React state or persists bond/care gains to the backend.
- **Zero Species or Personality Differentiation**: A fierce `ember_wolf`, a colossal `moss_golem`, and a gentle `bloom_guardian` all say the exact same dialogue (`"🥰 Thích quá, cảm ơn sen nhé!"`, `"✨ Cỏ ở đây êm ghê!"`) and react identically to food and toys.
- **Single-Creature Isolation**: Only `creatures[0]` is ever rendered in the playground. Players cannot see their other collected creatures or watch two creatures interact.
- **Disconnected Legacy Components**: `LivingHabitatStage.tsx` (which supports 4 themes: `living_room`, `garden`, `aquarium`, `mystic_forest`) and `MiniGameHub.tsx` (which has 2 modal mini-games: Yarn Ball Catch and Bubble Pop) already exist in `src/features/pet-world/components/` but are **never imported or rendered**!

---

## 2. Player-to-Creature Interaction Matrix (Part G1 & G2)

### 2.1 Expanded 15-Action Direct Interaction Model
To avoid cluttering the UI with 15 simultaneous buttons, interactions are organized into **3 intuitive Context Gesture Modes** (Direct Touch/Mouse Gestures, Radial Care & Play Dock, and Expressive Command Bar):

| # | Interaction Action | Trigger Input | Visual & Animation Response | Audio Feedback (`petSoundFx.ts`) | Gameplay & Bond Effect |
|---:|---|---|---|---|---|
| 1 | **Tap / Click Creature** | Single tap/click on creature | Creature turns toward player, blinks, performs personality greeting pose + speech bubble. | Species voice chirp / rumble | `+2 Bond` (30s cooldown) |
| 2 | **Pet / Stroke Head** | Click-hold or rub cursor across `#head` | Eyes switch to happy arcs (`^ ^`), head tilts into hand, floating `💖` + elemental sparkles. | Soft purr / harmonic chime | `+5 Bond`, `+5 Mood`, clears `Sad`/`Angry` state |
| 3 | **Call Creature ("Come Here!")** | Double-click/tap ground or Whistle button | Ears/crest perk up with `!` icon; creature **runs/dashes** (`0.65s`) to target spot and sits attentively. | Two-note whistle + happy bark/chirp | Positions creature for photos or habitat objects |
| 4 | **Lift & Carry (Mobile + Desktop)** | Pointer drag (`onPointerDown`/`Move`/`Up`) | Dangles limbs or hovers wings in mid-air; dropping near a habitat object triggers object interaction! | Whoosh + landing thud/bounce | Allows placing creature into pools, perches, or beds |
| 5 | **Feed Elemental Treat** | Care Dock → Select Favorite Food (`🔥 Ember Pepper`, `❄️ Frost Berry`, `⚡ Volt Nut`, `🌸 Nectar`) | Drops food at target spot; creature runs over, plays real `eating` chomp animation (`#head` bobbing), bursts elemental aura. | Crunch / gulp + happy fanfare | `+15 Bond`, `+20 XP`, temporary `+5% Stat Buff` if matching element! |
| 6 | **Throw Interactive Toy** | Care Dock → Ball / Elemental Orb / Frisbee | Toy bounces with physics across the stage; creature chases, bats/headbutts the toy back toward the side! | Bounce boing + playful yap | `+10 Bond`, `+10 Mood` |
| 7 | **Brush / Polish / Clean** | Care Dock → Grooming Brush tool | Dragging brush over creature removes dust/battle soot, leaving sparkling star motes on fur/scales/stone. | Soft brushing swish + sparkle chime | Restores Cleanliness to 100%, `+8 Bond` |
| 8 | **Interactive Spar / Train** | Care Dock → Training Dummy pops up on stage | Creature performs its actual **Basic Attack & Skill Cast animation** against a pop-up straw/rune dummy, shattering it! | Attack synth + dummy hit crunch | Calls `trainCreature()` (`+35 XP`, `+Stats`) with real visual payoff! |
| 9 | **Praise Creature** | Expressive Bar → Praise (`👏`) | Creature puffs chest proudly, does a celebratory hop/spin, and displays a proud title emote. | Cheer chord | Boosts Crit/Mood morale before battle |
| 10 | **Comfort Creature** | Expressive Bar → Comfort (`🫂`) (Active after battle defeat or low HP) | Warm golden healing ring wraps creature; droopy posture recovers to confident idle. | Gentle lullaby chord | Recovers fatigue after a PvE loss |
| 11 | **Perform Signature Trick** | Expressive Bar → Trick (`✨`) | Unlocked at Bond Lv.3: Wolf does a flaming backflip, Golem juggles 3 boulders, Serpents forms an ice infinity ring. | Species signature melody | Showcases mastery; rewards `5 Bonus Coins` daily |
| 12 | **Follow Cursor Mode** | Toggle "Follow Me" pin icon | Creature continuously tracks and trots/glides after the player's pointer around the habitat. | Rhythmic footsteps / wingbeats | Ambient companionship while browsing stats |
| 13 | **Send to Rest / Sleep** | Toggle Bedtime / Drag to Habitat Bed | Creature walks to its habitat nest/altar, curls up, **closes its SVG eyes**, and breathes slowly with `"Zzz..."`. | Lullaby music-box notes | Passively regenerates Stamina/Mood |
| 14 | **Creature Photo Studio** | Camera icon (`📸`) in stage corner | Hides HUD labels, frames creature with customizable elemental borders/stickers, and exports a clean PNG/share card. | Camera shutter click | Saves snapshot for Social Tamer Profile |
| 15 | **Inspect Anatomy / Lore** | Magnifying glass / Info toggle | Highlights creature's elemental core, evolution lineage tree, and personality traits in an interactive overlay. | UI glass ping | Educates player on combat synergies |

### 2.2 Personality-Driven Response Variations (Part G2)
Every creature species is assigned one of **6 Personality Archetypes**, which changes its animation timing, reaction pose, and dialogue lines when interacted with:

| Personality Archetype | Representative Creatures | Reaction to Petting | Reaction to Food | Reaction to Stranger / First Tap |
|---|---|---|---|---|
| **1. Playful & Affectionate** | `fluffy_ember_fox`, `rabbit_cloud`, `puffball_slime`, `dog_shiba` | Jumps up immediately, spins 360°, showers multiple hearts (`💖✨`). | Dances on hind legs before gobbling food excitedly. | Runs right up to the screen and waves/bounces. |
| **2. Fierce & Proud** | `ember_wolf`, `crimson_archdragon`, `steel_lion`, `storm_hawk` | Pretends to be tough at first (`😤`), then leans into the hand with a deep rumbling purr. |Slices or torches the food in mid-air before eating cleanly. | Stands tall, flares wings/mane, and locks eyes with the player. |
| **3. Shy & Gentle** | `dream_deer`, `bloom_guardian`, `shadow_moth`, `pearl_turtle_guardian` | Blushes pink, takes a tiny step back if below 30 Bond, or bows gracefully at high Bond. | Nibbles delicately in small bites while emitting soft sparkles. | Peeks from behind its wings/shell before warming up. |
| **4. Stoic & Guardian** | `moss_golem`, `frost_bear`, `crystal_rhino`, `ice_guardian` | Remains rock-steady while its rune eyes glow warm gold/emerald and a tiny flower/crystal sprouts. | Absorbs elemental food directly into its core or crunches boulders. | Gives a solemn nod or chest-salute. |
| **5. Sleepy & Zen** | `capybara_cozy`, `tiny_moon_bear`, `frog_tree` | Lets out a big cozy yawn (`🥱`), leans against the cursor, and half-closes eyes in bliss. | Eats while half-asleep without losing balance of its head prop. | Blinks slowly over 1.5 seconds and smiles calmly. |
| **6. Mischievous & Mysterious** | `void_mimic`, `thunder_wisp`, `nine_tail_kitsune`, `cat_tuxedo` | Giggles, briefly teleports or turns upside down, and bats playfully at the cursor. | Pounces on the food like prey or juggles it before eating. | Tilts head 45 degrees with a glowing `?` rune. |

---

## 3. Creature-to-Creature & Special Interactions (Part G3 & G4)

### 3.1 Multi-Creature Habitat Companionship (Part G3)
When a player owns **2 or more creatures**, the Habitat Stage renders the **Active Partner** plus up to **2 Companion Creatures** from the player's collection roaming the background/midground. Every `12–18 seconds`, if two creatures are idle and within `25%` horizontal distance of each other, they trigger a non-disruptive **Social Vignette**:

1. **Friendly Greeting**: Both creatures face each other, bow/sniff noses, and exchange a `🎵` / `🤝` emote bubble.
2. **Playful Chase / Tag**: A fast or playful creature (`storm_hawk`, `fluffy_ember_fox`) taps a companion (`!`), and both bound across the stage for `2.5s`.
3. **Mock Sparring Practice**: Two combat-oriented creatures (`ember_wolf` + `moss_golem`) hop into a ready stance, exchange one harmless spark clash (`⚔️`), and nod in mutual respect.
4. **Elemental Synergy Harmony**:
   - `Fire` + `Wind`: Creates a warm swirling ember updraft.
   - `Water` + `Nature`: Sprouts a temporary glowing lotus patch on the ground for `10s`.
   - `Light` + `Dark`: Forms a rotating Yin-Yang / Eclipse halo between them.
5. **Cozy Nap Pile**: When bedtime is active, smaller cute creatures (`rabbit_cloud`, `tiny_moon_bear`) curl up next to larger Tank creatures (`moss_golem`, `frost_bear`, `capybara_cozy`) to sleep together!

### 3.2 Special Milestone Interactions (Part G4)
- **Evolution Readiness Aura**: When a creature reaches the required level to evolve (e.g., `Lv.5` or `Lv.15`), golden ascension runes periodically orbit its body in the playground, and clicking it triggers a special excited prompt (`"⚡ Năng lượng trong mình đang trào dâng! Hãy giúp mình Tiến Hóa!"`).
- **Post-Victory Celebration**: Returning to the Habitat tab immediately after winning a PvE or Boss battle triggers an automatic `3s` victory dance with falling confetti.
- **Legendary Presence**: Placing a `Legendary` or `Mythical` creature (`solar_phoenix`, `storm_kirin`, `tidal_leviathan`) in the habitat causes nearby companion creatures to pause and admire its entrance (`✨`).

---

## 4. Living Habitat & World Biomes Design (Part J)

Currently, `InteractivePlaygroundStage.tsx` only has a single hardcoded sky-and-grass CSS gradient, while `LivingHabitatStage.tsx` (unmounted) has 4 basic gradients. We propose unifying both into **8 Interactive Elemental Sanctuaries**, selectable from a Habitat Switcher bar and unlockable through exploration/progression:

| # | Habitat ID & Name | Visual Appearance & Lighting | Ambient Weather & Motion | Interactive Stage Objects (2 per Biome) | Creature-Specific Affinity Behaviors | Hidden Discovery / Resource |
|---:|---|---|---|---|---|---|
| 1 | `forest_base`<br>**Sylvan Glade Base** *(Starter Unlocked)* | Sun-dappled emerald canopy, layered fern silhouettes, warm golden sunbeams, mossy stone shrine. | Drifting dandelion seeds & fireflies at night; gentle wind sway. | **1. Ancient Hollow Log** (tap to rustle)<br>**2. Berry Bush** (shakes loose free berries every 10m) | `Nature` & `Cute` creatures nap on the mossy shrine and make flowers bloom under their feet. | Rare `Sporella` (`mushroom_sprite`) peeks out from behind the hollow log on rainy ticks. |
| 2 | `volcanic_den`<br>**Obsidian Caldera Den** | Basalt pillars, glowing magma rivers in the background, warm crimson-amber rim lighting. | Rising ember sparks and subtle heat-shimmer waves. | **1. Magma Geyser Vent** (tap to erupt steam)<br>**2. Anvil Stone** (sparks when hit) | `Fire` creatures bathe happily in lava vents (+10% Mood); `Ice` creatures sweat (`💧`) unless cooled. | Clicking cooled magma geodes yields **Fire Evolution Shards**. |
| 3 | `ice_cave`<br>**Aurora Glacier Cavern** | Translucent cyan ice stalactites, mirror-like frozen lake floor, shimmering green-violet aurora sky. | Soft falling snow crystals and breath-mist puffs. | **1. Frozen Bell Icicles** (play musical notes when tapped)<br>**2. Ice Slide** | `Ice` creatures (`frost_serpent`, `frost_bear`) skate smoothly across the frozen floor leaving frost trails. | Cracking a glowing frost crystal reveals trapped ancient coins. |
| 4 | `sky_island`<br>**Celestial Cloud Sanctuary** | Floating marble ruins suspended in a golden-blue stratosphere, drifting cumulonimbus platforms, rainbow bridge. | Shooting stars at night, drifting cloud puffs, wind currents. | **1. Wind Chime Pavilion** (boosts SPD morale)<br>**2. Bouncy Cloud Trampoline** | `Wind`, `Lightning`, and winged creatures (`storm_hawk`, `rabbit_cloud`) perch on high floating pillars. | Passing comet event drops **Starlight Feathers**. |
| 5 | `crystal_cave`<br>**Prismatic Geode Grotto** | Deep indigo cavern illuminated by giant glowing amethyst, rose-quartz, and sapphire crystal clusters. | Refracted rainbow light beams sweeping slowly across the floor. | **1. Harmonic Tuning Crystal** (resonates in chord)<br>**2. Levitating Prism Orb** | `Earth`, `Light`, and `Crystal` creatures refract rainbow auras when walking near geodes. | Matching a 3-note crystal chime sequence spawns a bonus treasure chest. |
| 6 | `abyssal_reef`<br>**Bioluminescent Reef Sanctuary** | Deep ocean dome with giant glowing coral arches, kelp forests, and caustic sunlight ripples from above. | Rising bubble streams and schools of tiny background fish silhouettes. | **1. Giant Clam Shell** (opens to reveal a glowing pearl)<br>**2. Whirlpool Current** | `Water` & `Aquatic` creatures (`axolotl_pink`, `storm_ray`) swim freely across the entire vertical height of the stage (`y: 20..80%`). | Sunken amphora occasionally glows with a **Deep Sea Pearl**. |
| 7 | `ancient_ruins`<br>**Sun-Clock Temple Ruins** | Sandstone obelisks carved with glowing golden hieroglyphs, floating astrolabe rings, desert oasis pool. | Golden sand motes and rotating celestial rings. | **1. Sundial Altar** (toggles Day/Night solar energy)<br>**2. Relic Chest** | `Mechanical`, `Light`, and `Mythic` creatures align with the astrolabe and rotate their gears/halos faster. | Aligning the sundial at noon/midnight awakens ancient rune lore. |
| 8 | `shadow_realm`<br>**Twilight Astral Rift** | Violet-obsidian floating islands under an eclipsed twin moon, glowing cyan spirit lanterns, starry void floor. | Floating purple gravity shards and spectral wisps. | **1. Soul Lantern Post** (lights up hidden ghosts)<br>**2. Void Portal Mirror** | `Dark` & `Mysterious` creatures (`shadow_abyss_tiger`, `void_mimic`) briefly phase into shadow and teleport between lanterns. | Lighting all 3 spirit lanterns reveals rare nocturnal visitors. |

---

## 5. Additional Gameplay Loops: Daily, Mini-Games, Collection & Social (Part K)

### 5.1 Non-Punitive Daily Engagement Loop
**Design Rule**: Never punish players for being offline (creatures must **never** die, lose levels, or reset bond if a player takes a break). Instead, reward returning players with positive discovery:
1. **Morning / Returning Greeting Gift**: When the player opens `/pet-world` for the first time in a session, the active creature runs up to the front of the stage holding a **Found Souvenir** (`+35 Coins`, `+20 XP`, or a Habitat Treat) with a warm welcome bubble.
2. **Daily Elemental Bounty (3 Quick Tasks)**:
   - *Care Task*: Feed or pet your companion twice (`Reward: 25 Coins`).
   - *Training/Mini-Game Task*: Complete 1 Training drill or Mini-Game (`Reward: 40 XP`).
   - *Arena/Social Task*: Cheer 1 Tamer or fight 1 PvE match (`Reward: 1 Rare Egg Shard`).

### 5.2 Integrating & Expanding Mini-Games (Upgrading `MiniGameHub.tsx`)
Currently, `MiniGameHub.tsx` is already built in `src/features/pet-world/components/MiniGameHub.tsx` but is unmounted, and its target button (`🧶` / `🫧`) sits still in the center of the modal! We should mount `MiniGameHub` into the dashboard and upgrade it into **3 Creature-Powered Training Trials**:
1. **Meteor / Elemental Target Reflex** *(Upgrades Yarn Ball Catch)*: Targets spawn at random `(x, y)` coordinates inside the arena for `15s`; the player's active creature visibly dashes/shoots elemental bolts at each tapped target!
2. **Elemental Rune Memory Puzzle**: A 4-crystal Simon-Says / element-matching sequence using the `Crystal Cave` chimes; rewards **Skill Power-Up Scrolls** and **XP**.
3. **Sky & Reef Obstacle Dash**: A 20-second side-scrolling dodge mini-game where the creature jumps/glides over elemental hazards to collect coins and evolution shards.

### 5.3 Collection & Discovery Activities (Upgrading `SpeciesRosterGrid.tsx` + `fetchFullCatalog`)
Wire `fetchFullCatalog()` (`GET /battle-pets/catalog`) into a dedicated **"Bộ Sưu Tập & Đội Hình" (Codex & Team)** tab:
- **Creature Codex Grid**: Displays all species with **Owned (Full Color + Stats)** vs. **Undiscovered Silhouette (`???` + Habitat Hint)** states.
- **3-Creature Active Battle Team**: Allows assigning up to **3 owned creatures** (`Frontline Tank`, `Midline Attacker/Controller`, `Backline Support`) instead of hardcoding `creatures[0]`.
- **Element & Family Mastery Badges**: Completing sets (e.g., *"All 5 Starters"*, *"Forest Guardians"*, *"Cute Squad"*) unlocks permanent habitat decorations and title badges.

### 5.4 Safe, Friendly Social Activities (`SocialTamerHub.tsx`)
To resolve the audit's security/griefing concerns around "Raids" while making social play richer:
- **Visit Tamer Sanctuary**: Clicking a Tamer card opens a read-only preview of their **Habitat Theme + Active Creature**, allowing the player's creature to wave and take a duo photo!
- **Cheer (`+10 Coins` to both players)**: Positive sum social interaction with a celebratory firework burst.
- **Playful Prank (Cosmetic Only)**: Places a harmless temporary visual prop (e.g., a cute tangerine on their creature's head or rainbow sparkles) without stealing anything.
- **Friendly Shadow Duel (Replaces Destructive Coin Raids)**: Instead of stealing another player's hard-earned coins, "Raid / Spar" challenges an **AI-controlled snapshot** of the other tamer's defense creature—earning arena bounty coins from the system bank while leaving the defender's balance 100% protected!
