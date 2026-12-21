'use strict';

window.GimpyRules = {
  slimeworks: {
    goal: 'Connect the glowing slime pump on the left to the tank on the right. The tank fills as soon as the route reaches its inlet.',
    steps: [
      ['Start at the pump.', 'Tap a straight pipe or elbow to turn it one quarter-turn clockwise. Start with the tile beside the glowing pump.'],
      ['Follow the glow.', 'Slime lights up the pipes it can reach. The bright dot marks the open end. Turn the next pipe so both openings meet.'],
      ['Cross through the center.', 'A crossover has separate north-to-south and east-to-west lanes. Slime continues straight through whichever lane it enters.'],
    ],
    example: { title: 'A turn in the route', rows: [['Slime', [['━', 'right'], ['┓', 'right']]], ['Next tile', [['', 'unused'], ['┃', 'right']]]],
      caption: 'The elbow turns the route downward into the vertical pipe.' },
    notes: ['Use Puzzles to choose any chamber or view your best move counts. Reset restores the current puzzle’s starting positions. Puzzle progress is saved on this device.'],
  },
  sudoku: {
    goal: 'Fill all the empty squares so every row, every column, and every outlined 3 × 3 box contains the digits 1 through 9 exactly once.',
    steps: [
      ['Look for a line that is nearly full.', 'Choose a row or column with only one or two blanks. The printed numbers are clues and stay in place.'],
      ['Check all three places.', 'Before entering a digit, make sure it is still missing in that square’s row, column, and 3 × 3 box.'],
      ['Select the square, then enter the digit.', 'Tap the number pad or type a digit. Red means the entry is wrong. Tap the selected square or the same number again to remove it.'],
    ],
    example: {
      title: 'One missing digit',
      rows: [['Row', ['1', '2', '3', '4', ['?', 'target'], '6', '7', '8', '9']]],
      caption: 'This row is missing 5. A single missing digit makes a good starting move.',
    },
    notes: ['Use Notes to pencil in candidates. Tap Notes again before entering the final digit. Use Erase to clear the selected square.'],
  },
  letterbox: {
    goal: 'Guess Gimpy’s secret five-letter word in six tries.',
    steps: [
      ['Start with a real five-letter word.', 'Use the on-screen keys or your keyboard. Tap Cast or press Enter when all five slots are filled.'],
      ['Read the marks on that row.', 'Green ✓ means a letter is in the right spot. Gold ↻ means it belongs in a different spot. Gray × means that copy of the letter is unused.'],
      ['Use the clues for your next word.', 'Keep green letters where they are, try gold letters in new spots, and look for other letters to fill the gaps.'],
    ],
    example: {
      title: 'A sample guess',
      rows: [['CRATE', [['C ✓', 'right'], ['R ×', 'unused'], ['A ↻', 'elsewhere'], ['T ×', 'unused'], ['E ×', 'unused']]]],
      caption: 'If the word were CANDY, C would match the spot and A would belong one spot earlier.',
    },
    notes: ['A word can contain the same letter twice. The row marks tell you which copies matched. The keyboard keeps the best clue seen for each letter.'],
  },
  'word-search': {
    goal: 'Find every word on the list under the letter grid.',
    steps: [
      ['Choose one word from the list.', 'Find its first letter on the board and check the letters beside it.'],
      ['Follow the word in a straight line.', 'Words can run across, up, down, or diagonally. Some are spelled from right to left or from bottom to top.'],
      ['Tap the two ends.', 'Tap the first letter and then the last letter. A correct selection stays highlighted and the word is crossed off the list.'],
    ],
    example: {
      title: 'Selecting two ends',
      rows: [['Grid row', ['Q', ['R', 'target'], 'E', 'E', ['D', 'target'], 'V']]],
      caption: 'To mark REED, tap R and then D. The game selects the letters between them.',
    },
    notes: ['You can select the ends in either order. Tap the starting letter again to cancel your selection.'],
  },
  'tile-words': {
    goal: 'Use the tiles on your rack to build connected words and score as many points as you can.',
    steps: [
      ['Make your first word over the mushroom.', 'The rack is the row of letter tiles below the board. Tap a tile, then tap the square where it should go. Make a word of at least two letters, across or down, with one letter on the center mushroom.'],
      ['Tap Play word when it is ready.', 'You get the points printed on the letters in every new word. The game replaces the tiles you used while the bag has letters left.'],
      ['Connect your next word.', 'Put the new tiles in one row or column without gaps. Use or touch a letter already on the board so it becomes part of a new word. Any word formed in the other direction also has to be valid.'],
    ],
    notes: ['Tap an unplayed tile on the board to pick it back up, or use Recall tiles to take back your whole move.', 'Swap rack is available when enough new tiles remain. Use Finish game when you want to keep your final score.'],
  },
  solitaire: {
    goal: 'Move all 52 cards to the four suit spaces at the top. These spaces are called foundations.',
    steps: [
      ['Look for an Ace.', 'Tap a face-up Ace, then tap the top space with the same symbol. Build that suit upward from Ace through 10, Jack, Queen, and King.'],
      ['Use the seven columns to free cards.', 'In the lower columns, move a card onto the next higher rank of the other color. Tap a card, then tap the destination. If it has a valid sequence below it, that stack moves together and can uncover a face-down card.'],
      ['Draw from the top-left pile when stuck.', 'Tap the face-down pile to reveal a card beside it. You can use only the top drawn card. Tap the recycle arrow when the draw pile runs out.'],
    ],
    example: {
      title: 'A move in the lower columns',
      rows: [['Stack', [['Q', 'violet'], ['J', 'jade']]]],
      caption: 'A jade Jack can go below a violet Queen. Elk and Knot Shield are jade. Engraved Skull and Spider are violet.',
    },
    notes: ['Only a King or a stack led by a King can go in an empty lower column. The foundations use exact suits, even when two suits share a color.'],
  },
  blackjack: {
    goal: 'Finish with a higher total than Cindergut, the dealer, without going over 21.',
    steps: [
      ['Choose a wager in solo play.', 'Your first purse holds 100 Gimpy Coins. Pick an available coin amount and tap Deal. Only the displayed wager is at risk.'],
      ['Read your card total.', 'Number cards count as printed. Jacks, Queens, and Kings are worth 10. An Ace counts as 11 when it fits, or 1 if 11 would take you over 21.'],
      ['Choose Hit or Stand.', 'Hit draws another card. Stand ends your turn at your current total. Going past 21 is a bust and loses the hand.'],
      ['See the dealer’s hand.', 'When you stand, Cindergut reveals the hidden card and draws until the total is at least 17. You win if Cindergut busts or your total is higher. Equal totals are a push, meaning a tie.'],
    ],
    example: {
      title: 'How an Ace changes value',
      rows: [['Start', ['A', '6']], ['After Hit', ['A', '6', '8']]],
      caption: 'Ace + 6 is 17. Drawing an 8 makes the Ace count as 1, so the new total is 15.',
    },
    notes: ['A regular win earns the size of your wager. An Ace and a 10-point card on your first two cards earn double your wager if the dealer does not also have blackjack. A push returns your wager.', 'Your purse and unfinished hand stay saved for this browser between visits. At zero coins you can start a free 100-coin run. Save a nickname to post your highest balance and longest ranked run automatically.', 'Multiplayer compares wins over five hands and uses no coins.'],
  },
  memory: {
    goal: 'Match all eight pairs of critters in as few turns as you can.',
    steps: [
      ['Flip two cards.', 'Tap one face-down card to see its critter, then tap a second card. The two flips count as one turn.'],
      ['Remember where each critter was.', 'Identical critters stay face up. A mismatch is shown briefly before both cards turn over again.'],
      ['Use your memory to find the rest.', 'When you uncover a critter you remember, tap the spot where you saw its twin.'],
    ],
  },
  merge: {
    goal: 'Combine crystals until you make a 1,024 tile.',
    steps: [
      ['Move the whole board.', 'Swipe over the grid, tap a direction button, or use an arrow key. All crystals slide as far as they can in that direction.'],
      ['Bring matching numbers together.', 'Two equal crystals merge into a single tile worth their sum. A crystal can merge only once during a move.'],
      ['Leave room for new crystals.', 'Every move that changes the board adds a new 2 or 4 in an empty spot. The game ends if the board fills and no neighboring crystals can merge.'],
    ],
    example: {
      title: 'One left swipe',
      rows: [['Before', ['2', '2', '4', '·']], ['Merged', [['4', 'right'], '4', '·', '·']]],
      caption: 'The two 2s become a 4. That new 4 waits until a later move to merge again. A fresh tile then appears on the board.',
    },
  },
  nonogram: {
    goal: 'Reveal the hidden picture by filling squares to match every clue on the left and above the grid.',
    steps: [
      ['Read the clues in order.', 'The left numbers describe a row from left to right. The top numbers describe a column from top to bottom. Each number gives the length of one solid group.'],
      ['Give each group its own space.', 'Leave at least one blank square between groups. A 0 means the whole row or column is blank. Start with a line whose clue fills the entire line or leaves only the required gaps.'],
      ['Fill and mark as you work across the grid.', 'Tap a square to fill it. Turn on Mark blanks to cross out a square you know is empty. Compare both clues before choosing squares where lines cross.'],
    ],
    example: {
      title: 'Reading a clue',
      rows: [['2  1', [['■', 'right'], ['■', 'right'], ['×', 'unused'], ['■', 'right'], '·']]],
      caption: 'The clue 2, 1 means two filled squares together, a gap, and then one filled square. This is one possible arrangement for that line.',
    },
    notes: ['Tap a filled square again to undo it. The puzzle is complete when all row and column clues agree. Crossing out empty squares is optional.'],
  },
  lights: {
    goal: 'Turn off every lantern on the board.',
    steps: [
      ['Tap a lantern.', 'That lantern and its nearest neighbors above, below, left, and right switch between lit and unlit. Diagonal neighbors stay as they are.'],
      ['Watch the pattern change.', 'At a wall or corner there are fewer neighbors, so the same kind of tap affects fewer lanterns. Tapping the same lantern twice reverses the change.'],
      ['Keep working until the board is dark.', 'Try starting at the top and using the row below to turn off any lights left in the row above.'],
    ],
    example: {
      title: 'What a center tap changes',
      rows: [['', ['·', ['↑', 'target'], '·']], ['', [['←', 'target'], ['Tap', 'right'], ['→', 'target']]], ['', ['·', ['↓', 'target'], '·']]],
      caption: 'The center and the four arrow-marked squares change. The four corners stay the same.',
    },
  },
  four: {
    goal: 'Be first to get four of your tokens in a straight line.',
    steps: [
      ['Pick who you are playing.', 'Leave Play Gimpy selected to face the computer, or choose Two players to take turns on the same screen. Emberimp goes first.'],
      ['Drop a token into a column.', 'Tap the arrow above a column or tap the column itself. The token falls to the lowest open spot. Take turns making one drop each.'],
      ['Make a line or block one.', 'Four in a row wins across, up and down, or diagonally. A full board without a winner is a draw.'],
    ],
  },
  tic: {
    goal: 'Be first to place three of your marks in one line on the 3 × 3 board.',
    steps: [
      ['Choose a computer opponent or two players.', 'Use Play Gimpy for a solo game or Two players to share the screen. Bones go first and Skulls go second.'],
      ['Tap one empty square on your turn.', 'Your mark stays in that square for the rest of the round.'],
      ['Look for three in a line.', 'A row, a column, or either diagonal can win. If all nine squares are filled without a winner, the round is a draw.'],
    ],
  },
  checkers: {
    goal: 'Capture all the other player’s pieces or leave them with no legal move. Two players share one board.',
    steps: [
      ['Tap one of your pieces.', 'Pebbles go first. Regular pieces move one square diagonally toward the far side, along the darker squares. Tap a highlighted destination to move.'],
      ['Jump when you can capture.', 'If an opposing piece is one diagonal step away and the square right beyond it is empty, jump over it onto that empty square. A capture is required when one is available. If the same piece can jump again, continue with it before ending your turn.'],
      ['Reach the far side to make a King.', 'A crowned piece can walk and jump diagonally in either direction. A jump that crowns your piece ends that turn.'],
    ],
    notes: ['If only captures are available, the game will let you select only pieces that can jump. Look for the highlighted landing squares.'],
  },
  reversi: {
    goal: 'Finish with more shells than the other player. Tide and Pearl take turns on the same screen.',
    steps: [
      ['Play on a highlighted empty square.', 'Tide goes first. A square is legal only when the shell you place traps one or more enemy shells in a straight line between it and a shell you already own.'],
      ['Flip the trapped shells.', 'The trapped group must be continuous. You can flip shells across a row, down a column, or along a diagonal, and one placement can flip several lines.'],
      ['Keep playing until both sides are out of moves.', 'If one player cannot move, the other plays again. The game counts both colors at the end.'],
    ],
    example: {
      title: 'Trapping two shells',
      rows: [['Before', [['Tide', 'water'], ['Pearl', 'ivory'], ['Pearl', 'ivory'], ['Play', 'target']]], ['After', [['Tide', 'water'], ['Tide', 'water'], ['Tide', 'water'], ['Tide', 'water']]]],
      caption: 'Place a Tide shell at the marked end to flip both Pearl shells between the two Tide shells.',
    },
  },
  bricks: {
    goal: 'Bounce the fireball into every brick. Clear 24 chambers to finish the hoard.',
    steps: [
      ['Launch the ball.', 'On a phone, tap the round arrow below the board. On desktop, left-click the playfield to launch and lock the mouse where supported.'],
      ['Keep the paddle under the falling ball.', 'Drag the round control sideways on a phone. On desktop, steer with the mouse or the arrow keys. Aim with different parts of the paddle to change the bounce.'],
      ['Break special bricks and catch their charms.', 'A special brick drops a charm when it breaks. Move the paddle under it before it falls off the screen. Each chamber mixes two power types. Open Brick powers under the board to see their effects. Reinforced obsidian needs two hits.'],
      ['Launch again after a miss.', 'Each chamber starts with at least three lives. If you run out, tap the round retry control to try the same board again.'],
    ],
    notes: ['Tap the round control to pause during ordinary play. With the mouse locked, press Esc or right-click to unlock and pause. If slime catches your ball, tap or click again to release it.'],
  },
  sequence: {
    goal: 'Repeat as many of Galeek’s growing patterns as you can.',
    steps: [
      ['Tap Play Galeek’s tune.', 'One chime lights up. Wait for Your turn before tapping it. You can watch the lights with the sound turned off.'],
      ['Tap the chimes in the order they lit up.', 'On a keyboard, use 1–4 in reading order, starting at the upper left.'],
      ['Repeat the full pattern each round.', 'The previous chimes play again with one new chime at the end. A wrong tap ends the round.'],
    ],
  },
  slide: {
    goal: 'Put tiles 1–15 in order across the rows, starting at the upper left, with the empty space at the lower right.',
    steps: [
      ['Find the empty space.', 'Tap a tile immediately above, below, left, or right of it. That tile slides into the empty space and leaves a new gap behind.'],
      ['Use the gap to make room.', 'Work the first row into order, then the next. It is normal to move a tile out of the way and bring it back later.'],
      ['Finish with the gap at the bottom right.', 'The direction buttons and arrow keys move the gap in the direction shown.'],
    ],
    example: {
      title: 'Sliding the last tile',
      rows: [['Before', ['13', '14', '·', ['15', 'target']]], ['After', ['13', '14', ['15', 'right'], '·']]],
      caption: 'Tap 15 to move it left into the gap. The last square becomes empty.',
    },
  },
  wild: {
    goal: 'Empty your hand before Goozle empties his.',
    steps: [
      ['Look at the card beside the draw pile.', 'Match its clan or its rune. A clan is the card’s color and creature group. A rune is the number or action printed at the bottom. Playable cards in your hand are highlighted.'],
      ['Tap a card to play it.', 'For example, on a Fire 3 you can play another Fire card or a 3 from any clan. A Wild card can always be played and lets you choose the clan for the next move.'],
      ['Draw if you want another option.', 'Tap Draw to take one card. If it matches, play the card you just drew or choose Pass. If it cannot be played, Goozle’s turn starts automatically.'],
      ['Use action cards to slow Goozle down.', 'Bonk skips the other player’s turn. Toll makes the other player draw two and skips their turn. With two players, that gives the turn back to you.'],
    ],
    example: {
      title: 'Two ways to match',
      rows: [['Top card', [['Fire 3', 'ember']]], ['Can play', [['Fire 6', 'ember'], ['Tide 3', 'water']]]],
      caption: 'Fire 6 matches the clan. Tide 3 matches the number.',
    },
  },
  dice: {
    goal: 'Earn the highest total you can by filling the 13 rows on your scorecard, one row per turn.',
    steps: [
      ['Tap Roll bones.', 'All five dice roll. The dots show values 1–6. Read the preview beside each unused score row to see what that roll can earn.'],
      ['Hold what helps your roll.', 'Tap a die to keep it and tap it again to release it. Reroll bones changes only the unheld dice. You get up to three rolls each turn, including the first.'],
      ['Choose one unused score row.', 'Tap a row as soon as you like your score, or after your last roll. Each row is used once, even if you score zero. The next turn starts with all five dice free to roll.'],
    ],
    example: {
      title: 'Choosing what a roll is worth',
      rows: [['Your dice', [['4', 'gold'], ['4', 'gold'], ['4', 'gold'], '2', '2']]],
      caption: 'These dice could score 25 in Crypt Full House, or 12 in the face row for fours. Only one row gets the score.',
    },
    notes: ['Face rows count only dice showing that number. A face-row subtotal of 63 or more adds 35 bonus points.', 'Three and Four of a kind add all five dice if enough faces match. Full House is three matching dice plus a different pair. Short and Long Bone Runs need four or five consecutive values. Jackpot needs five matching dice. Grab Bag adds any roll.'],
  },
  fireflies: {
    goal: 'Score as many points as you can in 30 seconds.',
    steps: [
      ['Tap Open the pond.', 'Fireflies begin to appear on the nine lily pads.'],
      ['Tap the lit pads before they go dark.', 'Green fireflies are worth 1 point. Golden fireflies are worth 3.'],
      ['Build a chain.', 'Each fifth catch in a row adds 2 bonus points. Tapping an empty pad breaks the chain, so wait for the next light.'],
    ],
  },
};
