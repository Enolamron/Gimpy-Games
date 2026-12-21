'use strict';

globalThis.GimpyBlackjack = (() => {
  const startingCoins = 100;
  const chips = Object.freeze([1, 5, 10, 25]);

  function start() {
    return { version: 0, run: 1, balance: startingCoins, peak: startingCoins, hands: 0,
      bestPeak: startingCoins, bestHands: 0, nickname: '', hand: null };
  }

  function total(cards) {
    const points = cards.reduce((sum, card) => sum + Math.min(card.rank, 10), 0);
    return points <= 11 && cards.some(card => card.rank === 1) ? points + 10 : points;
  }

  function shuffle() {
    const cards = Array.from({ length: 52 }, (_, index) => ({ suit: Math.floor(index / 13), rank: index % 13 + 1 }));
    const random = new Uint32Array(1);
    for (let index = cards.length - 1; index > 0; index--) {
      const range = index + 1;
      const limit = 0x1_0000_0000 - 0x1_0000_0000 % range;
      do { crypto.getRandomValues(random); } while (random[0] >= limit);
      const other = random[0] % range;
      [cards[index], cards[other]] = [cards[other], cards[index]];
    }
    return cards;
  }

  function wagers(balance) {
    const limit = Math.min(balance, Math.max(1, Math.floor(balance / 4)));
    return chips.filter(chip => chip <= limit);
  }

  function settle(wallet, result, message) {
    const hand = wallet.hand;
    const payout = { win: 2, blackjack: 3, push: 1, loss: 0 }[result] * hand.bet;
    wallet.balance += payout;
    wallet.hands++;
    wallet.peak = Math.max(wallet.peak, wallet.balance);
    wallet.bestPeak = Math.max(wallet.bestPeak, wallet.peak);
    wallet.bestHands = Math.max(wallet.bestHands, wallet.hands);
    hand.result = result;
    hand.message = message;
    hand.change = payout - hand.bet;
    delete hand.deck;
  }

  function stand(wallet) {
    const { dealer, player, deck } = wallet.hand;
    while (total(dealer) < 17) dealer.push(deck.pop());
    const yours = total(player);
    const theirs = total(dealer);
    if (theirs > 21) settle(wallet, 'win', 'Cindergut busted. You win!');
    else if (yours > theirs) settle(wallet, 'win', `${yours} beats ${theirs}. You win!`);
    else if (yours < theirs) settle(wallet, 'loss', `Cindergut wins ${theirs} to ${yours}.`);
    else settle(wallet, 'push', `Both have ${yours}. Push.`);
  }

  function move(wallet, { type, bet }, makeDeck = shuffle) {
    const hand = wallet.hand;
    const active = hand && !hand.result;
    if (type === 'deal' && !active && wagers(wallet.balance).includes(bet)) {
      const deck = makeDeck();
      const player = [deck.pop(), deck.pop()];
      const dealer = [deck.pop(), deck.pop()];
      wallet.balance -= bet;
      wallet.hand = { player, dealer, deck, bet, result: null };
      const natural = total(player) === 21;
      const dealerNatural = total(dealer) === 21;
      if (natural && dealerNatural) settle(wallet, 'push', 'Both have blackjack. Push.');
      else if (natural) settle(wallet, 'blackjack', 'Blackjack! You win.');
      else if (dealerNatural) settle(wallet, 'loss', 'Cindergut has blackjack.');
    } else if (type === 'hit' && active) {
      hand.player.push(hand.deck.pop());
      const points = total(hand.player);
      if (points > 21) settle(wallet, 'loss', 'You busted.');
      else if (points === 21) stand(wallet);
    } else if (type === 'stand' && active) {
      stand(wallet);
    } else if (type === 'refill' && !active && wallet.balance === 0) {
      Object.assign(wallet, { run: wallet.run + 1, balance: startingCoins, peak: startingCoins, hands: 0, hand: null });
    } else return false;
    wallet.version++;
    return true;
  }

  function view(wallet) {
    const { hand, ...stats } = wallet;
    if (!hand) return { ...stats, hand: null };
    const { deck, dealer, ...visible } = hand;
    return { ...stats, hand: { ...visible, dealer: hand.result ? dealer : [dealer[0], null] } };
  }

  return { start, total, chips, wagers, move, view };
})();
