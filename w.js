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
  const card = make('div', '', 'card', $('profile'));
  make('b', '💸 Withdraw MRH', '', card);
  make('div', 'Minimum 500 · Fee 70. MRH has not launched and has no cash value. A request is recorded for review and payment is not guaranteed.', 'check', card);
  const input = make('input', '', 'check', card);
  input.type = 'number';
  input.placeholder = 'Amount (500 or more)';
  input.style.cssText = 'width:100%;border:0;color:#fff';
  const send = make('button', 'Request withdrawal', 'btn', card);
  const history = make('div', '', '', card);
  const panel = document.createElement('div');
  $('profile').prepend(panel);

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

  function show(d) {
    history.textContent = '';
    d.mine.forEach(r => make('div', `${r.day}: ${r.amount} MRH (you get ${r.amount - 70}) · ${r.status}`, 'check', history));
    panel.textContent = '';
    if (!d.admin) return;
    const box = make('div', `📤 Withdrawal requests: ${d.pending.length}`, 'card', panel);
    make("div", "💼 Returned to you from paid withdrawals: " + d.kept + " MRH", "check", box);
    d.pending.forEach(r => {
      const item = make('div', `${r.name} (${r.user}) · ${r.day} · send ${r.amount - 70} MRH`, 'check', box);
      const address = make('div', r.wallet, '', item);
      address.style.cssText = 'word-break:break-all;user-select:all;margin-top:6px';
      make('button', 'Mark paid', 'btn', item).onclick = () =>
        tg.showConfirm('Have you really sent it?', yes => yes && w('paid', {id: r.id}, 'POST'));
      make('button', 'Reject and refund', 'btn', item).onclick = () =>
        tg.showConfirm('Reject this request?', yes => yes && w('reject', {id: r.id}, 'POST'));
    });
  }

  send.onclick = () => w('request', {amount: parseInt(input.value) || 0}, 'POST');
  document.querySelector('nav button[data-p=profile]').addEventListener('click', () => w('list'));
})();
