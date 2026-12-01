# SIM-JUDGE REPORT — best-survival-game-20261130-2200

- Model proxy: deepseek/deepseek-v4.1-flash:free (deepseek; BUKAN juri asli z-ai/glm-5.3-flash — sinyal RELATIF, bukan prediksi rank)
- NEW: /home/hatch/workspace/makefun/survival-game
- OLD: /home/hatch/workspace/makefun/survival-game-kit/best-survival-game-20261130-2200-kit/starter
- Panggilan deepseek: 2 (max 8/run) | token total: 5673
- Panel win rate NEW: 1.00 (1.0/1 duel)

## Verdict: WORTH SUBMIT

new beats old and wins a majority of the panel; submit, then keep the reasons below for the next round

## Duel

### NEW vs OLD

- call order NEW-first: winner NEW margin +5, deciding criterion #1; reason: Entry A overwhelmingly wins criterion 1 because it is a complete visible survival game, while Entry B is a simple arcade dodger with no survival systems.
  - k1: A — A is visibly a playable survival game with day/night, health/hunger/warmth, inventory, crafting, objectives, and threats; B is only a simple block-dodging arcade game.
  - k2: A — A shows gathering, crafting, survival objectives, and night danger; B has only dodge-and-collect repetition.
  - k3: A — A presents readable HUD, crafting, status, and threat feedback; B is functional but very bare.
  - k4: A — A has a distinct rainy night mood, lighting, creatures, and cohesive HUD; B is generic minimalist shapes.
  - k5: A — A's outline shows more clearly separated systems for world, player, crafting, day/night, rendering, and shots.
- call order OLD-first: winner NEW margin +5, deciding criterion #1; reason: B is clearly a complete playable survival game with visible systems and atmosphere, while A is only a simple arcade dodger.
  - k1: B — B visibly shows a survival game with day/night, health/hunger/warmth, inventory, gathering, crafting, and threats; A is a simple block-dodging arcade game.
  - k2: B — B shows gathering leading to crafting and night danger, while A only has dodging and coin collection.
  - k3: B — B presents readable HUD, pickups, and threat cues; A is functional but minimal.
  - k4: B — B has a distinct rainy forest mood, lighting, creatures, and matching HUD art; A is generic.
  - k5: B — B's outline is more cleanly split into survival-specific modules with clear responsibilities.
- **hasil duel: NEW (avg margin +5.0)**

## Framing yang direplikasi (RULES.txt kit, dossier-view/v1)

- Contact sheet: cover di atas muat 768x480, sisanya sebaris di bawah di sel kecil (140px), tidak pernah diperbesar; satu JPEG per entry.
- Outline: outline.txt bila ada, else teks dossier.json dipotong ~3.500 karakter, else daftar file + deklarasi pertama.
- Duel: tanpa seri, margin 1-5, 2 panggilan (dua urutan), skor = rata-rata; kriteria pertama yang berbeda memutuskan kecuali kriteria berikut berbeda jauh lebih besar.

## Batasan jujur

- Model proxy (deepseek) seleranya BERBEDA dari juri asli (GLM-5.3-flash). Sim mengukur 'apakah revisi mengalahkan versi lama / referensi DI MATA MODEL INI', bukan rank asli.
- 4 anchor house tidak diketahui (screenshot/dossier mereka tidak tersedia), jadi tidak ada kalibrasi win rate absolut.
- Dinamika playoff/Swiss (Thankful: 3 game Swiss tidak cukup masuk playoff) tidak bisa disimulasikan dari duel.
- 1-2 duel per pasangan = sampel kecil; ulangi panel bila hasilnya split/imbang sebelum mengambil keputusan submit.