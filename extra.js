(() => {
  if (!online) return;
  const make = (tag, text, cls, parent) => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.appendChild(e);
    return e;
  };
  const box = id => make('div', '', '', $(id));
  const board = box('rank'), list = box('tasks'), panel = box('profile');
  $('rank').firstElementChild.textContent = '🏆 Top miners';
  const opened = {};
  async function x(action, args = {}, method = 'GET') {
    const res = await fetch('https://230emma.pythonanywhere.com/x/' + action + '?' + new URLSearchParams(args),
      {method, headers: {'X-Init-Data': tg.initData}});
    if (!res.ok) throw new Error('Server error ' + res.status);
    const d = await res.json();
    if (d.error) tg.showAlert(d.error);
    return d;
  }
  const fail = e => tg.showAlert(e.message);

  function showTasks(tasks) {
    list.textContent = '';
    tasks.forEach(t => {
      const card = make('div', `${t.title}: +${t.reward} MRH`, 'card', list);
      const b = make('button', t.done ? 'Done ✅' : opened[t.id] ? 'Claim' : 'Open', 'btn', card);
      b.disabled = t.done;
      b.onclick = () => {
        if (!opened[t.id]) {
          opened[t.id] = true;
          b.textContent = 'Claim';
          return t.link.startsWith('https://t.me/') ? tg.openTelegramLink(t.link) : tg.openLink(t.link);
        }
        x('claim', {id: t.id}, 'POST').then(d => { showTasks(d.tasks); api('me'); }).catch(fail);
      };
    });
  }

  function showBoard(d) {
    board.textContent = '';
    d.top.forEach((u, i) => {
      const row = make('div', '', 'card row', board);
      make('span', `${i + 1}. ${u.name}`, '', row);
      make('b', u.bal.toFixed(2) + ' MRH', '', row);
    });
  }

  let banned = [], admin;
  async function manage(action, id) {
    try {
      const res = await fetch('https://230emma.pythonanywhere.com/a/' + action + (id ? '?id=' + id : ''),
        {method: id ? 'POST' : 'GET', headers: {'X-Init-Data': tg.initData}});
      if (!res.ok) throw new Error('Server error ' + res.status);
      banned = (await res.json()).banned;
      if (id) x('admin').then(showAdmin).catch(fail);
      else if (admin) showAdmin(admin);
    } catch (e) { fail(e); }
  }

  function showAdmin(d) {
    admin = d;
    panel.textContent = '';
    const form = make('div', `🛠️ Admin · ${d.count} users`, 'card', panel);
    const field = hint => {
      const i = make('input', '', 'check', form);
      i.placeholder = hint;
      i.style.cssText = 'width:100%;border:0;color:#fff';
      return i;
    };
    const title = field('Task title'), link = field('Link (https://...)'), reward = field('Reward (1 to 100)');
    make('button', 'Add task', 'btn', form).onclick = () =>
      x('add', {title: title.value, link: link.value, reward: reward.value}, 'POST')
        .then(r => { if (!r.error) { showAdmin(r); showTasks(r.tasks); } }).catch(fail);
    d.tasks.forEach(t => {
      make('button', 'Delete: ' + t.title, 'btn', form).onclick = () =>
        x('delete', {id: t.id}, 'POST').then(r => { showAdmin(r); showTasks(r.tasks); }).catch(fail);
    });
    d.users.forEach(u => {
      const card = make('div', `${u.name} · ${u.bal.toFixed(2)} MRH · ${u.invites} invites`, 'card', panel);
      const w = make('div', u.wallet || 'No wallet', 'check', card);
      w.style.cssText = 'word-break:break-all;user-select:all';
      if (u.id === tg.initDataUnsafe.user.id) return;
      const off = banned.includes(u.id);
      if (off) make('div', '⛔ Suspended', 'check', card);
      make('button', off ? 'Restore user' : 'Suspend user', 'btn', card).onclick = () =>
        tg.showConfirm(`${off ? 'Restore' : 'Suspend'} ${u.name}?`, yes => yes && manage(off ? 'restore' : 'suspend', u.id));
      make('button', 'Delete user', 'btn', card).onclick = () =>
        tg.showConfirm(`Delete ${u.name}? Their MRH and history are erased. This cannot be undone.`, yes => yes && manage('delete', u.id));
    });
  }

  const load = page => {
    if (page === 'rank') x('board').then(showBoard).catch(fail);
    if (page === 'tasks') x('tasks').then(d => showTasks(d.tasks)).catch(fail);
    if (page === 'profile') x('tasks').then(d => d.admin && x('admin').then(a => { showAdmin(a); manage('list'); })).catch(fail);
  };
  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => load(b.dataset.p)));
})();
