'use strict';

window.GimpyTheme = (() => {
  const portraits = ['gimpy', 'emberimp', 'droplurk', 'goozle', 'turtle', 'fox', 'frog', 'bonkbone', 'craggle', 'mossgrum', 'gravegob', 'gloomfin', 'velkrin', 'galeek', 'gillgrub', 'myrthin'];
  const catalog = [
    ['slimeworks', 'Goozle’s Slimeworks', 'Logic', 'Pipe puzzle', 'Reedtail Marsh', '#d3eb82', 'goozle', 'Rotate the pipes and fill the slime tank across 20 chambers.'],
    ['sudoku', 'Craggle’s Nine Stones', 'Logic', 'Sudoku', 'Mossgate Ruins', '#d8ab67', 'craggle', 'Craggle knocked the numbers out of their sockets. Put them back.'],
    ['letterbox', 'Gimpy’s Rune Riddle', 'Word', 'Five-letter guessing', 'The Rune Attic', '#c8a1ff', 'gimpy', 'The goblin locked his spellbook with a five-letter word.'],
    ['word-search', 'Gillgrub’s Reed Hunt', 'Word', 'Word search', 'Reedtail Marsh', '#91d8d0', 'gillgrub', 'Fish the hidden words out of the reeds.'],
    ['tile-words', 'Myrthin’s Word Forge', 'Word', 'Crossword tiles', 'Sporelight Workshop', '#f2ba80', 'myrthin', 'The mushroom smith pays in points for every word you make.'],
    ['solitaire', 'Gravegob’s Last Hand', 'Cards', 'Klondike solitaire', 'Lanternbone Crypt', '#91e0c2', 'gravegob', 'Four Gimpy courts share one deck in the lantern keeper’s last deal.'],
    ['blackjack', 'Cindergut’s Twenty-One', 'Cards', 'Blackjack', 'Coalbelly Tavern', '#ffad68', 'emberimp', 'Get closer to 21 than the dealer before your hand burns.'],
    ['memory', 'Critter Doubles', 'Cards', 'Matching pairs', 'Foxglove Hollow', '#e7a0db', 'fox', 'Find the fox, the frog, and the rest of Gimpy’s woodland crew.'],
    ['merge', 'Terran Crystal Crush', 'Logic', 'Number merging', 'Amethyst Deep', '#c29dff', 'craggle', 'Fuse smaller crystals into a single 1,024-point stone.'],
    ['nonogram', 'Velkrin’s Hidden Mosaic', 'Logic', 'Nonogram', 'The Void Gallery', '#afa9ff', 'velkrin', 'Carve a picture out of the void with number clues.'],
    ['lights', 'Luregob’s Grotto', 'Logic', 'Lights out', 'Lanterncap Grotto', '#eb9bff', 'gloomfin', 'Luregob can’t sleep with all these lanterns glowing.'],
    ['four', 'Ember vs. Splash', 'Board', 'Four in a row', 'The Steam Pit', '#ffac83', 'droplurk', 'Drop Emberimp or Droplurk tokens and make a line of four.'],
    ['tic', 'Bonkbone’s Bone Lines', 'Board', 'Tic-Tac-Toe', 'The Bone Yard', '#e8c18c', 'bonkbone', 'Bonkbone swears there’s a trick to getting three in a row.'],
    ['checkers', 'Moss & Pebble', 'Board', 'Checkers', 'Boulderbridge', '#bad38a', 'mossgrum', 'Mossgrum’s crew has a score to settle with the stone monsters.'],
    ['reversi', 'Tidewisp’s Shell Flip', 'Board', 'Reversi', 'Turnshell Reef', '#83e0ed', 'droplurk', 'Flip the reef’s clam shells and claim the tide pool.'],
    ['bricks', 'Magmunch’s Lava Smash', 'Arcade', 'Brick breaker', 'Magmunch’s Caldera', '#ffa075', 'emberimp', 'Break enchanted bricks across 24 chambers in Magmunch’s hoard.'],
    ['sequence', 'Galeek’s Wind Chimes', 'Arcade', 'Pattern memory', 'Highwhistle Isles', '#8bdcf9', 'galeek', 'A big-beaked bird has a tune for you to play back.'],
    ['slide', 'Cragroot’s Ruin Slide', 'Logic', 'Sliding puzzle', 'Rootcoil Temple', '#d0dc87', 'craggle', 'Untangle the temple’s shifting stone slabs.'],
    ['wild', 'Goozle’s Wild Deck', 'Cards', 'Color-matching cards', 'Sludgepot Saloon', '#cce77a', 'goozle', 'Sling slime, fire, tide, and stone cards against Goozle.'],
    ['dice', 'Bonkbone’s Bone Roll', 'Dice', 'Five-dice scorecard', 'The Rattle Room', '#f6c36e', 'bonkbone', 'Hold the bones you like, reroll the rest, and fill the scorecard.'],
    ['fireflies', 'Bogwhisk’s Firefly Feast', 'Arcade', 'Tap challenge', 'Glowreed Swamp', '#b9e681', 'gillgrub', 'Catch fireflies off the lily pads before Bogwhisk’s dinner gets cold.'],
  ].map(([id, name, category, type, world, accent, portrait, description]) => ({ id, name, category, type, world, accent, portrait, description, cover: `assets/covers/${id}.webp` }));

  const portrait = id => `assets/portraits/${id}.webp`;
  return { catalog, portraits, portrait, cardBack: 'assets/gimpy-card-back.webp' };
})();
