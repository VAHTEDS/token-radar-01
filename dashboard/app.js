// Token Radar's page: renders window.RADAR (written by main.ts) with no
// network. The board, the detail view, the filters and the farm steps all
// come from that one dataset; the farm steps come from the shared
// window.RadarFarm derivation, the same one main.ts writes into board.json.
(function () {
  'use strict';

  var data = window.RADAR;
  var rows = data.rows;
  var live = data.live;
  var watchlist = {};
  rows.forEach(function (r) { if (r.watchlist) watchlist[r.slug] = true; });
  var maxImplied = rows.length ? rows[0].implied_value_usd : 1;

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  function fmtMoney(n) {
    if (n == null) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function fmtAge(days) {
    if (days == null) return '—';
    if (days < 365) return days + 'd';
    return Math.floor(days / 365) + 'y ' + Math.floor((days % 365) / 30) + 'm';
  }
  function fmtChange(c) {
    if (c == null) return '<span>—</span>';
    var cls = c >= 0 ? 'up' : 'down';
    return '<span class="' + cls + '">' + (c >= 0 ? '+' : '') + c.toFixed(1) + '%</span>';
  }
  function fmtChains(chains) {
    if (!chains || !chains.length) return '—';
    if (chains.length <= 3) return esc(chains.join(', '));
    return esc(chains.slice(0, 3).join(', ')) + ' +' + (chains.length - 3);
  }

  // Header and hero.
  $('asof').textContent = data.as_of;
  $('floor').textContent = 'watchlist floor ' + fmtMoney(data.floor_usd);
  $('source').textContent = data.source;
  $('stat-board').textContent = data.board_size;
  $('stat-watch').textContent = data.watchlist_size;
  $('stat-top').textContent = rows.length ? fmtMoney(rows[0].implied_value_usd) : '—';
  $('stat-live').textContent = data.live_size;

  // Filter options, from the data itself.
  function fillSelect(el, values) {
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = v;
      el.appendChild(o);
    });
  }
  var categories = [...new Set(rows.map(function (r) { return r.category; }).filter(Boolean))].sort();
  var chains = [...new Set(rows.flatMap(function (r) { return r.chains; }))].sort();
  fillSelect($('cat'), categories);
  fillSelect($('chain'), chains);

  // Top-5 spotlight cards.
  $('spotlight-cards').innerHTML = rows.slice(0, 5).map(function (r) {
    return '<div class="card">' +
      '<span class="rank">#' + r.rank + (r.watchlist ? ' · watchlist' : ' · early') + '</span>' +
      '<h3><button type="button" data-slug="' + esc(r.slug) + '">' + esc(r.name) + '</button></h3>' +
      '<span class="cat">' + esc(r.category || 'Uncategorized') + ' · ' + fmtChains(r.chains) + '</span>' +
      '<span class="value">' + fmtMoney(r.implied_value_usd) + '</span>' +
      '<span class="meta">TVL ' + fmtMoney(r.tvl_usd) + ' · 7d ' + (r.change_7d == null ? '—' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + '</span>' +
      '</div>';
  }).join('');

  // The board: one table, two tabs.
  var tab = 'pre';
  var state = { q: '', cat: '', chain: '', watch: false, sort: 'implied' };

  function visibleRows() {
    var list = tab === 'pre' ? rows : live;
    var q = state.q.trim().toLowerCase();
    return list.filter(function (r) {
      if (q && (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(q) < 0) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (state.watch && tab === 'pre' && !r.watchlist) return false;
      return true;
    }).sort(function (a, b) {
      if (state.sort === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (state.sort === 'age') return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days);
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      if (tab === 'live') return (b.mcap_usd || 0) - (a.mcap_usd || 0);
      return b.implied_value_usd - a.implied_value_usd;
    });
  }

  function render() {
    var list = visibleRows();
    var tbody = $('tbody');
    var html = '';
    list.forEach(function (r) {
      if (tab === 'pre') {
        var pct = Math.max(2, Math.round((r.implied_value_usd / maxImplied) * 100));
        html += '<tr>' +
          '<td class="num">' + r.rank + '</td>' +
          '<td><button type="button" class="name-btn" data-slug="' + esc(r.slug) + '">' + esc(r.name) + '</button><br><span class="slug">' + esc(r.slug) + '</span></td>' +
          '<td>' + esc(r.category || '—') + '</td>' +
          '<td>' + fmtChains(r.chains) + '</td>' +
          '<td class="num">' + fmtMoney(r.tvl_usd) + '</td>' +
          '<td class="num">' + fmtChange(r.change_7d) + '</td>' +
          '<td class="num">' + fmtAge(r.age_days) + '</td>' +
          '<td><div class="bar-wrap"><span class="bar"><i style="width:' + pct + '%"></i></span><span class="bar-val">' + fmtMoney(r.implied_value_usd) + '</span></div></td>' +
          '<td><span class="pill' + (r.watchlist ? ' watch' : '') + '">' + (r.watchlist ? 'Watchlist' : 'Early') + '</span></td>' +
          '</tr>';
      } else {
        html += '<tr>' +
          '<td class="num">—</td>' +
          '<td><strong>' + esc(r.name) + '</strong><br><span class="slug">' + esc(r.slug) + '</span></td>' +
          '<td>' + esc(r.category || '—') + '</td>' +
          '<td>' + fmtChains(r.chains) + '</td>' +
          '<td class="num">' + fmtMoney(r.tvl_usd) + '</td>' +
          '<td class="num">' + fmtChange(r.change_7d) + '</td>' +
          '<td class="num">—</td>' +
          '<td><div class="bar-wrap"><span class="bar-val">mcap ' + fmtMoney(r.mcap_usd) + '</span></div></td>' +
          '<td><span class="pill live">Live</span></td>' +
          '</tr>';
      }
    });
    tbody.innerHTML = html;
    $('empty').hidden = list.length > 0;
    $('count').textContent = tab === 'pre'
      ? list.length + ' of ' + rows.length + ' pre-token protocols' + (state.watch ? ' · watchlist only' : '')
      : list.length + ' of ' + live.length + ' live-token protocols, by market cap';
    $('watch').disabled = tab !== 'pre';
    syncHash();
  }

  // The detail view: the protocol's own figures, its factor breakdown and
  // its seven-step farm plan.
  var dialog = $('detail');
  function factorRow(label, value, scale) {
    var pct = Math.max(4, Math.min(100, Math.round((value / scale) * 100)));
    return '<div class="factor"><div class="frow"><span>' + label + '</span><span>×' + value.toFixed(2) + '</span></div>' +
      '<div class="fbar"><i style="width:' + pct + '%"></i></div></div>';
  }
  function openDetail(slug) {
    var r = rows.find(function (x) { return x.slug === slug; });
    if (!r) return;
    var steps = window.RadarFarm.farmSteps({ name: r.name, category: r.category, chains: r.chains, tvl_usd: r.tvl_usd, age_days: r.age_days });
    $('detail-body').innerHTML =
      '<h2 id="detail-name">' + esc(r.name) + '</h2>' +
      '<p class="dsub">#' + r.rank + ' · ' + esc(r.category || 'Uncategorized') + ' · ' + fmtChains(r.chains) + ' · ' + (r.watchlist ? 'on the watchlist' : 'early radar') + '</p>' +
      '<div class="dgrid">' +
      '<div class="dcell"><b>' + fmtMoney(r.implied_value_usd) + '</b><span>implied value</span></div>' +
      '<div class="dcell"><b>' + fmtMoney(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div class="dcell"><b>' + (r.change_7d == null ? '—' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + '</b><span>7-day change</span></div>' +
      '<div class="dcell"><b>' + fmtAge(r.age_days) + '</b><span>age</span></div>' +
      '</div>' +
      '<h3>Why this value</h3>' +
      factorRow('Growth (7-day TVL change)', r.growth_multiplier, 1.9) +
      factorRow('Maturity (age with no token)', r.maturity_multiplier, 1.0) +
      factorRow('Breadth (chains)', r.breadth_multiplier, 1.2) +
      factorRow('Novelty (young and already big)', r.novelty_multiplier, 1.15) +
      '<p class="dnote">Base: 0.30 × TVL<sup>0.9</sup> × (10<sup>9</sup>)<sup>0.1</sup>. No name is special-cased: every factor above comes from this protocol\'s own record in the snapshot.</p>' +
      '<h3>Farm plan</h3>' +
      '<ol class="steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="dnote">A plan is a starting point, not a promise: this protocol records no token, and nothing here says one will launch or what it would be worth.</p>';
    if (!dialog.open) dialog.showModal();
    syncHash(slug);
  }
  function closeDetail() {
    if (dialog.open) dialog.close();
    syncHash(null);
  }
  dialog.addEventListener('click', function (e) { if (e.target === dialog) closeDetail(); });
  dialog.addEventListener('close', function () { syncHash(null); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-slug]');
    if (b) openDetail(b.getAttribute('data-slug'));
  });

  // Controls.
  $('q').addEventListener('input', function (e) { state.q = e.target.value; render(); });
  $('cat').addEventListener('change', function (e) { state.cat = e.target.value; render(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; render(); });
  $('watch').addEventListener('change', function (e) { state.watch = e.target.checked; render(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  function setTab(t) {
    tab = t;
    $('tab-pre').classList.toggle('active', t === 'pre');
    $('tab-live').classList.toggle('active', t === 'live');
    $('tab-pre').setAttribute('aria-selected', t === 'pre' ? 'true' : 'false');
    $('tab-live').setAttribute('aria-selected', t === 'live' ? 'true' : 'false');
    render();
  }
  $('tab-pre').addEventListener('click', function () { setTab('pre'); });
  $('tab-live').addEventListener('click', function () { setTab('live'); });

  // Hash routing, so a view can be linked and screenshotted:
  // #p=<slug> opens a protocol, #category=<name> and #q=<text> filter,
  // #tab=live shows the live-token view, #view=board jumps to the board.
  var syncing = false;
  function syncHash(openSlug) {
    if (syncing) return;
    var parts = [];
    if (openSlug) parts.push('p=' + encodeURIComponent(openSlug));
    if (state.cat) parts.push('category=' + encodeURIComponent(state.cat));
    if (state.chain) parts.push('chain=' + encodeURIComponent(state.chain));
    if (state.q.trim()) parts.push('q=' + encodeURIComponent(state.q.trim()));
    if (tab === 'live') parts.push('tab=live');
    var h = parts.length ? '#' + parts.join('&') : '';
    try { history.replaceState(null, '', h || location.pathname); } catch (e) { /* file:// has no history to replace */ }
  }
  function readHash() {
    syncing = true;
    var params = new URLSearchParams((location.hash || '').slice(1));
    var p = params.get('p');
    var cat = params.get('category');
    var chain = params.get('chain');
    var q = params.get('q');
    var t = params.get('tab');
    if (cat && categories.indexOf(cat) >= 0) { state.cat = cat; $('cat').value = cat; }
    if (chain && chains.indexOf(chain) >= 0) { state.chain = chain; $('chain').value = chain; }
    if (q) { state.q = q; $('q').value = q; }
    if (t === 'live') setTab('live');
    syncing = false;
    render();
    // A linked board view — #view=board, or any filter in the hash — puts
    // the board at the top of the page, so the table it shows is what a
    // screenshot of the link captures.
    var boardView = (params.get('view') === 'board') || !!cat || !!chain || !!q || t === 'live';
    document.body.classList.toggle('board-view', boardView);
    if (p) openDetail(p);
  }

  readHash();
})();
