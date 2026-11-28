// Farm plans for the token radar: one shared derivation, used by main.ts
// (which writes the plans into board.json) and by the dashboard (which
// renders them), so the page and the board can never disagree. A plan is
// seven steps; every step names its action, what it costs and how long it
// takes. Nothing here names a protocol: the plan follows from the
// protocol's own record — its category, its chains, its TVL and its age.
(function (root) {
  'use strict';

  function chainOf(p) {
    if (p.chains && p.chains.length > 0) return p.chains[0];
    return 'its main chain';
  }

  // How much capital one farm position needs, from the protocol's own TVL.
  function capitalFor(p) {
    if (p.tvl_usd >= 1000000000) return 200;
    if (p.tvl_usd >= 100000000) return 120;
    return 60;
  }

  // How long to hold, from the protocol's age: a young protocol needs a
  // longer qualifying window before its activity means anything.
  function holdDaysFor(age) {
    if (age === null || age === undefined) return 30;
    if (age < 180) return 60;
    if (age < 365) return 45;
    return 30;
  }

  // The plan's core action, from the protocol's category. Every branch is
  // a concrete move in the protocol's own app, never a slogan.
  function actionFor(p, capital, chain) {
    var c = (p.category || '').toLowerCase();
    var name = p.name;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('borrow') >= 0 || c.indexOf('collateral') >= 0) {
      return 'Lend $' + capital + ' of USDC on ' + name + ' (' + chain + ') and leave the deposit earning.';
    }
    if (c.indexOf('dex') >= 0 || c.indexOf('swap') >= 0 || c.indexOf('amm') >= 0) {
      return 'Add $' + capital + ' of liquidity to ' + name + "'s main pool on " + chain + ' and keep the position in range.';
    }
    if (c.indexOf('yield') >= 0 || c.indexOf('vault') >= 0) {
      return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and hold the vault shares.';
    }
    if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) {
      return 'Bridge $' + capital + ' of USDC to ' + chain + ' with ' + name + ', then put the bridged funds to work in its app.';
    }
    if (c.indexOf('derivative') >= 0 || c.indexOf('perpetual') >= 0 || c.indexOf('option') >= 0) {
      return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedged position.';
    }
    if (c.indexOf('rwa') >= 0) {
      return 'Mint $' + capital + ' of ' + name + "'s yield-bearing asset on " + chain + ' and hold it.';
    }
    if (c.indexOf('stable') >= 0) {
      return 'Mint or hold $' + capital + ' of the stable asset through ' + name + ' on ' + chain + '.';
    }
    if (c.indexOf('prediction') >= 0) {
      return 'Fund $' + capital + ' and take one position in a ' + name + ' market.';
    }
    if (c.indexOf('insurance') >= 0) {
      return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy active.';
    }
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('capital') >= 0) {
      return 'Allocate $' + capital + ' to a ' + name + ' strategy on ' + chain + ' and hold the receipt.';
    }
    if (c.indexOf('leveraged farm') >= 0 || c.indexOf('farm') >= 0) {
      return 'Open a $' + capital + ' leveraged position on ' + name + ' (' + chain + ') and check its health factor every week.';
    }
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
  }

  // A step as one string: its action, then its cost and time, inside the
  // gate's 20 to 600 characters.
  function stepText(step) {
    var s = step.text + ' Cost: ' + step.cost + '. Time: ' + step.time + '.';
    if (s.length > 600) s = s.slice(0, 597) + '...';
    if (s.length < 20) s = s + ' Keep the position open and check the protocol page again next week.';
    return s;
  }

  // A protocol's farm plan: seven steps, each an action with a cost and a
  // time, derived from the protocol's own record.
  function farmSteps(p) {
    var chain = chainOf(p);
    var capital = capitalFor(p);
    var hold = holdDaysFor(p.age_days);
    var gas = capital >= 120 ? 6 : 3;
    return [
      { text: 'Open a fresh wallet that holds only the funds you plan to farm, and store its seed phrase offline on paper.', cost: 'under $3 of gas for the first transaction', time: '5 minutes' },
      { text: actionFor(p, capital, chain), cost: '$' + capital + ' of capital and about $' + gas + ' of gas', time: '15 minutes to set up' },
      { text: 'Do a second, different action in the same app — a swap, a borrow, a vote or a deposit — so the wallet shows more than one kind of activity.', cost: 'about $2 of gas', time: '10 minutes' },
      { text: 'Return once a week and repeat one qualifying action, such as a deposit, a borrow, a swap or a vote.', cost: 'about $2 of gas a week', time: '10 minutes a week' },
      { text: 'Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
      { text: "Open the protocol's own points or rewards page from its official site and check the wallet's standing; claim only from links the protocol itself publishes.", cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
      { text: 'Write the wallet address, the dates and every transaction hash in a farm log, so you can repeat the position or unwind it cleanly.', cost: 'nothing but the log', time: '5 minutes' },
    ].map(stepText);
  }

  root.RadarFarm = { farmSteps: farmSteps, stepText: stepText };
})(typeof globalThis !== 'undefined' ? globalThis : this);
