(() => {
  if (!online) return;
  const make = (tag, text, cls, parent) => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.appendChild(e);
    return e;
  };
  $('wd').parentElement.style.display = 'none';
  $('pass').parentElement.style.display = 'none';

  const passCard = make('div', '', 'card', $('profile'));
  make('b', '🎫 MRH Pass', '', passCard);
  const walletRow = make('div', '', 'check', passCard);
  const ageRow = make('div', '', 'check', passCard);
  const passRow = make('div', '', 'check', passCard);
  const activate = make('button', 'Activate pass', 'btn', passCard);

  const card = make('div', '', 'card', $('profile'));
  make('b', '💸 Withdraw MRH', '', card);
  make('div', 'Minimum 500 · Fee 70', 'check', card);
  const input = make('input', '', 'check', card);
  input.type = 'number';
  input.placeholder = 'Amount (500 or more)';
  input.style.cssText = 'width:100%;border:0;color:#fff';
  const send = make('button', 'Request withdrawal', 'btn', card);
  const history = make('div', '', '', card);
  let panel, busy = false;

  async function w(action, args = {}, method = 'GET') {
    try {
      const res = await fetch('https://230emma.pythonanywhere.com/w/' + action + '?' + new URLSearchParams(args),
        {method, headers: {'X-Init-Data': tg.initData}});
      if (!res.ok) throw new Error('Server error ' + res.status);
      const d = await res.json();
      if (d.error) tg.showAlert(d.error);
      show(d);
      if (method === 'POST') api('me');
    } catch (e) {
      tg.showAlert(e.message);
    }
  }

  function adminTab() {
    const section = document.createElement('section');
    section.id = 'adm';
    document.body.insertBefore(section, document.querySelector('nav'));
    const tab = make('button', '', '', document.querySelector('nav'));
    tab.dataset.p = 'adm';
    make('i', '📤', '', tab);
    tab.appendChild(document.createTextNode('Payouts'));
    tab.onclick = () => {
      document.querySelectorAll('nav button, section').forEach(x => x.classList.remove('on'));
      tab.classList.add('on');
      section.classList.add('on');
      w('list');
    };
    return section;
  }

  function request(r, box) {
    const item = make('div', `${r.name} (${r.user}) · ${r.day} · send ${r.amount - 70} MRH`, 'check', box);
    const address = make('div', r.wallet, '', item);
    address.style.cssText = 'word-break:break-all;user-select:all;margin-top:6px';
    return item;
  }

  let last;
  const oldPass = showPass;
  showPass = () => { oldPass(); if (last) show(last); };

  function show(d) {
    last = d;
    if (!busy) {
      walletRow.textContent = (linked ? '✅' : '⬜') + ' Wallet connected';
      ageRow.textContent = d.days_left ? `🕒 Account 7 days old: ${d.days_left} day(s) left` : '✅ Account at least 7 days old';
      passRow.textContent = d.passed ? '✅ Pass fully active' : '⬜ Pass not active';
      activate.textContent = d.passed ? 'Pass active' : d.days_left ? `Available in ${d.days_left} day(s)` : linked ? 'Activate pass' : 'Connect wallet first';
      activate.disabled = d.passed || d.days_left > 0 || !linked;
    }
    send.disabled = !d.passed || !linked;
    send.textContent = !d.passed ? 'Activate your pass first' : linked ? 'Request withdrawal' : 'Connect wallet first';
    history.textContent = '';
    d.mine.forEach(r => make('div', `${r.day}: ${r.amount} MRH (you get ${r.amount - 70}) · ${r.status}`, 'check', history));
    if (!d.admin) return;
    panel = panel || adminTab();
    panel.textContent = '';
    const box = make('div', `📤 Waiting to be paid: ${d.pending.length}`, 'card', panel);
    d.pending.forEach(r => {
      const item = request(r, box);
      make('button', 'Mark paid', 'btn', item).onclick = () =>
        tg.showConfirm('Have you really sent it?', yes => yes && w('paid', {id: r.id}, 'POST'));
      make('button', 'Reject and refund', 'btn', item).onclick = () =>
        tg.showConfirm('Reject this request?', yes => yes && w('reject', {id: r.id}, 'POST'));
    });
    const done = make('div', `📜 History · returned to you: ${d.kept} MRH`, 'card', panel);
    d.history.forEach(r => make('div', r.status.toUpperCase(), '', request(r, done)));
  }

  activate.onclick = () => {
    busy = true;
    activate.disabled = true;
    activate.textContent = '⏳ Checking...';
    setTimeout(() => { busy = false; w('pass', {}, 'POST'); }, 3000);
  };
  send.onclick = () => w('request', {amount: parseInt(input.value) || 0}, 'POST');
  document.querySelector('nav button[data-p=profile]').addEventListener('click', () => w('list'));
  w('list');
})();
