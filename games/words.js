'use strict';

(() => {
  const { games, pick, shuffle, grid, button, element, surface, controls } = Playroom;
  const answers = `ACORN ADAPT ADOBE AFTER ALBUM ALERT ALIEN ALLOW AMBER ANGEL APPLE APRON ARENA ATLAS AUDIO AVOID BADGE BAKER BASIC BEACH BEANS BEARD BENCH BERRY BEVEL BIRCH BISON BLACK BLADE BLEND BLOOM BLUES BOARD BONUS BRAVE BREAD BRICK BRING BRISK BROOM BRUSH CABLE CAMEL CANDY CANOE CARGO CEDAR CHAIR CHALK CHARM CHASE CHEEK CHESS CHEST CHIME CHIVE CLOCK CLOUD CLOVER COAST COCOA COMET CORAL COUCH CRANE CRATE CREAM CREEK CRISP CROWD CROWN CURVE DAILY DAISY DANCE DEPTH DINER DITCH DIVER DONUT DRAFT DREAM DRIFT DRIVE DUSKY EAGLE EARLY EARTH ELBOW ELDER EMBER EMPTY ENTRY EQUAL EVENT FAINT FAIRY FANCY FEAST FENCE FERRY FIELD FIERY FIZZY FLAME FLASH FLEET FLINT FLOOD FLOUR FLOWN FLUTE FOAMY FOCUS FOLLY FORCE FOXES FRESH FRONT FROST FRUIT FUNNY GAUGE GECKO GHOST GIANT GIVEN GLADE GLAZE GLEAM GLOBE GLOVE GNOME GOOSE GRAIN GRAPE GRAPH GRASS GRAVY GREAT GREEN GRILL GROVE HABIT HAPPY HAVEN HAZEL HEART HERON HONEY HORSE Hotel HOUSE HUMAN ICING IDEAL INDEX INNER IVORY JELLY JEWEL JOINT JOKER JOLLY JUDGE JUICE JUMBO KAYAK KEBAB KNACK KNEEL KNIFE KNOBS KOALA LABEL LATER LATTE LAYER LEAFY LEMON LEVEL LIGHT LILAC LINEN LIVER LODGE LOFTY LOGIC LOOSE LUNAR LUNCH LYRIC MAGIC MANGO MAPLE MARCH MARSH MATCH MEDAL MELON METAL METER MIMIC MINOR MIXER MODEL MONEY MOOSE MOTEL MOUND MOUSE MOVIE MUSIC NAVAL NERVE NEWER NIGHT NINJA NOBLE NOISE NORTH NOVEL NURSE NUTTY OASIS OCEAN OLIVE ONION OPERA ORBIT ORGAN OTTER OUNCE OVALS OWLET PAINT PANEL PANIC PANSY PAPER PARTY PASTA PATCH PATIO PEACH PEARL PEDAL PENNY PIANO PILOT PINCH PINKY PIPER PIZZA PLAID PLAIN PLANE PLANT PLATE PLAZA POINT POLAR POPPY PORCH POUCH POWER PRESS PRIDE PRIME PRINT PRISM PRIZE PRONE PROSE PULSE PUPPY QUACK QUAIL QUART QUEEN QUERY QUEST QUICK QUIET QUILT QUIRK QUOTA QUOTE RACER RADAR RADIO RAINY RALLY RAMEN RANCH RAPID RAVEN REACH REALM REBUS RELAY RENEW RHYME RIDGE RINSE RIVER ROAST ROBIN ROBOT ROCKY ROGUE ROUGH ROUND ROUTE ROYAL RUGBY RULER SALAD SALON SALSA SALTY SANDY SASSY SATIN SAUCE SCALE SCARF SCENE SCENT SCOOP SCORE SCOUT SCREW SENSE SHACK SHADE SHAKE SHAPE SHARE SHARK SHARP SHEEP SHEER SHEET SHELF SHELL SHIFT SHINE SHIRT SHORE SHOUT SHUSH SIGHT SILKY SILLY SKATE SKIER SKILL SKIRT SKUNK SLATE SLICE SLIDE SLOPE SMALL SMART SMILE SMOKE SNACK SNAIL SNAKE SNOWY SOLAR SOLID SOLVE SONIC SOUTH SPACE SPADE SPARK SPEED SPICE SPIKE SPILL SPINE SPITE SPLIT SPOKE SPOON SPORT SPRAY SPROUT SQUAD STACK STAGE STAIN STAIR STAKE STAMP STAND STARE START STATE STEAD STEAL STEAM STEEL STEEP STEER STICK STING STOCK STOKE STONE STORM STORY STOVE STRAP STRAW STRIP STRUT STUDY STYLE SUGAR SUITE SUNNY SUSHI SWAMP SWARM SWEAR SWEET SWEPT SWIFT SWING SWIRL SWORD SYRUP TABLE TAFFY TANGO TAPER TAPIR TASTE TEACH TEARY TEETH TEMPO THANK THEME THICK THRUM THUMB TIARA TIDAL TIGER TIMER TINGE TIPSY TOAST TODAY TOKEN TONAL TONIC TOOLS TORCH TORSO TOTAL TOWEL TOWER TOXIC TRACE TRACK TRADE TRAIL TRAIN TREAD TREND TRIAD TRIBE TRICK TRIPE TRIPE TROLL TROUT TRUCE TRUCK TRULY TRUMP TRUNK TULIP TUTOR TWANG TWEAK TWEED TWEET TWICE TWIRL TWIST ULTRA UNCLE UNDER UNIFY UNION UNITY UNZIP UPPER UPSET URBAN URGED USHER USUAL UTTER VAGUE VALET VALOR VALUE VALVE VAPOR VAULT VEGAN VENOM VERGE VERSE VERVE VICAR VIDEO VIOLA VIPER VIRAL VIRUS VISIT VISTA VITAL VIVID VOCAL VODKA VOICE VOUCH VOWEL WAFER WAGON WAIST WALTZ WATER WAVER WEARY WEAVE WEDGE WEIGH WHEAT WHEEL WHERE WHIFF WHISK WHITE WHOLE WIDEN WIDOW WIDTH WILDS WINDY WISER WISPY WITCH WITTY WOKEN WOMAN WOMEN WOODS WOODY WORLD WORRY WORTH WOVEN WRATH WRECK WRIST WRITE WRONG YACHT YEARN YEAST YIELD YOUNG YOUTH ZEBRA ZESTY ZONAL`.toUpperCase().split(' ').filter(word => word.length === 5);
  let dictionary;
  function isWord(word) {
    dictionary ||= new Set((window.PLAYROOM_WORDS || '').split(' ').concat(answers));
    return dictionary.has(word);
  }

  const runeAnswers = 'ACORN AMBER APPLE BEAST BERRY BIRCH BISON BLADE BLOOM BOGGY BRICK BRUSH CANDY CANOE CEDAR CHALK CHARM CHESS CHEST CHIME CLOCK CLOUD COMET CORAL CRANE CREAM CREEK CROWN DAISY DANCE DIVER DRAFT DREAM DRIFT DUSKY EAGLE EARTH ELDER EMBER FAIRY FEAST FIELD FIERY FLAME FLINT FLOUR FLUTE FROST FRUIT GECKO GHOST GIANT GLADE GLAZE GLEAM GLOBE GLYPH GNOME GOOSE GRAPE GRASS GRAVY GREEN GROVE HAZEL HEART HONEY HORSE IVORY JELLY JEWEL JOKER KAYAK KNACK KNIFE KOALA LATTE LEMON LIGHT LILAC LODGE LOFTY LUNAR MAGIC MANGO MAPLE MARSH MATCH MELON METAL MOOSE MOUND MOUSE NERVE NIGHT NOBLE OASIS OCEAN OLIVE ONION ORBIT OTTER OWLET PAINT PANSY PATCH PEACH PEARL PIANO PIZZA PLANT PLATE POLAR POPPY PORCH POUCH PRISM PULSE PUPPY QUACK QUAIL QUEEN QUEST QUICK QUIET QUILT QUIRK RADAR RAINY RAVEN REALM RIDGE RIVER ROAST ROBIN ROBOT ROCKY ROGUE ROYAL SALSA SALTY SANDY SATIN SAUCE SCARF SCENT SCOOP SCOUT SHADE SHAKE SHARK SHEEP SHELL SHINE SHORE SKATE SKIRT SKUNK SLATE SLIDE SMALL SMILE SMOKE SNACK SNAIL SNOWY SOLAR SOLVE SPACE SPADE SPARK SPICE SPIKE SPOON SQUID STACK STAGE STAIR STAMP STARE STEAM STEEL STING STONE STORM STORY STOVE STRAW SUGAR SUNNY SUSHI SWAMP SWARM SWEET SWIFT SWING SWIRL SWORD SYRUP TABLE TANGO TAPIR TASTE TEMPO THICK THUMB TIARA TIGER TINGE TOAST TOKEN TORCH TORSO TOWER TRACE TRACK TRAIL TRAIN TRICK TROLL TROUT TRUNK TULIP TWANG TWEAK TWEED TWIRL URBAN USHER VALOR VAPOR VAULT VEGAN VENOM VERSE VIOLA VIPER VISTA VIVID VOCAL VOWEL WAFER WAGON WALTZ WATER WEAVE WEDGE WHEAT WHEEL WHIFF WHISK WIDOW WISPY WITCH WITTY WOODS WORLD WOVEN WRECK WRIST YACHT YEAST ZEBRA ZESTY'.split(' ');
  const clues = [
    { name: 'absent', sign: '×', label: 'unused' },
    { name: 'elsewhere', sign: '↻', label: 'wrong spot' },
    { name: 'exact', sign: '✓', label: 'right spot' },
  ];

  games.letterbox = context => {
    const secret = pick(runeAnswers, context.random);
    const attempts = 6;
    const wordLength = secret.length;
    const keys = new Map();
    const known = new Map();
    const used = new Set();
    let row = 0;
    let draft = '';
    let ended = false;
    const play = element('div', 'rune-book');
    const board = element('div', 'rune-grid');
    board.setAttribute('aria-label', 'Rune guesses');
    const cells = grid(wordLength, attempts, (index, y, x) => {
      const tile = element('div', 'rune-tile');
      tile.setAttribute('aria-label', `Guess ${y + 1}, position ${x + 1}, blank`);
      board.append(tile);
      return tile;
    });
    const legend = element('div', 'rune-legend');
    [...clues].reverse().forEach(({ name, sign, label }) => {
      const entry = element('span', `rune-clue ${name}`);
      entry.append(element('b', '', sign), document.createTextNode(label));
      legend.append(entry);
    });
    play.append(board, legend);
    const keyboard = element('div', 'rune-keyboard');
    keyboard.setAttribute('aria-label', 'Rune keyboard');
    for (const line of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']) {
      const keyRow = element('div', 'rune-key-row');
      if (line.startsWith('Z')) keyRow.append(button('↵ Cast', guess, { className: 'rune-key rune-cast', label: 'Cast guess' }));
      for (const letter of line) {
        const key = button(letter, () => type(letter), { className: 'rune-key' });
        keys.set(letter, key);
        keyRow.append(key);
      }
      if (line.startsWith('Z')) keyRow.append(button('⌫', erase, { className: 'rune-key rune-delete', label: 'Erase a letter' }));
      keyboard.append(keyRow);
    }
    context.body.append(play, keyboard);
    context.status('Guess Gimpy’s five-letter rune word.');
    context.key(event => {
      if (event.altKey || event.ctrlKey || event.metaKey || ended || !context.body.contains(event.target) && event.target.closest?.('a, .game-actions, nav')) return;
      if (/^[a-z]$/i.test(event.key)) type(event.key.toUpperCase());
      else if (event.key === 'Backspace' || event.key === 'Delete') erase();
      else if (event.key === 'Enter' && !event.target.closest?.('button, a')) guess();
      else return;
      event.preventDefault();
    });

    function showDraft() {
      for (let col = 0; col < wordLength; col++) {
        const tile = cells[row * wordLength + col];
        tile.textContent = draft[col] || '';
        tile.dataset.filled = Boolean(draft[col]);
        tile.setAttribute('aria-label', `Guess ${row + 1}, position ${col + 1}, ${draft[col] || 'blank'}`);
      }
    }

    function type(letter) {
      if (ended || draft.length >= wordLength) return;
      draft += letter;
      showDraft();
    }

    function erase() {
      if (ended) return;
      draft = draft.slice(0, -1);
      showDraft();
    }

    function guess() {
      if (ended) return;
      if (draft.length < wordLength) { context.status('Fill all five rune slots.'); return; }
      if (!isWord(draft) && !runeAnswers.includes(draft)) { context.status(`${draft} isn’t in Gimpy’s spellbook.`); return; }
      if (used.has(draft)) { context.status('You already cast that word.'); return; }
      used.add(draft);
      const marks = Array(wordLength).fill(0);
      const remaining = {};
      for (let col = 0; col < wordLength; col++) {
        const answer = secret[col];
        if (answer === draft[col]) marks[col] = 2;
        else remaining[answer] = (remaining[answer] || 0) + 1;
      }
      marks.forEach((mark, col) => {
        if (mark === 2 || !remaining[draft[col]]) return;
        marks[col] = 1;
        remaining[draft[col]]--;
      });
      marks.forEach((mark, col) => {
        const letter = draft[col];
        const tile = cells[row * wordLength + col];
        const { name, sign, label } = clues[mark];
        tile.classList.add(name);
        tile.append(element('small', 'rune-sign', sign));
        tile.setAttribute('aria-label', `Guess ${row + 1}, position ${col + 1}, ${letter}, ${label}`);
        if (mark <= (known.get(letter) ?? -1)) return;
        known.set(letter, mark);
        const key = keys.get(letter);
        key.classList.remove(...clues.map(clue => clue.name));
        key.classList.add(name);
        key.setAttribute('aria-label', `${letter}, ${label}`);
      });
      const won = draft === secret;
      row++;
      draft = '';
      ended = won || row === attempts;
      if (ended) keyboard.querySelectorAll('button').forEach(key => { key.disabled = true; });
      if (ended && context.challenge) context.finishScore(won ? 7 - row : 0);
      const left = attempts - row;
      context.status(won ? `Spellbook unlocked in ${row} ${row === 1 ? 'cast' : 'casts'}!` : ended ? `The sealed word was ${secret}.` : `${left} ${left === 1 ? 'cast' : 'casts'} left.`, won);
    }
  };

  const themes = {
    'Mossgate Ruins': ['CRAGGLE', 'MOSS', 'ROOT', 'PEBBLUNK', 'FERN', 'TRAIL', 'CAIRN', 'MUSHROOM'],
    'Turnshell Reef': ['FINWUMP', 'CORALURK', 'REEFSNOUT', 'TIDEWISP', 'CLAM', 'KELP', 'SHARK', 'SHELLGIMP'],
    'Glowreed Swamp': ['BOGWHISK', 'GILLGRUB', 'MUDPADDLE', 'TOAD', 'FIREFLY', 'REED', 'OTTER', 'LILY'],
    'Coalbelly Tavern': ['CINDERGUT', 'EMBERIMP', 'MAGMUNCH', 'LANTERN', 'DICE', 'BEETLE', 'GOBLET', 'HEARTH'],
    'Lanternbone Crypt': ['GRAVEGOB', 'BONKBONE', 'ROTWUMP', 'BONES', 'RUINS', 'SKULL', 'HAUNT', 'CRYPT'],
    'Highwhistle Isles': ['GALEEK', 'PUFFGOB', 'WHIRLWUMP', 'GUST', 'CHIME', 'CLOUD', 'WING', 'FEATHER'],
  };
  const directions = [-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => [x, y])).filter(([x, y]) => x || y);

  games['word-search'] = context => {
    const [theme, words] = pick(Object.entries(themes), context.random);
    const size = 11;
    const indexAt = (row, column) => row < 0 || row >= size || column < 0 || column >= size ? -1 : row * size + column;
    let letters;
    for (;;) {
      letters = Array(size * size).fill('');
      const placed = [...words].sort((a, b) => b.length - a.length).every(word => {
        const choices = [];
        for (let index = 0; index < letters.length; index++) {
          const row = Math.floor(index / size);
          const col = index % size;
          for (const [dx, dy] of directions) {
            const path = [...word].map((_, step) => indexAt(row + step * dy, col + step * dx));
            if (path.every((cell, step) => cell !== -1 && (!letters[cell] || letters[cell] === word[step]))) choices.push(path);
          }
        }
        if (!choices.length) return false;
        pick(choices, context.random).forEach((index, step) => { letters[index] = word[step]; });
        return true;
      });
      if (placed) break;
    }
    letters = letters.map(letter => letter || pick('ABCDEFGHIJKLMNOPQRSTUVWXYZ', context.random));
    const board = surface(context, size, 'word-search-board');
    const wordList = element('ul', 'word-list');
    const labels = new Map(words.map(word => [word, element('li', '', word)]));
    wordList.append(...labels.values());
    context.body.append(element('p', 'theme-label', theme), wordList);
    const found = new Set();
    let start = null;
    const cells = grid(size, size, (index, row, col) => button(letters[index], () => choose(index), {
      className: 'cell', label: `${letters[index]}, row ${row + 1}, column ${col + 1}`,
    }));
    board.append(...cells);
    context.status(`Select the first and last letter. 0 of ${words.length} found.`);

    function choose(index) {
      if (found.size === words.length) return;
      if (start === null) {
        start = index;
        cells[index].classList.add('selected');
        return;
      }
      const row = Math.floor(start / size);
      const col = start % size;
      const dy = Math.floor(index / size) - row;
      const dx = index % size - col;
      cells[start].classList.remove('selected');
      start = null;
      if (!dx && !dy) return;
      if (dx && dy && Math.abs(dx) !== Math.abs(dy)) { context.status('Choose two ends of a straight line.'); return; }
      const length = Math.max(Math.abs(dx), Math.abs(dy)) + 1;
      const path = Array.from({ length }, (_, i) => indexAt(row + Math.sign(dy) * i, col + Math.sign(dx) * i));
      const lettersOnPath = path.map(cell => letters[cell]);
      const forward = lettersOnPath.join('');
      const backward = lettersOnPath.reverse().join('');
      const word = labels.has(forward) ? forward : backward;
      if (!labels.has(word)) { context.status('That selection doesn’t match a word on the list.'); return; }
      if (found.has(word)) { context.status(`${word} is already marked.`); return; }
      found.add(word);
      path.forEach(cell => cells[cell].classList.add('found'));
      labels.get(word).classList.add('found');
      if (found.size === words.length && context.challenge) context.finishScore(1);
      context.status(found.size === words.length ? `You found all ${words.length} words!` : `${word} found. ${found.size} of ${words.length} complete.`, found.size === words.length);
    }
  };

  const tileValues = { A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10 };

  games['tile-words'] = context => {
    const size = 9;
    const center = 40;
    const committed = Array(81).fill('');
    const bag = shuffle('AAAAAABBCCDDDEEEEEEEEEFFGGHHIIIIIIJKLLLMMNNNNOOOOOOPPQR RRRSSSSTTTTTUUUVVWWXYYZ'.replaceAll(' ', ''), context.random);
    const rack = shuffle('STARENO', context.random);
    const tentative = new Map();
    let selected = -1;
    let score = 0;
    let ended = false;
    const board = surface(context, size, 'tile-board');
    const cells = grid(size, size, (index, row, col) => button('', () => place(index), { className: 'cell', label: `Row ${row + 1}, column ${col + 1}` }));
    board.append(...cells);
    const rackUI = element('div', 'tile-rack');
    context.body.append(rackUI);
    const rackButtons = rack.map((_, index) => button('', () => {
      selected = selected === index ? -1 : index;
      render();
    }, { className: 'rack-tile' }));
    rackUI.append(...rackButtons);
    const play = button('Play word', submit, { className: 'control primary' });
    const undo = button('Recall tiles', () => { tentative.clear(); selected = -1; render(); });
    const exchange = button('Swap rack', () => {
      const fresh = Array.from({ length: rack.length }, () => bag.pop());
      bag.unshift(...shuffle(rack, context.random));
      rack.splice(0, rack.length, ...fresh);
      selected = -1;
      context.status(`Rack swapped. Score: ${score}`);
      render();
    });
    const finish = button('Finish game', endGame);
    controls(context, play, undo, exchange, finish);
    context.status('Build your first word across the mushroom.');
    render();

    function showLetter(node, letter, placeholder = '') {
      node.textContent = letter || placeholder;
      if (letter) node.append(element('small', '', tileValues[letter]));
    }

    function render() {
      cells.forEach((cell, index) => {
        const tile = tentative.get(index);
        const letter = committed[index] || rack[tile];
        showLetter(cell, letter, index === center ? '✿' : '');
        cell.classList.toggle('placed', Boolean(letter));
        cell.classList.toggle('tentative', tile !== undefined);
        cell.classList.toggle('center', index === center);
        cell.setAttribute('aria-label', `${letter || (index === center ? 'Center mushroom' : 'Empty')}, row ${Math.floor(index / size) + 1}, column ${index % size + 1}`);
      });
      const used = new Set(tentative.values());
      rackButtons.forEach((control, index) => {
        const letter = used.has(index) ? '' : rack[index];
        showLetter(control, letter);
        control.setAttribute('aria-label', letter ? `${letter}, ${tileValues[letter]} points` : 'Empty tile slot');
        control.setAttribute('aria-pressed', selected === index);
        control.disabled = ended || !letter;
      });
      play.disabled = undo.disabled = ended || !tentative.size;
      exchange.disabled = ended || Boolean(tentative.size) || !rack.length || bag.length < rack.length;
      finish.disabled = ended;
    }

    function place(index) {
      if (ended || committed[index]) return;
      if (tentative.has(index)) tentative.delete(index);
      else if (selected !== -1) { tentative.set(index, selected); selected = -1; }
      render();
    }

    function submit() {
      const positions = [...tentative.keys()];
      const first = positions[0];
      const sameRow = positions.every(index => Math.floor(index / size) === Math.floor(first / size));
      const sameColumn = positions.every(index => index % size === first % size);
      if (!sameRow && !sameColumn) { context.status('Place the new letters in a single row or column.'); return; }
      const opening = !committed.some(Boolean);
      if (opening && !tentative.has(center)) { context.status('The first word must cover the mushroom.'); return; }
      const draft = committed.map((letter, index) => letter || rack[tentative.get(index)] || '');
      const inLine = (a, b, step) => b >= 0 && b < draft.length && (step === size || Math.floor(a / size) === Math.floor(b / size));
      function span(index, step) {
        let start = index;
        while (inLine(start, start - step, step) && draft[start - step]) start -= step;
        const path = [start];
        while (inLine(start, start + step, step) && draft[start + step]) { start += step; path.push(start); }
        return path;
      }
      const mainLine = span(first, sameRow ? 1 : size);
      if (!positions.every(index => mainLine.includes(index))) { context.status('Fill any gaps between the new tiles.'); return; }
      const lines = new Map();
      positions.forEach(index => [span(index, 1), span(index, size)].forEach(path => {
        if (path.length > 1) lines.set(path.join(','), path);
      }));
      const allLines = [...lines.values()];
      if (!allLines.length || (!opening && !allLines.some(path => path.some(index => committed[index])))) {
        context.status(opening ? 'Start with a word of at least two letters.' : 'Connect your word to a letter already on the board.');
        return;
      }
      const words = allLines.map(path => path.map(index => draft[index]).join(''));
      const invalid = words.find(word => !isWord(word));
      if (invalid) { context.status(`${invalid} isn’t in the dictionary.`); return; }
      const points = allLines.reduce((total, path) => total + path.reduce((sum, index) => sum + tileValues[draft[index]], 0), 0);
      score += points;
      context.score(score);
      tentative.forEach((rackIndex, index) => { committed[index] = rack[rackIndex]; rack[rackIndex] = bag.pop() || ''; });
      tentative.clear();
      selected = -1;
      context.status(`${words.join(', ')} earned ${points} points. Score: ${score} · Tiles left: ${bag.length}`);
      if (!rack.some(Boolean)) endGame();
      render();
    }

    function endGame() {
      ended = true;
      tentative.clear();
      context.status(`Finished with ${score} points.`, score > 0);
      if (context.challenge) context.finishScore(score);
      render();
    }
  };
})();
