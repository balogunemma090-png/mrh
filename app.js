(() => {
const tg = window.Telegram && Telegram.WebApp;
const user = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
const online = !!(tg && tg.initData);
const SERVER = 'https://230emma.pythonanywhere.com';
const OWNER = 'https://t.me/Emmy123545';
const DAY = 86400000, MIN = 500, FEE = 70, USD = 0.0008;
const UID = String(user.id || '');
if (tg) { tg.ready(); tg.expand(); }

const store = (k, v) => {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
  return null;
};
try {
  // a different Telegram account on the same phone must not reuse the old wallet session
  if (UID && store('mrh_uid') !== UID) {
    Object.keys(localStorage).filter(k => k.startsWith('ton-connect')).forEach(k => localStorage.removeItem(k));
    store('mrh_uid', UID);
  }
} catch (e) {}

const $ = id => document.getElementById(id);
const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};
const button = (cls, parent, text, run) => { const b = el('button', cls, parent, text); b.onclick = run; return b; };
const alertUser = m => tg && tg.showAlert ? tg.showAlert(m) : alert(m);
const confirmUser = (m, run) => tg && tg.showConfirm ? tg.showConfirm(m, yes => yes && run()) : confirm(m) && run();
const openLink = url => url.startsWith('https://t.me/') ? tg.openTelegramLink(url) : tg.openLink(url);

// ---------- words ----------
const WORDS = {
 en: {home:'Mine',tasks:'Tasks',levels:'Level',friends:'Friends',rank:'Rank',profile:'Profile',payouts:'Payouts',
  rate:'MINING RATE',myrank:'RANK',level:'Level',tank:'24h tank',activate:'ACTIVATE MINING',claim:'CLAIM',active:'Active',full:'Full, claim now',idle:'Not mining',
  daily:'Daily login',dayof:'Day {n} of 7',claimday:'Claim +{n} MRH',next:'Next reward in {t}',more:'More ways to earn',
  levelsTitle:'Levels',levelsHint:'Hold more MRH to mine faster.',current:'Current',hold:'Hold',all:'All 500 levels',fewer:'Show fewer',
  settings:'Settings',language:'Language',replay:'Replay the tour',play:'Play',tourTitle:'MRH tutorial',skip:'Skip',nextBtn:'Next',done:'Done',
  t1h:'Start mining',t1:'Press the gold button. Come back and claim your MRH.',t2h:'Tasks',t2:'Log in every day and finish tasks for more MRH.',
  t3h:'Levels and friends',t3:'Hold more MRH to move up. Share your link with friends.',t4h:'Profile',t4:'Connect your TON wallet. Tap the verify box after 7 days.'},
 pcm: {home:'Mine',tasks:'Tasks',levels:'Level',friends:'Friends',rank:'Rank',profile:'Profile',payouts:'Payouts',
  rate:'MINING RATE',myrank:'RANK',level:'Level',tank:'24h tank',activate:'START MINING',claim:'CLAIM',active:'E dey mine',full:'E don full, claim am',idle:'E never start',
  daily:'Daily login',dayof:'Day {n} of 7',claimday:'Claim +{n} MRH',next:'Next reward remain {t}',more:'More ways to earn',
  levelsTitle:'Levels',levelsHint:'Hold more MRH make you mine fast.',current:'Your own',hold:'Hold',all:'All 500 levels',fewer:'Show small',
  settings:'Settings',language:'Language',replay:'Show me round again',play:'Start',tourTitle:'MRH tutorial',skip:'Skip',nextBtn:'Next',done:'I don see am',
  t1h:'Start mining',t1:'Press the gold button. Come back make you claim your MRH.',t2h:'Tasks',t2:'Login every day and do tasks for more MRH.',
  t3h:'Levels and friends',t3:'Hold more MRH make you climb. Share your link give friends.',t4h:'Profile',t4:'Connect your TON wallet. Tap the verify box after 7 days.'},
 fr: {home:'Miner',tasks:'Tâches',levels:'Niveau',friends:'Amis',rank:'Rang',profile:'Profil',payouts:'Paiements',
  rate:'VITESSE',myrank:'RANG',level:'Niveau',tank:'Réserve 24h',activate:'ACTIVER LE MINAGE',claim:'RÉCLAMER',active:'Actif',full:'Plein, réclamez',idle:'À l’arrêt',
  daily:'Connexion du jour',dayof:'Jour {n} sur 7',claimday:'Réclamer +{n} MRH',next:'Prochaine récompense dans {t}',more:'Gagner plus',
  levelsTitle:'Niveaux',levelsHint:'Gardez plus de MRH pour miner plus vite.',current:'Actuel',hold:'Garder',all:'Les 500 niveaux',fewer:'Réduire',
  settings:'Réglages',language:'Langue',replay:'Revoir la visite',play:'Voir',tourTitle:'Visite MRH',skip:'Passer',nextBtn:'Suivant',done:'Terminé',
  t1h:'Commencez à miner',t1:'Appuyez sur le bouton doré, puis revenez réclamer vos MRH.',t2h:'Tâches',t2:'Connectez-vous chaque jour et faites les tâches.',
  t3h:'Niveaux et amis',t3:'Gardez plus de MRH pour monter. Partagez votre lien.',t4h:'Profil',t4:'Connectez votre portefeuille TON. Vérifiez votre compte après 7 jours.'}
};
let lang = store('mrh_lang') || 'en';
if (!WORDS[lang]) lang = 'en';
const T = (k, x) => WORDS[lang][k].replace(/\{\w\}/, x);

// ---------- icons ----------
const ICONS = {
  home: '<path d="M14 4l6 6M17 7L5 19M13 5c-3-2-7-2-9 0 4 0 7 1 9 3M19 11c2 3 2 7 0 9 0-4-1-7-3-9"/>',
  tasks: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 12l2 2 4-4M9 17h6"/>',
  levels: '<path d="M4 20h16M6 20v-5M12 20v-9M18 20V5M14 8l4-4 4 4"/>',
  friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 010 6.5M18 14c2.5.8 3.5 3 3.5 6"/>',
  rank: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8M10 17h4v3h-4z"/>',
  profile: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M6 6l10-3v3M15 13h6"/>',
  payouts: '<path d="M12 15V3M7 8l5-5 5 5M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5"/>'
};

// ---------- data ----------
const S = {bal: 0, start: 0, id: user.id || 0, invites: 0,
  me: {passed: false, days: 0, passno: 0, qualified: 0, claimed: 0, waiting: 0, crew: []},
  w: {admin: false, days_left: 7, passed: false, address: null, mine: [], pending: [], history: [], kept: 0},
  v: {days: 0, today: false, wait: 0, name: false, bio: false, story: false, ads: {block: '', seen: 0, limit: 10, reward: 2}, passed: []},
  tasks: [], top: [], users: [], banned: []};
let page = 'home', showAll = false, amount = '', linked = false, tc = null, rankTab = 'top', stamp = 0;
const opened = {};

// weak internet: reading is tried 3 times; actions are sent only once
async function fetchRetry(url, options) {
  for (let i = 1; ; i++) {
    try { return await fetch(url, options); }
    catch (e) {
      if (options.method !== 'GET' || i === 3) throw new Error('Check your internet connection and try again');
      await new Promise(next => setTimeout(next, 1500 * i));
    }
  }
}
async function call(path, args, post) {
  const res = await fetchRetry(SERVER + path + (args ? '?' + new URLSearchParams(args) : ''),
    {method: post ? 'POST' : 'GET', headers: {'X-Init-Data': tg.initData}});
  if (res.status === 403) throw new Error('Your account is suspended');
  if (!res.ok) throw new Error('Server error ' + res.status);
  return res.json();
}
let complained = false;
const fail = e => { if (!complained) { complained = true; alertUser(e.message); setTimeout(() => complained = false, 4000); } };
function balance(d) {
  S.bal = d.bal; S.id = d.id; S.invites = d.invites;
  S.start = d.start ? Date.now() - (d.now - d.start) * 1000 : 0;
}

let loaded = false;
async function refresh() {
  if (!online) return render();
  try {
    const mine = await call('/api/me');
    const [me, w, v, x] = await Promise.all([call('/p/me'), call('/w/list'), call('/v/state'), call('/x/tasks')]);
    balance(mine);
    loaded = true;
    Object.assign(S, {me, w, v, tasks: x.tasks});
    stamp = Date.now();
    if (w.admin) call('/s/stats').then(d => { S.stats = d; render(); }).catch(() => {});
  } catch (e) { fail(e); }
  window.mrhLoaded = true;
  render();
}
// every action: send it, show any message, then reload what changed
async function act(path, args) {
  try {
    const d = await call(path, args, true);
    if (d.error) alertUser(d.error);
  } catch (e) { fail(e); }
  await refresh();
  if (page === 'rank' || page === 'payouts') load(page);
}
async function load(p) {
  if (!online) return;
  try {
    if (p === 'rank') {
      S.top = (await call('/x/board')).top;
      if (S.w.admin) { S.users = (await call('/x/admin')).users; S.banned = (await call('/a/list')).banned; }
    }
    if (p === 'payouts') { S.w = await call('/w/list'); posts = await call('/r/list'); }
  } catch (e) { fail(e); }
  if (page === p) render();
}

// ---------- levels ----------
const need = L => L <= 100 ? (L - 1) * 12500 / 99 : L <= 200 ? 12500 + (L - 100) * 187.5 : 31250 + (L - 200) * 312.5;
const levelOf = bal => { let L = 1; while (L < 500 && bal >= need(L + 1) - 0.01) L++; return L; };
const daily = L => Math.max(24, need(L) * 0.12);
const title = L => 'Miner ' + ['I', 'II', 'III', 'IV', 'V'][Math.ceil(L / 100) - 1];
const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
const clock = s => [s / 3600, s % 3600 / 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');
const refLink = () => 'https://t.me/MRHMiningBot?startapp=ref_' + S.id;
const invite = () => openLink('https://t.me/share/url?url=' + encodeURIComponent(refLink()) + '&text=' + encodeURIComponent('Join me on MRH Mining'));

// ---------- pages ----------
function header() {
  const h = $('head');
  h.textContent = '';
  const card = el('div', 'card head', h);
  const img = el('img', '', card);
  img.onerror = () => { img.onerror = null; img.src = 'logo.png'; };
  img.src = user.photo_url || 'logo.png';
  const who = el('div', '', card);
  el('b', '', who, (user.first_name || 'Guest') + (S.me.passed ? ' ✦' : ''));
  if (user.username) el('small', '', who, '@' + user.username);
  const em = el('em', '', card);
  el('img', '', em).src = 'logo.png';
  el('span', '', em, fmt(Math.floor(S.bal * 100) / 100));
}

let live = null;
const proofs = {};
let posts = {sent: [], proof: []};
const STATUS = {pending: '⏳ Queued', paid: '✅ Successful', rejected: '❌ Rejected'};
const PAGES = {
home(p) {
  if (S.w.admin && S.stats) {
    const users = el('div', 'card', p);
    el('b', '', users, `👥 ${S.stats.total} miners · 🟢 ${S.stats.month} active this month`);
    el('small', '', users, `${S.stats.today} active in the last 24 hours · only you see this 🔒`).style.display = 'block';
  }
  const space = el('div', 'card space', p);
  el('div', 'o', space); el('div', 'o b', space);
  el('img', 'core', space).src = 'logo.png';
  live = {count: el('div', 'count', space)};
  const L = levelOf(S.bal);
  const two = el('div', 'card split', p);
  const a = el('div', '', two);
  el('small', '', a, T('rate'));
  el('h2', '', a, fmt(daily(L)) + ' /day');
  live.state = el('small', 'g', a);
  const b = el('div', '', two);
  el('small', '', b, T('myrank'));
  el('h2', '', b, T('level') + ' ' + L);
  el('small', 'c', b, title(L));
  live.tank = el('small', '', p);
  live.fill = el('i', '', el('div', 'bar', p));
  live.button = button('gold big', p, '', () => act('/api/mine').then(popAd));
  tick();
},
tasks(p) {
  const v = S.v;
  const card = el('div', 'card', p);
  const top = el('div', 'row', card);
  el('b', '', top, T('daily'));
  const today = v.today ? Math.max(v.days, 1) : v.days + 1;
  el('small', '', top, T('dayof', today));
  const days = el('div', 'days', card);
  const ticked = v.today ? Math.max(v.days, 1) : v.days;
  for (let n = 1; n <= 7; n++) {
    const d = el('div', n <= ticked ? 'd' : '', days);
    el('b', '', d, n <= ticked ? '✓' : n);
    el('small', '', d, '+' + (n + 4));
  }
  if (v.today) {
    const left = Math.max(0, v.wait - (Date.now() - stamp) / 1000);
    el('div', 'ghost', card, '✓ Claimed today · ' + T('next', `${Math.floor(left / 3600)}h ${Math.floor(left % 3600 / 60)}m`));
  } else button('gold', card, T('claimday', today + 4), () => act('/v/daily'));

  el('h3', '', p, T('more'));
  const list = el('div', 'card', p);
  const task = (icon, name, reward, note, label, run, done) => {
    const row = el('div', 'task', list);
    el('div', 'ic', row, icon);
    const m = el('div', 'm', row);
    el('b', '', m, name);
    el('small', 'y', m, '+' + reward + ' MRH ');
    el('small', '', m, note);
    button('', row, done ? '✓' : label, run).disabled = !!done;
  };
  S.tasks.forEach(t => task(t.link.startsWith('https://t.me/') ? '✈️' : '🧩', t.title, t.reward, '',
    opened[t.id] ? 'Claim' : t.link.startsWith('https://t.me/') ? 'Join' : 'Go', () => {
      if (!opened[t.id]) { opened[t.id] = true; render(); return openLink(t.link); }
      act('/x/claim', {id: t.id});
    }, t.done));
  if (v.ads.block && !v.ads.block.startsWith('int-') && window.Adsgram) task('▶', 'Watch video ads', v.ads.reward, `${v.ads.seen}/${v.ads.limit} today`, 'Watch', watch, v.ads.seen >= v.ads.limit);
  task('@', 'Add bot to your name', 20, '@MRHMiningBot', 'Claim', () => act('/v/name'), v.name);
  task('🪪', 'Invite link in your bio', 20, 'one time', 'Check', () => act('/v/bio'), v.bio);
  if (!v.bio) button('ghost', list, 'Copy my invite link', () => navigator.clipboard && navigator.clipboard.writeText(refLink()).then(() => alertUser('Link copied')));
  if (tg && tg.shareToStory && tg.isVersionAtLeast('7.8')) task('📷', 'Share on your story', 5, 'every 48h', 'Share', () => {
    tg.shareToStory(new URL('welcome.jpg', location.href).href, {text: 'Join me on MRH Mining ' + refLink()});
    setTimeout(() => act('/v/story'), 5000);
  }, v.story);
  button('violet', p, '📣 Advertise with us', () => openLink(OWNER));
  if (S.w.admin) {
    const form = el('div', 'card', p);
    el('b', '', form, '🛠️ Add a task (admin)');
    const field = hint => { const i = el('input', '', form); i.placeholder = hint; return i; };
    const a = field('Task title'), b = field('Link (https://...)'), c = field('Reward (1 to 100)');
    button('gold', form, 'Add task', () => act('/x/add', {title: a.value, link: b.value, reward: c.value}));
    S.tasks.forEach(t => button('ghost', form, 'Delete: ' + t.title, () => confirmUser('Delete this task?', () => act('/x/delete', {id: t.id}))));
  }
},
levels(p) {
  const L = levelOf(S.bal);
  el('h3', '', p, T('levelsTitle'));
  el('small', '', p, T('levelsHint'));
  const grid = el('div', 'grid', p);
  const from = showAll ? 1 : Math.min(L, 495);
  for (let i = from; i <= (showAll ? 500 : from + 5); i++) {
    const c = el('div', 'lv' + (i === L ? ' cur' : '') + (i <= L ? ' open' : ''), grid);
    const top = el('div', 'row', c);
    el('small', '', top, 'LVL ' + i);
    el('em', '', top, i === L ? T('current') : i < L ? '✓' : `🔒 ${T('hold')} ${fmt(Math.ceil(need(i)))}`);
    el('img', '', el('div', 'art', c)).src = 'logo.png';
    el('b', '', c, title(i));
    const bottom = el('div', 'row', c);
    el('small', 'c', bottom, (daily(i) / 24).toFixed(2) + ' MRH/h');
    el('small', '', bottom, fmt(Math.round(daily(i))) + '/day');
  }
  button('ghost', p, showAll ? T('fewer') : T('all'), () => { showAll = !showAll; render(); });
},
friends(p) {
  const me = S.me;
  const stats = el('div', 'card split', p);
  [[me.crew.length, 'Recruits'], [me.days, 'Days'], [me.qualified, 'Verified']].forEach(([n, k]) => {
    const d = el('div', 'mid', stats); el('h2', '', d, n); el('small', '', d, k);
  });
  const crew = el('div', 'card', p);
  el('b', '', crew, '👥 Build your crew!');
  el('div', 'box', crew, '🎁 +20 MRH for each verified friend');
  el('div', 'box', crew, refLink());
  const two = el('div', 'split', crew);
  button('gold', two, 'Invite friends', invite);
  button('violet', two, 'Copy link', () => navigator.clipboard && navigator.clipboard.writeText(refLink()).then(() => alertUser('Link copied')));
  const bonus = el('div', 'card mid', p);
  el('b', '', bonus, '💰 Hiring bonus');
  el('div', '', bonus, `${me.qualified} qualified · ${me.claimed} claimed`);
  el('h2', 'y', bonus, fmt(me.waiting) + ' MRH');
  button('gold', bonus, 'Claim', () => act('/p/claim')).disabled = !me.waiting;
  el('h3', '', p, `👷 My Crew (${me.crew.length})`);
  const list = el('div', 'card', p);
  if (!me.crew.length) el('small', '', list, 'No friends yet. Share your link.');
  me.crew.forEach(f => {
    person(list, f.name, f.passed ? '✅ verified' : 'not verified');
    el('b', 'y', list.lastChild, 'Lv ' + f.level).style.whiteSpace = 'nowrap';
  });
},
rank(p) {
  if (S.w.admin) {
    const tabs = el('div', 'tabs', p);
    [['top', 'Leaderboard'], ['members', 'Members 🔒']].forEach(([k, n]) =>
      button(rankTab === k ? 'on' : '', tabs, n, () => { rankTab = k; render(); }));
  }
  if (rankTab === 'top' || !S.w.admin) {
    const list = el('div', 'card', p);
    el('b', '', list, '🏆 Top miners');
    S.top.forEach((u, i) => {
      person(list, u.name, T('level') + ' ' + levelOf(u.bal), i + 1);
      el('b', 'y', list.lastChild, fmt(u.bal) + ' MRH').style.whiteSpace = 'nowrap';
    });
    return;
  }
  el('small', 'mid', p, `${S.users.length} members · only you see this`);
  S.users.forEach(u => {
    const card = el('div', 'card', p);
    const off = S.banned.includes(u.id);
    person(card, u.name, `Level ${levelOf(u.bal)} · ${fmt(u.bal)} MRH · ${u.invites} invites · ${off ? '⛔ suspended' : S.v.passed.includes(u.id) ? 'verified' : 'not verified'}`);
    el('div', 'box', card, u.wallet || 'No wallet');
    const uid = el('div', 'box', card, `🆔 ${u.id}  (tap to copy)`);
    uid.style.userSelect = 'all';
    uid.onclick = () => navigator.clipboard && navigator.clipboard.writeText(String(u.id)).then(() => alertUser('ID copied: ' + u.id)).catch(() => alertUser('ID: ' + u.id));
    if (u.id === user.id) return;
    const two = el('div', 'split', card);
    button('violet', two, off ? 'Restore' : 'Suspend', () => confirmUser(`${off ? 'Restore' : 'Suspend'} ${u.name}?`, () => act('/a/' + (off ? 'restore' : 'suspend'), {id: u.id})));
    button('ghost', two, 'Delete', () => confirmUser(`Delete ${u.name}? Their MRH and history are erased. This cannot be undone.`, () => act('/a/delete', {id: u.id})));
  });
},
profile(p) {
  const w = S.w, has = linked || !!w.address;
  const card = el('div', 'card', p);
  const top = el('div', 'row', card);
  el('b', '', top, '👛 TON wallet');
  el('small', has ? 'g' : 'r', top, linked ? 'Connected' : w.address ? 'Saved' : 'Not connected');
  if (w.address) el('small', '', card, w.address.slice(0, 6) + '...' + w.address.slice(-6));
  const two = el('div', 'box split', card);
  const a = el('div', '', two); el('small', '', a, 'Mined balance'); el('h2', '', a, fmt(Math.floor(S.bal * 100) / 100));
  button('violet', card, has ? 'Disconnect wallet' : 'Connect wallet', () => {
    if (has) return confirmUser('Disconnect your wallet?', unlinkWallet);
    tc ? tc.openModal() : alertUser('Wallet is still loading, try again');
  });

  const pass = el('div', 'card', p);
  el('b', '', pass, '✔ Verification');
  el('div', 'box', pass, has ? '✅ Wallet connected' : '⬜ Connect your wallet');
  el('div', 'box', pass, w.days_left ? `🕒 Account 7 days old: ${w.days_left} day(s) left` : '✅ Account at least 7 days old');
  const go = button('box', pass, w.passed ? '✅ Verified' : w.days_left ? `🔒 Verify box opens in ${w.days_left} day(s)` : has ? '⬜ Tap here to verify' : '⬜ Connect your wallet to verify', () => {
    go.disabled = true; go.textContent = '⏳ Verifying...';
    setTimeout(() => act('/w/pass'), 3000);
  });
  go.style.cssText = 'width:100%;padding:16px;text-align:left;border-color:#c8921f';
  go.disabled = w.passed || w.days_left > 0 || !has;

  const out = el('div', 'card', p);
  el('b', '', out, 'Withdraw MRH');
  const input = el('input', '', out);
  input.type = 'number'; input.placeholder = 'Amount (500 or more)'; input.value = amount;
  const max = button('ghost', out, 'Max', () => { input.value = Math.floor(S.bal); input.oninput(); });
  const box = el('div', 'box', out);
  const line = (k, v, cls) => { const r = el('div', 'row', box); el('span', '', r, k); return el('b', cls || '', r, v); };
  line('Minimum', MIN); line('Fee', '-' + FEE, 'r');
  const get = line('You receive', '', 'g');
  input.oninput = () => { amount = input.value; const n = parseInt(amount) || 0; get.textContent = n >= MIN ? fmt(n - FEE) : '—'; };
  input.oninput();
  button('gold', out, !w.passed ? 'Verify your account first' : has ? 'Request withdrawal' : 'Connect wallet first',
    () => act('/w/request', {amount: parseInt(input.value) || 0})).disabled = !w.passed || !has;
  const history = el('div', 'card', p);
  el('b', '', history, '📋 My withdrawals');
  if (!w.mine.length) el('div', 'box', history, 'No withdrawals yet.');
  w.mine.forEach(r => {
    const item = el('div', 'box', history);
    const top = el('div', 'row', item);
    el('b', '', top, `${r.amount} MRH`);
    el('b', r.status === 'paid' ? 'g' : r.status === 'rejected' ? 'r' : 'y', top, STATUS[r.status]);
    el('small', '', item, `${r.day} · ` + (r.status === 'rejected' ? 'MRH returned to your balance' : `you get ${r.amount - FEE} MRH`));
  });

  el('h3', '', p, '⚙️ ' + T('settings'));
  const set = el('div', 'card', p);
  el('small', '', set, '🌍 ' + T('language'));
  const select = el('select', '', set);
  [['en', 'English'], ['pcm', 'Pidgin'], ['fr', 'Français']].forEach(([v, n]) => el('option', '', select, n).value = v);
  select.value = lang;
  select.onchange = () => { lang = select.value; store('mrh_lang', lang); nav(); render(); };
  button('ghost', set, '🗺️ ' + T('replay'), () => tour(1));
},
payouts(p) {
  const w = S.w;
  const mine = el('div', 'card', p);
  el('b', '', mine, '👛 Wallet user');
  el('h2', 'y', mine, fmt(w.kept) + ' MRH');
  el('small', '', mine, 'MRH from paid withdrawals. It is added to your balance, so you mine more.');
  const request = (box, r) => {
    const item = el('div', 'box', box);
    const top = el('div', 'row', item);
    el('b', '', top, `${r.name} (${r.user})`);
    el('b', 'g', top, `send $${((r.amount - FEE) * USD).toFixed(2)} in TON`);
    el('small', '', item, `${r.amount - FEE} MRH · ${r.day}`);
    el('div', '', item, r.wallet).style.userSelect = 'all';
    return item;
  };
  const wait = el('div', 'card', p);
  el('b', '', wait, `📤 Waiting to be paid: ${w.pending.length}`);
  if (!w.pending.length) el('div', 'box', wait, 'Nobody has asked to withdraw yet.');
  w.pending.forEach(r => {
    const item = request(wait, r);
    el('b', 'y', item, STATUS.pending);
    const two = el('div', 'split', item);
    const proof = el('input', '', two.parentNode);
    proof.placeholder = 'Paste the Tonviewer link after you pay';
    proof.value = proofs[r.id] || '';
    proof.oninput = () => proofs[r.id] = proof.value;
    two.parentNode.insertBefore(proof, two);
    button('gold', two, 'Mark paid', () => confirmUser('Post this proof to the channel?', () => act('/r/paid', {id: r.id, tx: proof.value})));
    button('violet', two, 'Reject', () => confirmUser('Reject and give the MRH back?', () => act('/r/reject', {id: r.id})));
  });
  const done = el('div', 'card', p);
  el('b', '', done, '📜 History');
  w.history.forEach(r => {
    const item = request(done, r);
    el('b', r.status === 'paid' ? 'g' : 'r', item, STATUS[r.status]);
    if (posts.sent.includes(r.id)) return el('small', 'mid', item, '✓ Sent to the channel');
    let link = null;
    if (r.status === 'paid' && !posts.proof.includes(r.id)) {
      link = el('input', '', item);
      link.placeholder = 'Paste the Tonviewer link of this payment';
      link.value = proofs[r.id] || '';
      link.oninput = () => proofs[r.id] = link.value;
    }
    button('gold', item, '🔁 Send to channel again', () => act('/r/retry', link ? {id: r.id, tx: link.value} : {id: r.id}));
  });
}
};

function person(parent, name, note, mark) {
  const row = el('div', 'task', parent);
  el('div', 'ic', row, mark || (name || '?').charAt(0).toUpperCase());
  const m = el('div', 'm', row);
  el('b', '', m, name);
  el('small', '', m, note);
}

function render() {
  header();
  // do not wipe a box while someone is typing in it
  if (document.activeElement && document.activeElement.tagName === 'INPUT' && $('page').contains(document.activeElement)) return;
  live = null;
  $('page').textContent = '';
  PAGES[page]($('page'));
  if (S.w.admin !== navAdmin) nav();
}

async function unlinkWallet() {
  try { if (tc && linked) await tc.disconnect(); } catch (e) {}
  linked = false;
  S.w.address = null;
  await act('/a/unlink');
}

function tick() {
  if (!live) return;
  const p = S.start ? Math.min((Date.now() - S.start) / DAY, 1) : 0;
  const earned = p * daily(levelOf(S.bal));
  live.count.textContent = '+' + earned.toFixed(6);
  live.state.textContent = !S.start ? T('idle') : p === 1 ? T('full') : `● ${T('active')} ${clock((1 - p) * 86400)}`;
  live.tank.textContent = `${T('tank')} · ${Math.floor(p * 100)}%`;
  live.fill.style.width = p * 100 + '%';
  live.button.textContent = S.start ? `⛏ ${T('claim')} ${(Math.floor(earned * 100) / 100).toFixed(2)} MRH` : '⛏ ' + T('activate');
  live.button.disabled = !!S.start && p * DAY < 61000;
  if (online && !loaded) { live.button.textContent = '⏳ Loading...'; live.button.disabled = true; }
}
setInterval(tick, 1000);

let lastAd = 0;
function popAd() {
  const id = S.v.ads.block;
  if (!id.startsWith('int-') || !window.Adsgram || Date.now() - lastAd < 180000) return;
  lastAd = Date.now();
  window.Adsgram.init({blockId: id}).show().catch(() => {});
}
function watch() {
  window.Adsgram.init({blockId: S.v.ads.block}).show()
    .then(() => setTimeout(refresh, 2000))
    .catch(() => alertUser('No reward: watch the ad to the end, or try again later'));
}
const ads = document.createElement('script');
ads.src = 'https://sad.adsgram.ai/js/sad.min.js';
ads.onload = () => page === 'tasks' && render();
document.head.appendChild(ads);

let navAdmin = false;
function nav() {
  navAdmin = S.w.admin;
  const bar = $('nav');
  bar.textContent = '';
  ['home', 'tasks', 'levels', 'friends', 'rank', 'profile'].concat(navAdmin ? ['payouts'] : []).forEach(k => {
    const b = button(page === k ? 'on' : '', bar, undefined, () => { page = k; if (k === 'tasks') popAd(); nav(); render(); scrollTo(0, 0); load(k); if (k === 'tasks' || k === 'friends' || k === 'profile') refresh(); });
    b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;
    el('span', '', b, T(k));
  });
}

function tour(n) {
  const box = $('tour');
  box.textContent = '';
  if (n > 4) { box.style.display = 'none'; return store('mrh_tour_' + UID, '1'); }
  box.style.display = 'flex';
  const sheet = el('div', 'sheet', box);
  const top = el('div', 'row', sheet);
  el('b', '', top, T('tourTitle'));
  button('ghost', top, '✕', () => tour(5)).style.cssText = 'width:auto;margin:0;padding:4px 10px';
  el('small', '', sheet, n + ' / 4');
  const card = el('div', 'card', sheet);
  el('h2', '', card, T(`t${n}h`));
  el('p', '', card, T('t' + n));
  const two = el('div', 'split', sheet);
  button('violet', two, T('skip'), () => tour(5));
  button('gold', two, T(n < 4 ? 'nextBtn' : 'done'), () => tour(n + 1));
}

// ---------- holder bonus ----------
function holderCard(p) {
  const card = el('div', 'card', p);
  el('b', '', card, '💎 Holder bonus: +20 MRH a day');
  card.style.marginTop = '12px';
  el('small', '', card, 'Keep at least 1 TON or 1 USDT in your connected wallet. Your money stays in your wallet.').style.display = 'block';
  if (!S.h) return;
  if (S.h.today) return void el('b', 'g', card, '✓ Today\'s 20 MRH added');
  if (!S.w.address) return void el('small', 'mid', card, 'Connect your wallet in Profile to get it automatically.');
  el('small', 'mid', card, holderNote || '⏳ Checking your wallet...').style.display = 'block';
  autoHolder();
}
// no button: the server checks the wallet and adds the bonus by itself
let holderTried = '', holderNote = '';
async function autoHolder() {
  if (!online || holderTried === S.w.address) return;
  holderTried = S.w.address;
  holderNote = '';
  try {
    const d = await call('/h/claim', null, true);
    if (d.error && d.error !== 'Already claimed today') holderNote = d.error;
    else { S.h.today = true; balance(await call('/api/me')); }
  } catch (e) { holderNote = 'Could not check your wallet now. Open the app again later.'; }
  render();
}
const loadHolder = () => online && call('/h/state').then(d => { S.h = d; render(); }).catch(() => {});
const homePage = PAGES.home;
PAGES.home = p => { homePage(p); holderCard(p); };
const refreshAll = refresh;
refresh = async () => { await refreshAll(); await loadHolder(); };

// ---------- repeating tasks ----------
const draft = {title: '', link: '', reward: '', hours: ''};
function repeatCard(p) {
  const list = S.r || [];
  if (list.length) {
    const card = el('div', 'card', p);
    el('b', '', card, '🔁 Claim again and again');
    list.forEach(t => {
      const row = el('div', 'task', card);
      el('div', 'ic', row, t.link.startsWith('https://t.me/') ? '✈️' : '🧩');
      const m = el('div', 'm', row);
      el('b', '', m, t.title);
      el('small', 'y', m, '+' + t.reward + ' MRH ');
      el('small', '', m, 'every ' + t.hours + 'h');
      const left = Math.max(0, t.wait - (Date.now() - S.rAt) / 1000);
      const key = 'r' + t.id;
      const label = left ? Math.floor(left / 3600) + 'h ' + Math.ceil(left % 3600 / 60) + 'm' : opened[key] ? 'Claim' : 'Go';
      button('', row, label, async () => {
        if (!opened[key]) { opened[key] = true; render(); return openLink(t.link); }
        opened[key] = false;
        await act('/t/claim', {id: t.id});
      }).disabled = !!left;
    });
    p.insertBefore(card, p.querySelector('button.violet'));
  }
  if (!S.w.admin) return;
  const form = el('div', 'card', p);
  el('b', '', form, '🔁 Add a repeating task (admin)');
  [['title', 'Task title'], ['link', 'Link (https://...)'], ['reward', 'Reward (1 to 100)'], ['hours', 'Claim again every how many hours? (1 to 720)']].forEach(([k, hint]) => {
    const i = el('input', '', form);
    i.placeholder = hint;
    i.value = draft[k];
    i.oninput = () => draft[k] = i.value;
  });
  button('gold', form, 'Add repeating task', async () => {
    try {
      const d = await call('/t/add', draft, true);
      if (d.error) return alertUser(d.error);
      Object.keys(draft).forEach(k => draft[k] = '');
      if (document.activeElement) document.activeElement.blur();
      await refresh();
    } catch (e) { fail(e); }
  });
  list.forEach(t => button('ghost', form, 'Delete: ' + t.title, () => confirmUser('Delete this task?', () => act('/t/delete', {id: t.id}))));
}
const tasksPage = PAGES.tasks;
PAGES.tasks = p => { tasksPage(p); repeatCard(p); };
const refreshBefore = refresh;
refresh = async () => {
  await refreshBefore();
  if (!online) return;
  try { S.r = (await call('/t/list')).tasks; S.rAt = Date.now(); render(); } catch (e) {}
};

// ---------- level popup ----------
const money = m => '$' + (m * USD).toFixed(m * USD < 1 ? 4 : 2);
const goPage = k => { page = k; nav(); render(); scrollTo(0, 0); load(k); refresh(); };
function levelPopup(L) {
  const old = $('lvpop');
  if (old) old.remove();
  const open = L <= levelOf(S.bal), left = Math.max(0, need(L) - S.bal);
  const back = el('div', '', document.body);
  back.id = 'lvpop';
  const shut = () => back.remove();
  back.onclick = e => { if (e.target === back) shut(); };
  const box = el('div', 'pop', back);
  button('x', box, '✕', shut);
  const art = el('div', 'halo', box);
  el('img', '', art).src = 'logo.png';
  el('div', 'num', box, 'LEVEL ' + L);
  el('small', '', box, title(L)).style.display = 'block';
  const tag = el('div', 'tag' + (open ? ' done' : ''), box);
  el('b', '', tag, open ? '✓ Unlocked' : money(left));
  el('small', '', tag, open ? 'You have this level' : 'more to level up');
  const line = (icon, name, note, value, extra) => {
    const r = el('div', 'line', box);
    el('div', 'ic', r, icon);
    const m = el('div', 'm', r);
    el('b', '', m, name);
    el('small', '', m, note);
    const v = el('div', 'v', r);
    el('b', '', v, value);
    if (extra) el('small', '', v, extra);
  };
  line('⚡', 'Mining speed', 'MRH per day', fmt(Math.round(daily(L))), '≈ ' + money(daily(L)));
  line('🪙', 'Required holding', 'To unlock this level', fmt(Math.ceil(need(L))) + ' MRH', '≈ ' + money(need(L)));
  line('👛', 'Your MRH', 'Balance in the app', fmt(S.bal) + ' MRH', '≈ ' + money(S.bal));
  if (!open) line('🔒', 'Need more', 'To reach this level', fmt(Math.ceil(left * 100) / 100) + ' MRH', '≈ ' + money(left));
  const foot = el('div', 'split', box);
  button('ghost', foot, 'Close', shut);
  if (!open) button('gold', foot, 'Earn more MRH ›', () => { shut(); goPage('tasks'); });
}
const levelsPage = PAGES.levels;
PAGES.levels = p => {
  levelsPage(p);
  p.querySelectorAll('.grid .lv').forEach(c => {
    const L = +c.querySelector('small').textContent.replace(/\D/g, '');
    c.style.cursor = 'pointer';
    c.onclick = () => levelPopup(L);
  });
};
el('style', '', document.head, `
#lvpop{position:fixed;inset:0;z-index:15;background:#000c;display:flex;padding:14px;overflow:auto}
#lvpop .pop{position:relative;margin:auto;width:100%;max-width:400px;text-align:center;border:1px solid #c8921f;border-radius:24px;padding:14px;background:radial-gradient(circle at 50% 8%,#17459e,#0a1330 40%,#050811)}
#lvpop .x{position:absolute;right:10px;top:10px;width:36px;height:36px;border-radius:50%;background:#0a1228;border:1px solid #c8921f;color:#ffc93c}
#lvpop .halo{width:130px;height:130px;margin:4px auto 8px;border-radius:50%;border:3px solid #ffc93c;box-shadow:0 0 35px #1ea8ff,inset 0 0 25px #1ea8ff;display:flex;align-items:center;justify-content:center}
#lvpop .halo img{width:100px}
#lvpop .num{font-size:30px;font-weight:900;color:#ffc93c;letter-spacing:3px}
#lvpop .tag{display:inline-block;min-width:190px;margin:8px 0 4px;padding:8px 18px;border-radius:16px;border:2px solid #ffc93c;background:#0b1430}
#lvpop .tag b{display:block;font-size:28px;color:#ffc93c}#lvpop .tag.done b{color:#4ee59a;font-size:22px}#lvpop .tag small{display:block}
#lvpop .line{display:flex;gap:10px;align-items:center;text-align:left;margin-top:8px;padding:9px;border:1px solid #2b417a;border-radius:16px;background:#0a1228}
#lvpop .line .m{flex:1;min-width:0}#lvpop .line .m *,#lvpop .line .v *{display:block}#lvpop .line .v{text-align:right;color:#ffc93c}
`);

// ---------- payout desk ----------
let payInfo = {items: {}, week: [0, 0], total: [0, 0]}, payTab = 'wait';
function copyText(text, btn) {
  try { navigator.clipboard.writeText(text); btn.textContent = '✓ Copied'; } catch (e) { alertUser(text); }
}
function payCard(parent, r) {
  const info = payInfo.items[r.id], waiting = r.status === 'pending';
  const c = el('div', 'pc ' + r.status, parent);
  const top = el('div', 'ph', c);
  el('div', 'av', top, (r.name || '?').charAt(0).toUpperCase());
  const who = el('div', 'who', top);
  el('b', '', who, r.name);
  el('small', '', who, 'ID ' + r.user);
  const sum = el('div', 'sum', top);
  el('b', '', sum, '$' + ((r.amount - FEE) * USD).toFixed(2));
  el('small', '', sum, fmt(r.amount - FEE) + ' MRH');
  const tags = el('div', 'tags', c);
  el('span', 'st', tags, waiting ? '⏳ Waiting' : r.status === 'paid' ? '✓ Paid' : '✕ Rejected');
  el('span', '', tags, r.day);
  if (info) {
    if (info.days !== null) el('span', '', tags, info.days + ' days old');
    el('span', '', tags, info.friends + ' friends');
    el('span', '', tags, info.paid + ' paid before');
    if (info.same.length) el('div', 'warn', c, '⚠️ This wallet is also used by: ' + info.same.join(', '));
  }
  const wallet = el('div', 'wl', c);
  el('code', '', wallet, r.wallet);
  if (waiting) {
    const copy = button('', wallet, 'Copy', () => copyText(r.wallet, copy));
  }
  return c;
}
function proofBox(c, id, hint) {
  const i = el('input', '', c);
  i.placeholder = hint;
  i.value = proofs[id] || '';
  i.oninput = () => proofs[id] = i.value;
  return i;
}
PAGES.payouts = p => {
  const w = S.w;
  if (!w.pending) return void el('div', 'card', p, 'Loading...');
  el('div', 'desk-title', p, 'Payout Desk');
  const stats = el('div', 'stats', p);
  const stat = (name, value, note) => {
    const s = el('div', '', stats);
    el('small', '', s, name);
    el('b', '', s, value);
    el('em', '', s, note);
  };
  stat('Waiting', w.pending.length, '$' + w.pending.reduce((t, r) => t + (r.amount - FEE) * USD, 0).toFixed(2) + ' to send');
  stat('Last 7 days', '$' + payInfo.week[1].toFixed(2), payInfo.week[0] + ' payments');
  stat('All time', '$' + payInfo.total[1].toFixed(2), payInfo.total[0] + ' payments');
  stat('Wallet user', fmt(w.kept), 'MRH kept');
  const save = button('ghost', p, '💾 Send me a database backup', async () => {
    save.disabled = true;
    try {
      const d = await call('/q/backup', null, true);
      alertUser(d.error || 'Backup sent to your chat with the bot.');
    } catch (e) { fail(e); }
    save.disabled = false;
  });
  const tabs = el('div', 'tabs', p);
  tabs.style.marginTop = '10px';
  [['wait', 'Waiting (' + w.pending.length + ')'], ['done', 'History']].forEach(([k, name]) =>
    button(payTab === k ? 'on' : '', tabs, name, () => { payTab = k; render(); }));
  if (payTab === 'wait') {
    if (!w.pending.length) el('div', 'pc empty', p, '✨ All clear. Nobody is waiting to be paid.');
    w.pending.forEach(r => {
      const c = payCard(p, r), info = payInfo.items[r.id];
      const proof = proofBox(c, r.id, 'Paste the Tonviewer link after you pay');
      const two = el('div', 'split', c);
      button('gold', two, 'Mark paid', () => confirmUser(
        info && info.same.length ? 'Warning: another account uses this wallet. Mark as paid?' : 'Post this proof to the channel?',
        () => act('/r/paid', {id: r.id, tx: proof.value})));
      button('ghost', two, 'Reject', () => confirmUser('Reject and give the MRH back?', () => act('/r/reject', {id: r.id})));
    });
  } else {
    if (!w.history.length) el('div', 'pc empty', p, 'No history yet.');
    w.history.forEach(r => {
      const c = payCard(p, r);
      if (posts.sent.includes(r.id)) return void el('small', 'mid', c, '✓ Sent to the channel');
      const link = r.status === 'paid' && !posts.proof.includes(r.id) ? proofBox(c, r.id, 'Paste the Tonviewer link of this payment') : null;
      button('gold', c, '🔁 Send to channel again', () => act('/r/retry', link ? {id: r.id, tx: link.value} : {id: r.id}));
    });
  }
};
const loadBefore = load;
load = async k => {
  await loadBefore(k);
  if (k !== 'payouts' || !online) return;
  try { payInfo = await call('/q/info'); render(); } catch (e) {}
};
// ask once to let the bot send "paid" or "rejected" messages
const actBefore = act;
act = async (path, args) => {
  if (path === '/w/request' && tg && tg.requestWriteAccess && !user.allows_write_to_pm) {
    await new Promise(done => {
      try { tg.requestWriteAccess(done); } catch (e) { done(); }
      setTimeout(done, 15000);
    });
  }
  return actBefore(path, args);
};
// weak internet: if nothing has loaded yet, try again by itself
let reloads = 0;
const refreshWeak = refresh;
refresh = async () => {
  await refreshWeak();
  if (online && !loaded && reloads < 5) { reloads++; setTimeout(() => refresh(), 6000); }
};
el('style', '', document.head, `
.desk-title{text-align:center;font-family:Georgia,serif;font-size:24px;color:#f3d27a;letter-spacing:2px;margin:2px 0 10px;border-bottom:1px solid #6b561f;padding-bottom:8px}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.stats div{background:linear-gradient(160deg,#141b30,#090c16);border:1px solid #6b561f;border-radius:14px;padding:10px;text-align:center}
.stats b{display:block;font-family:Georgia,serif;font-size:22px;color:#f3d27a}.stats em{display:block;font-style:normal;font-size:11px;color:#8f9bbb}
.pc{background:linear-gradient(165deg,#131a2e,#080b14);border:1px solid #6b561f;border-radius:18px;padding:14px;margin-bottom:12px;box-shadow:0 6px 18px #0008}
.pc.empty{text-align:center;color:#aab6d6}
.ph{display:flex;gap:10px;align-items:center}
.av{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid #f3d27a;display:flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-size:19px;color:#f3d27a}
.who{flex:1;min-width:0;overflow-wrap:anywhere}.who b,.who small,.sum b,.sum small{display:block}
.sum{text-align:right}.sum b{font-family:Georgia,serif;font-size:24px;color:#f3d27a}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.tags span{font-size:11px;color:#c3cce6;border:1px solid #2c3654;border-radius:20px;padding:3px 9px}
.pc.pending .st{color:#ffd45e;border-color:#ffd45e}.pc.paid .st{color:#5fe0a0;border-color:#2f8a63}.pc.rejected .st{color:#ff8a8a;border-color:#8a3a45}
.warn{background:#3a1016;border:1px solid #c0485a;color:#ffc2c9;border-radius:12px;padding:9px;font-size:12px;margin-bottom:10px}
.wl{display:flex;gap:8px;align-items:center;background:#05070e;border-radius:12px;padding:10px}
.wl code{flex:1;min-width:0;font-size:12px;color:#c3cce6;overflow-wrap:anywhere;user-select:all}
.wl button{flex:none;background:none;border:1px solid #6b561f;color:#f3d27a;border-radius:10px;padding:7px 10px;font-size:12px}
`);

// ---------- sponsored ad task ----------
let watching = false;
const loadSponsor = () => online && call('/m/state').then(d => { S.sp = d; render(); }).catch(() => {});
function sponsorCard(p) {
  const d = S.sp;
  if (!d) return;
  const card = el('div', 'card', p);
  const row = el('div', 'task', card);
  el('div', 'ic', row, '📺');
  const m = el('div', 'm', row);
  el('b', '', m, 'Watch a sponsored ad');
  el('small', 'y', m, '+' + d.reward + ' MRH ');
  el('small', '', m, d.done + ' of ' + d.limit + ' today');
  button('', row, watching ? '⏳' : d.done >= d.limit ? '✓' : 'Watch', watchAd).disabled = watching || d.done >= d.limit;
  p.insertBefore(card, p.querySelector('button.violet'));
}
async function watchAd() {
  if (watching) return;
  if (!window.show_12584344) return alertUser('The ad is not ready. Close the app and open it again.');
  watching = true;
  render();
  try {
    const d = await call('/m/start', null, true);
    if (d.error) alertUser(d.error);
    else {
      const seen = await window.show_12584344({ymid: d.ymid, requestVar: 'task'});
      if (seen && seen.reward_event_type === 'non_valued') alertUser('This ad did not count. Please try another one.');
      else for (let i = 0; i < 5; i++) {   // the confirmation can take a few seconds
        S.sp = await call('/m/state');
        if (S.sp.done > d.done) { balance(await call('/api/me')); break; }
        if (i === 4) alertUser('Your MRH will be added when the ad is confirmed.');
        else await new Promise(next => setTimeout(next, 2000));
      }
    }
  } catch (e) { alertUser('No ad to show right now. Try again later.'); }
  watching = false;
  render();
}
const tasksBeforeAd = PAGES.tasks;
PAGES.tasks = p => { tasksBeforeAd(p); sponsorCard(p); };
const refreshBeforeAd = refresh;
refresh = async () => { await refreshBeforeAd(); await loadSponsor(); };

// ---------- level up and level down popup ----------
function levelNews(L, up) {
  const back = el('div', '', document.body);
  back.id = 'lvpop';
  const box = el('div', 'pop', back);
  const art = el('div', 'halo', box);
  el('img', '', art).src = 'logo.png';
  el('div', 'num', box, up ? 'LEVEL UP!' : 'LEVEL DOWN');
  const tag = el('div', 'tag', box);
  el('b', '', tag, 'Level ' + L);
  el('small', '', tag, title(L));
  el('small', '', box, up ? 'Your balance grew. Keep mining!'
    : 'Your balance went down, for example after a withdrawal. Mine to climb back.').style.cssText = 'display:block;margin:6px 0';
  el('small', '', box, 'Mining speed now: ' + fmt(Math.round(daily(L))) + ' MRH a day').style.display = 'block';
  const foot = el('div', 'split', box);
  button('ghost', foot, 'See levels', () => { back.remove(); goPage('levels'); });
  button('gold', foot, 'Continue', () => back.remove());
}
function checkLevel() {
  // only with a real balance, and never on top of the welcome screen, tour or another popup
  if (!loaded || !window.mrhReady || $('tour').style.display === 'flex' || $('lvpop')) return;
  const L = levelOf(S.bal), key = 'mrh_level_' + UID, before = +store(key);
  if (L === before) return;
  store(key, String(L));
  if (before) levelNews(L, L > before);
}
setInterval(checkLevel, 1000);

// ---------- admin: who watched the sponsored ad ----------
let adListOpen = false, adList = null;
async function loadAdList() {
  adList = null;
  render();
  try { adList = await call('/al/list'); } catch (e) { adListOpen = false; fail(e); }
  render();
}
function adListCard(p) {
  if (!S.w.admin) return;
  const card = el('div', 'card', p);
  button('gold', card, adListOpen ? 'Hide ad watchers' : '📋 See who watched ads', () => {
    adListOpen = !adListOpen;
    if (adListOpen) loadAdList(); else render();
  }).style.width = '100%';
  if (adListOpen && !adList) el('p', '', card, 'Loading…');
  if (adListOpen && adList) {
    [['Today', adList.today], ['All time (completed)', adList.all]].forEach(([title, list]) => {
      el('b', '', card, title + ': ' + list.length + (list.length === 1 ? ' person' : ' people')).style.cssText = 'display:block;margin-top:14px';
      list.forEach(r => {
        const item = el('div', '', card);
        item.style.cssText = 'padding:8px 0;border-bottom:1px solid #223163;user-select:text;word-break:break-word';
        el('b', '', item, (r.name || 'No name') + (r.username ? ' @' + r.username : ' (no username yet)'));
        el('small', '', item, 'ID ' + r.id).style.display = 'block';
        el('small', 'y', item, title === 'Today' ? 'Clicked ' + r.clicked + ' · Completed ' + r.done : 'Completed ' + r.done).style.display = 'block';
      });
    });
    button('gold', card, '🔄 Refresh', loadAdList).style.marginTop = '12px';
  }
  p.insertBefore(card, p.querySelector('button.violet'));
}
const tasksBeforeAdList = PAGES.tasks;
PAGES.tasks = p => { tasksBeforeAdList(p); adListCard(p); };
nav(); render(); refresh();
// the tour plays once, after the welcome picture
if (!store('mrh_tour_' + UID)) {
  const wait = setInterval(() => { if (window.mrhReady) { clearInterval(wait); tour(1); } }, 200);
}

function startWallet() {
  if (!window.TON_CONNECT_UI) return;
  tc = new TON_CONNECT_UI.TonConnectUI({
    manifestUrl: 'https://balogunemma090-png.github.io/mrh/tonconnect-manifest.json',
    actionsConfiguration: {twaReturnUrl: 'https://t.me/MRHMiningBot'}
  });
  tc.onStatusChange(async w => {
    linked = !!w;
    if (w && online) {
      try { await call('/api/wallet', {a: TON_CONNECT_UI.toUserFriendlyAddress(w.account.address)}, true); S.w = await call('/w/list'); }
      catch (e) { fail(e); }
    }
    if (page === 'profile') render();
  });
}
const walletTool = document.createElement('script');
walletTool.src = 'https://unpkg.com/@tonconnect/ui@latest/dist/tonconnect-ui.min.js';
walletTool.onload = startWallet;
document.head.appendChild(walletTool);
})();
