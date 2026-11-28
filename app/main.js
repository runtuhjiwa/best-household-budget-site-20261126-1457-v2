// NestEgg app shell: hash router, month state, form wiring and persistence.
// Routes: #/ dashboard, #/planner, #/transactions, #/insights.

import { store, CATEGORIES, INCOME_CATEGORIES, monthKey } from './data.js';
import { renderDashboard, afterDashboard, renderPlanner, renderTransactions, renderInsights } from './views.js';

const view = document.getElementById('view');
let state = store.load();
let month = '2026-11';
let txFilter = { cat: 'all', q: '' };

function setActiveNav(route) {
  document.querySelectorAll('.mainnav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === route);
  });
}

function render() {
  const hash = location.hash.replace(/^#\/?/, '');
  const route = hash.split('/')[0] || '';
  setActiveNav(route);
  if (route === 'planner') {
    view.innerHTML = renderPlanner(state, month);
  } else if (route === 'transactions') {
    view.innerHTML = renderTransactions(state, month, txFilter);
    wireTransactions();
  } else if (route === 'insights') {
    view.innerHTML = renderInsights(state, month);
  } else {
    view.innerHTML = renderDashboard(state, month);
    afterDashboard(state, month);
  }
  wireMonthSwitch();
  window.__shotReady = true;
}

function wireMonthSwitch() {
  view.querySelectorAll('[data-month-shift]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.monthShift);
      const [y, m] = month.split('-').map(Number);
      month = monthKey(new Date(y, m - 1 + delta, 1));
      render();
    });
  });
}

function wireTransactions() {
  const form = document.getElementById('tx-form');
  const catSel = document.getElementById('tx-cat');
  const typeSel = document.getElementById('tx-type');
  const fillCats = () => {
    const list = typeSel.value === 'income' ? INCOME_CATEGORIES : CATEGORIES;
    catSel.innerHTML = list.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  };
  fillCats();
  typeSel.addEventListener('change', fillCats);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = document.getElementById('tx-msg');
    const amount = Number(document.getElementById('tx-amount').value);
    const desc = document.getElementById('tx-desc').value.trim();
    const date = document.getElementById('tx-date').value;
    if (!desc || !date || !(amount > 0)) {
      msg.textContent = 'Fill in a date, a description and an amount over $0.';
      return;
    }
    state.transactions.push({
      id: 'tx-' + Date.now(),
      date, desc,
      cat: catSel.value,
      type: typeSel.value,
      amount: Math.round(amount * 100) / 100,
    });
    store.save(state);
    // Keep the history's live month honest with the new figures.
    const live = state.history.find((h) => h.month === month);
    if (live) {
      live.income = state.transactions.filter((t) => t.date.startsWith(month) && t.type === 'income').reduce((s, t) => s + t.amount, 0);
      live.spent = state.transactions.filter((t) => t.date.startsWith(month) && t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    }
    store.save(state);
    msg.textContent = 'Added — the dashboard and insights already include it.';
    form.reset();
    document.getElementById('tx-date').value = '2026-11-27';
    fillCats();
    setTimeout(render, 900);
  });

  view.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.transactions = state.transactions.filter((t) => t.id !== btn.dataset.delete);
      store.save(state);
      render();
    });
  });

  document.getElementById('filter-cat').addEventListener('change', (e) => {
    txFilter.cat = e.target.value;
    render();
  });
  document.getElementById('filter-q').addEventListener('input', (e) => {
    txFilter.q = e.target.value;
    // Re-render the list only, keeping focus in the search box.
    const keep = document.getElementById('filter-q');
    const pos = keep.selectionStart;
    render();
    const again = document.getElementById('filter-q');
    again.focus();
    again.setSelectionRange(pos, pos);
  });
}

// Planner inputs save on every change.
view.addEventListener('input', (e) => {
  if (e.target.matches('#planner-form input[type="number"]')) {
    const id = e.target.name;
    const v = Math.max(0, Number(e.target.value) || 0);
    state.budgets[id] = v;
    store.save(state);
  }
});

document.getElementById('reset-data').addEventListener('click', () => {
  state = store.reset();
  month = '2026-11';
  render();
});

document.getElementById('export-data').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'nestegg-budget.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

window.addEventListener('hashchange', render);
render();
