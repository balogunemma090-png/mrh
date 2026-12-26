(() => {
  const add = (html, parent) => {
    parent.insertAdjacentHTML('afterbegin', html);
    return parent.firstElementChild;
  };
  add(`<style>
#ring,#home .card:has(#speed),#home .card:has(#earned),#up{display:none!important}
#shift{text-align:left}#shift .row{align-items:center;gap:8px}#amt{font-size:30px}
#claim{width:auto;margin:0;padding:14px 24px;background:#2ee59d;color:#08231a}
#promo,#toast{display:none;position:fixed;z-index:10}
#promo{inset:0;background:#000b;align-items:center;justify-content:center;padding:20px}
#promo>div{width:100%;text-align:center;background:#233149;border:2px solid #3aa5f3;border-radius:28px;padding:22px}
#promo h1{color:#ffd24a;font-size:36px}
.lv{display:flex;justify-content:center;align-items:flex-end;gap:18px;margin:20px 0;font-size:22px}
.lv i{display:block;font-style:normal;font-size:48px}.lv .new i{font-size:84px}.lv .new{color:#7dff8a;font-weight:800}
#toast{top:12px;left:24px;right:24px;text-align:center;background:#12603f;border:2px solid #2ee59d;border-radius:16px;padding:14px;font-weight:700}
</style>`, document.body);
  add(`<div class="card" id="shift"><small>MINED THIS SHIFT</small>
<div class="row"><b id="amt"></b><button class="btn" id="claim"></button></div>
<small id="info"></small><div class="bar"><div id="fill"></div></div></div>`, $('home'));
  add(`<div id="promo"><div><h1>PROMOTED!</h1><p>Your balance grew. Keep mining!</p>
<div class="lv"><span><i>👷</i>Lv <span id="from"></span></span><span>➜</span><span class="new"><i>👷</i>Lv <span id="to"></span></span></div>
<h2 id="title"></h2><p id="perday"></p><button class="btn" id="ok">Awesome!</button></div></div>`, document.body);
  add('<div id="toast"></div>', document.body);
  $('ok').onclick = () => $('promo').style.display = 'none';
  $('claim').onclick = () => $('mine').click();

  let started = data.start, before = data.bal;
  function tick() {
    const p = data.start ? Math.min((Date.now() - data.start) / DAY, 1) : 0;
    const left = Math.ceil((1 - p) * DAY / 60000);
    if (!$('amt').firstElementChild) $('amt').innerHTML = '<img src="logo.png" alt=""><span></span>';
    $('amt').lastElementChild.textContent = (p * reward()).toFixed(4);
    $('info').textContent = `⚡ ${(reward() / 24).toFixed(2)} MRH/h` +
      (!data.start ? ' · Not mining' : p < 1 ? ` · ⏱ ${Math.floor(left / 60)}h ${left % 60}m` : ' · Ready to claim');
    $('fill').style.width = p * 100 + '%';
    $('claim').textContent = data.start ? 'Claim' : 'Start';
    $('claim').disabled = !!data.start && p * DAY < 61000;

    if (started && data.start - started > 30000 && data.bal > before) {
      $('toast').textContent = `✅ +${fmt(data.bal - before)} MRH collected!`;
      $('toast').style.display = 'block';
      setTimeout(() => $('toast').style.display = 'none', 3000);
    }
    started = data.start;
    before = data.bal;

    const L = level();
    if (data.promo && L > data.promo) {
      $('from').textContent = data.promo;
      $('to').textContent = L;
      $('title').textContent = rank(L);
      $('perday').textContent = fmt(daily(L)) + ' MRH/day';
      $('promo').style.display = 'flex';
    }
    if (data.promo !== L) { data.promo = L; save(); }
  }
  tick();
  setInterval(tick, 500);
})();
