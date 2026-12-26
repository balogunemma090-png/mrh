(() => {
  const user = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
body{background:radial-gradient(ellipse at 50% 45%,#0b2a6b 0,#050a18 55%,#02040a 100%) fixed;padding:12px 12px 100px}
body>header{display:none}
.card{background:linear-gradient(160deg,#0d1730,#060a14);border:1.5px solid #c8921f;box-shadow:0 0 14px #1e7bff55,inset 0 0 18px #1e7bff22}
small{color:#b9c3dd}
.big{color:#ffc93c}
.btn,#claim{background:linear-gradient(#ffe27a,#f2a40c);color:#231700;border:1px solid #fff0ae;box-shadow:0 4px 0 #8a5a00}
.check{background:#0b1a3a;border:1px solid #23407f}
.bar{background:#0a1228;border:1px solid #23407f}.bar div{background:linear-gradient(90deg,#1ea8ff,#7fe0ff)}
.badge{background:linear-gradient(#141d36,#05070f);border:3px solid #e2a62a;box-shadow:0 0 30px #1e7bff99}
.badge b{color:#ffc93c}
nav{background:#05080f;border:1.5px solid #c8921f;box-shadow:0 0 16px #1e7bff66}
nav button{color:#e8eaf2;font-size:11px;min-width:0}
nav button i{background:none;width:auto}
nav button.on{color:#fff;background:linear-gradient(#0f4fd0,#06183f);border-radius:14px;box-shadow:0 0 12px #1ea8ff}
nav button.on i{background:none;box-shadow:none;transform:none}
#top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
#brand{display:flex;align-items:center;gap:8px}#brand img{width:46px}
#brand b{display:block;font:800 22px Georgia,serif;color:#ffc93c;white-space:nowrap}#brand b span{color:#fff}
#brand small{color:#ffd977;font-style:italic;font-size:11px}
#who{background:#070d1f;border:1.5px solid #c8921f;border-radius:99px;color:#fff;padding:9px 14px;font-weight:700;max-width:38%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#shift>small:first-child{display:inline-block;border:1px solid #c8921f;border-radius:99px;padding:4px 14px;color:#fff;font-weight:800}
#shift .row{margin-top:6px}
#amt{display:flex;align-items:center;gap:8px;font-size:28px;font-variant-numeric:tabular-nums}
#amt img{width:54px;height:54px;object-fit:contain}
#shift #claim{margin:0;width:auto;font-size:17px;background:linear-gradient(#ffe27a,#f2a40c);color:#231700}
#trackrow{display:flex;align-items:center;gap:8px}#trackrow .bar{flex:1}#trackrow img{width:54px;mix-blend-mode:screen}
#balcard{display:flex;align-items:center;gap:10px}#balcard img{width:84px;mix-blend-mode:screen}
#balcard>div{flex:1}#balcard .big{font-size:28px}
#scene{position:relative;margin:0 -12px}#scene img{width:100%;display:block;mix-blend-mode:screen}
#scene #level{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);font:800 17vw Georgia,serif;color:#ffc93c;text-shadow:0 3px 0 #8a5a00,0 0 16px #ffb30088}
#friends>.card{display:none}
.hero{display:flex;flex-direction:column;align-items:center;gap:4px;margin-bottom:12px}
.ava{width:104px;height:104px;border-radius:50%;border:4px solid #ffc93c;box-shadow:0 0 28px #1ea8ff;object-fit:cover;background:#0b1a3a}
.lvtag{margin-top:-18px;position:relative;background:#ffc93c;color:#231700;font-weight:800;border-radius:99px;padding:3px 14px}
.hero h2{font-size:26px}.hero .user{color:#6cc4ff}.hero .rk{color:#9dff8a;font-weight:700}
.pno{border:1px solid #c8921f;border-radius:99px;padding:4px 14px;color:#ffd977;font-weight:700;font-size:13px}
.stats{display:flex;padding:14px 4px}.stats div{flex:1}.stats b{display:block;font-size:19px}.stats small{font-size:11px}
.crew{background:linear-gradient(145deg,#1a2c66,#07102a);text-align:left}
.crew h3{color:#ffc93c;font-size:22px;margin-bottom:8px}
.crew .check{font-weight:700}
.crew .link{word-break:break-all;user-select:all;font-weight:400;font-size:13px}
.two{display:flex;gap:8px}.two .btn{flex:1}
.person{display:flex;align-items:center;gap:10px;text-align:left}.person img{width:46px}.person .g{flex:1;min-width:0;overflow-wrap:anywhere}
.tag{font-size:11px;border-radius:99px;padding:4px 9px;background:#1b2440;color:#aab3cc;white-space:nowrap}.tag.ok{background:#0f5a39;color:#8dffbf}
.head{margin:16px 4px 8px;font-size:19px}
.set{display:flex;justify-content:space-between;align-items:center;text-align:left}
.set select,.set button{background:#0b1a3a;color:#fff;border:1px solid #c8921f;border-radius:10px;padding:8px 12px}
#tour{display:none;position:fixed;inset:0;z-index:20;background:#000d;align-items:center;justify-content:center;padding:24px}
#tour .card{width:100%}
</style>`);

  const L10N = {
    en: {home:'Mine',levels:'Level',tasks:'Tasks',friends:'Friends',rank:'Rank',profile:'Wallet',balance:'Balance',
      crewTitle:'Build your crew!',per:'+20 MRH for each friend with a verified pass',invite:'Invite friends',copy:'Copy link',copied:'Link copied',
      bonus:'Hiring bonus',qualified:'qualified',claimed:'claimed',claim:'Claim',crew:'My Crew',none:'No friends yet. Share your link.',
      verified:'Verified pass',nopass:'No pass',level:'Level',recruits:'Recruits',days:'Days',settings:'Settings',language:'Language',
      replay:'Replay the tour',play:'Play',next:'Next',done:'Done',
      t1:'Mine: press Start, then come back after 24 hours to Claim.',t2:'Level: hold more MRH to move up and mine more each day.',
      t3:'Friends: share your link. Earn the bonus when a friend gets a verified pass.',t4:'Wallet: connect your TON wallet and activate your pass when your account is 7 days old.'},
    pcm: {home:'Mine',levels:'Level',tasks:'Tasks',friends:'Friends',rank:'Rank',profile:'Wallet',balance:'Balance',
      crewTitle:'Build your crew!',per:'+20 MRH for each friend wey get verified pass',invite:'Invite friends',copy:'Copy link',copied:'Link don copy',
      bonus:'Hiring bonus',qualified:'don qualify',claimed:'don claim',claim:'Claim',crew:'My Crew',none:'You never get friend. Share your link.',
      verified:'Verified pass',nopass:'No pass',level:'Level',recruits:'Recruits',days:'Days',settings:'Settings',language:'Language',
      replay:'Show me round again',play:'Start',next:'Next',done:'I don see am',
      t1:'Mine: press Start, come back after 24 hours make you Claim.',t2:'Level: hold more MRH make you climb and mine pass every day.',
      t3:'Friends: share your link. You get bonus when your friend get verified pass.',t4:'Wallet: connect your TON wallet, activate pass when your account don reach 7 days.'},
    fr: {home:'Miner',levels:'Niveau',tasks:'Tâches',friends:'Amis',rank:'Rang',profile:'Wallet',balance:'Solde',
      crewTitle:'Formez votre équipe !',per:'+20 MRH par ami avec un pass vérifié',invite:'Inviter des amis',copy:'Copier le lien',copied:'Lien copié',
      bonus:'Prime de recrutement',qualified:'qualifiés',claimed:'réclamés',claim:'Réclamer',crew:'Mon équipe',none:'Aucun ami pour le moment. Partagez votre lien.',
      verified:'Pass vérifié',nopass:'Sans pass',level:'Niveau',recruits:'Recrues',days:'Jours',settings:'Réglages',language:'Langue',
      replay:'Revoir la visite',play:'Voir',next:'Suivant',done:'Terminé',
      t1:'Miner : appuyez sur Start, puis revenez après 24 heures pour réclamer.',t2:'Niveau : gardez plus de MRH pour monter et miner plus chaque jour.',
      t3:'Amis : partagez votre lien. Vous gagnez la prime quand un ami a un pass vérifié.',t4:'Portefeuille : connectez votre portefeuille TON et activez votre pass après 7 jours.'}
  };
  let lang = 'en';
  try { lang = localStorage.getItem('mrh_lang') || 'en'; } catch (e) {}
  if (!L10N[lang]) lang = 'en';
  const t = k => L10N[lang][k];

  // Menu icons
  const ICONS = {
    home: '<path d="M14 4l6 6M17 7L5 19M13 5c-3-2-7-2-9 0 4 0 7 1 9 3M19 11c2 3 2 7 0 9 0-4-1-7-3-9"/>',
    levels: '<path d="M4 20h16M6 20v-5M12 20v-9M18 20V5M14 8l4-4 4 4"/>',
    tasks: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.500 12l2 2 4-4M9 17h6"/>',
    friends: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 010 6.500M18 14c2.500.8 3.500 3 3.500 6"/>',
    rank: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8M10 17h4v3h-4z"/>',
    profile: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M6 6l10-3v3M15 13h6"/>',
    payouts: '<path d="M12 15V3M7 8l5-5 5 5M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5"/>'
  };
  window.mrhIcon = n => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
  document.querySelectorAll('nav button[data-p]').forEach(b => {
    if (ICONS[b.dataset.p]) b.querySelector('i').innerHTML = window.mrhIcon(b.dataset.p);
  });
  document.head.insertAdjacentHTML('beforeend', '<style>nav button i{display:flex;align-items:center;justify-content:center;height:30px;line-height:0;margin:0 0 4px}nav button{color:#9fb0d0}nav button.on{color:#ffc93c}</style>');

  // Header
  const top = el('div', '');
  top.id = 'top';
  top.innerHTML = '<div id="brand"><img src="logo.png" alt=""><div><b>MRH <span>Mining</span></b><small>Mine • Earn • Grow</small></div></div>';
  const who = el('button', '', top, '👤 ' + (user.first_name || 'Guest'));
  who.id = 'who';
  document.body.prepend(top);

  // Main page: balance card and level emblem, without the old ones
  const home = $('home');
  home.querySelectorAll(':scope > .badge, :scope > .card:not(#shift)').forEach(x => x.style.display = 'none');
  const bar = $('fill').parentElement, track = el('div', '');
  track.id = 'trackrow';
  bar.before(track);
  track.appendChild(bar);
  el('img', '', track).src = 'cart.jpg';
  const balCard = el('div', 'card', home);
  balCard.id = 'balcard';
  el('img', '', balCard).src = 'coins.jpg';
  const mid = el('div', '', balCard);
  const balTitle = el('small', '', mid);
  const amount = el('div', 'big', mid);
  amount.append($('bal'), ' MRH');
  const scene = el('div', '', home);
  scene.id = 'scene';
  el('img', '', scene).src = 'scene.jpg';
  scene.appendChild($('level'));

  // Profile page (opened by the Friends tab and by your name)
  const page = el('div', '', $('friends'));
  let info = {passed: false, days: 0, passno: 0, qualified: 0, claimed: 0, waiting: 0, crew: []};
  let error = '';

  function profile() {
    page.textContent = '';
    const hero = el('div', 'hero', page);
    const ava = el('img', 'ava', hero);
    ava.onerror = () => { ava.onerror = null; ava.src = 'logo.png'; };
    ava.src = user.photo_url || 'logo.png';
    el('div', 'lvtag', hero, 'Lv ' + level());
    el('h2', '', hero, (user.first_name || 'Guest') + (info.passed ? ' ✅' : ''));
    if (user.username) el('div', 'user', hero, '@' + user.username);
    el('div', 'rk', hero, rank(level()));
    if (info.passed) el('div', 'pno', hero, '🎫 MRH Pass #' + info.passno);

    const stats = el('div', 'card stats', page);
    [[fmt(data.bal), 'MRH'], [level(), t('level')], [info.crew.length, t('recruits')], [info.days, t('days')]].forEach(([v, k]) => {
      const d = el('div', '', stats);
      el('b', '', d, v);
      el('small', '', d, k);
    });
    if (error) el('div', 'card', page, error);

    const crew = el('div', 'card crew', page);
    el('h3', '', crew, '👥 ' + t('crewTitle'));
    el('div', 'check', crew, '🎁 ' + t('per'));
    el('div', 'check link', crew, data.id ? refLink() : '…');
    const two = el('div', 'two', crew);
    el('button', 'btn', two, t('invite')).onclick = () => $('invite').click();
    el('button', 'btn', two, t('copy')).onclick = () => {
      if (data.id && navigator.clipboard) navigator.clipboard.writeText(refLink()).then(() => tg.showAlert(t('copied'))).catch(() => {});
    };

    const bonus = el('div', 'card', page);
    el('b', '', bonus, '💰 ' + t('bonus'));
    el('div', '', bonus, `${info.qualified} ${t('qualified')} · ${info.claimed} ${t('claimed')}`);
    el('div', 'big', bonus, fmt(info.waiting) + ' MRH');
    const claim = el('button', 'btn', bonus, t('claim'));
    claim.disabled = !info.waiting;
    claim.onclick = () => { claim.disabled = true; load('claim', 'POST'); };

    el('h3', 'head', page, `👷 ${t('crew')} (${info.crew.length})`);
    if (!info.crew.length) el('div', 'card', page, t('none'));
    info.crew.forEach(f => {
      const row = el('div', 'card person', page);
      el('img', '', row).src = 'logo.png';
      const g = el('div', 'g', row);
      el('b', '', g, f.name);
      el('div', '', g, `${t('level')} ${f.level}`);
      el('span', f.passed ? 'tag ok' : 'tag', row, f.passed ? '✅ ' + t('verified') : t('nopass'));
    });

    el('h3', 'head', page, '⚙️ ' + t('settings'));
    const one = el('div', 'card set', page);
    el('span', '', one, '🌍 ' + t('language'));
    const select = el('select', '', one);
    [['en', 'English'], ['pcm', 'Pidgin'], ['fr', 'Français']].forEach(([v, n]) => el('option', '', select, n).value = v);
    select.value = lang;
    select.onchange = () => {
      lang = select.value;
      try { localStorage.setItem('mrh_lang', lang); } catch (e) {}
      words(); profile();
    };
    const two2 = el('div', 'card set', page);
    el('span', '', two2, '🗺️ ' + t('replay'));
    el('button', '', two2, t('play')).onclick = () => tour(1);
  }

  const tourBox = el('div', '', document.body);
  tourBox.id = 'tour';
  function tour(n) {
    tourBox.textContent = '';
    if (n > 4) return tourBox.style.display = 'none';
    tourBox.style.display = 'flex';
    const c = el('div', 'card', tourBox);
    el('img', 'ava', c).src = 'logo.png';
    el('p', '', c, t('t' + n));
    el('small', '', c, n + ' / 4');
    el('button', 'btn', c, t(n < 4 ? 'next' : 'done')).onclick = () => tour(n + 1);
  }

  function words() {
    document.querySelectorAll('nav button[data-p]').forEach(b => {
      if (L10N[lang][b.dataset.p]) b.lastChild.textContent = t(b.dataset.p);
    });
    balTitle.textContent = t('balance');
  }

  async function load(action = 'me', method = 'GET') {
    if (!online) return profile();
    try {
      const res = await fetch('https://230emma.pythonanywhere.com/p/' + action,
        {method, headers: {'X-Init-Data': tg.initData}});
      if (!res.ok) throw new Error(res.status);
      info = await res.json();
      error = '';
      if (method === 'POST') await api('me');
    } catch (e) {
      error = 'Could not load your crew (' + e.message + ')';
    }
    profile();
  }

  const open = () => {
    document.querySelectorAll('nav button, section').forEach(x => x.classList.remove('on'));
    document.querySelector('nav button[data-p=friends]').classList.add('on');
    $('friends').classList.add('on');
    scrollTo(0, 0);
    profile(); load();
  };
  who.onclick = open;
  document.querySelector('nav button[data-p=friends]').addEventListener('click', open);
  words(); load();
})();
