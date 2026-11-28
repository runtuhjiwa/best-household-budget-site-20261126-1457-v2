// NestEgg views — every view is rendered from the store, so adding,
// editing or deleting a transaction updates every figure at once.

import {
  CATEGORIES, INCOME_CATEGORIES, catById, incomeCatById,
  money, monthKey, monthLabel, shiftMonth, fmtDate,
  sumForMonth, spentByCategory,
} from './data.js';
import { drawDonut, drawBars } from './charts.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function monthSwitcher(month) {
  return `<div class="month-switch" role="group" aria-label="Choose month">
    <button type="button" data-month-shift="-1" aria-label="Previous month">‹</button>
    <strong>${monthLabel(month)}</strong>
    <button type="button" data-month-shift="1" aria-label="Next month">›</button>
  </div>`;
}

function budgetBar(cat, spent, budget) {
  const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const cls = pct > 100 ? 'over' : pct > 85 ? 'warn' : '';
  return `<div class="budget-row">
    <div class="row-top">
      <span><span class="dot" style="background:${cat.color}"></span>${esc(cat.name)}</span>
      <span><span class="spent">${money(spent)}</span> <span class="muted">of ${money(budget)} · ${pct}%</span></span>
    </div>
    <div class="bar"><i class="${cls}" style="width:${Math.min(pct, 100)}%"></i></div>
  </div>`;
}

export function renderDashboard(state, month) {
  const income = sumForMonth(state.transactions, month, 'income');
  const spent = sumForMonth(state.transactions, month, 'expense');
  const left = income - spent;
  const rate = income > 0 ? Math.round((left / income) * 100) : 0;
  const byCat = spentByCategory(state.transactions, month);
  const slices = CATEGORIES
    .map((c) => ({ name: c.name, color: c.color, value: byCat[c.id] || 0 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const recent = [...state.transactions]
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
  const history = state.history.slice(-6).map((h) => ({
    label: monthLabel(h.month).split(' ')[0].slice(0, 3),
    income: h.income, spent: h.spent,
  }));
  // Fold the live month into the trend so the bars never lie.
  const live = history[history.length - 1];
  if (live) { live.income = income; live.spent = spent; }

  const daysInMonth = new Date(Number(month.split('-')[0]), Number(month.split('-')[1]), 0).getDate();
  // The household's books are kept up to 27 November 2026; earlier months
  // are complete, later ones have not happened yet.
  const isLiveMonth = month === '2026-11';
  const daysIn = isLiveMonth ? 26 : daysInMonth;
  const daysLeft = daysInMonth - daysIn;
  const topBudgets = CATEGORIES
    .map((c) => ({ cat: c, spent: byCat[c.id] || 0, budget: state.budgets[c.id] || 0 }))
    .filter((x) => x.budget > 0)
    .sort((a, b) => (b.spent / b.budget) - (a.spent / a.budget))
    .slice(0, 4);

  return `
  <div class="view-head">
    <div><h2>${monthLabel(month).split(' ')[0]} at a glance</h2><p>Income, spending and what is left for the Hartono household.</p></div>
    ${monthSwitcher(month)}
  </div>
  <div class="stats">
    <div class="stat"><div class="label">Income</div><div class="value pos">${money(income)}</div><div class="note">Salary + side income</div></div>
    <div class="stat"><div class="label">Spent</div><div class="value">${money(spent)}</div><div class="note">Across ${slices.length} categories</div></div>
    <div class="stat"><div class="label">Left over</div><div class="value ${left >= 0 ? 'pos' : 'neg'}">${money(left)}</div><div class="note">${rate}% of income saved</div></div>
    <div class="stat"><div class="label">Daily average</div><div class="value">${money(spent / daysIn)}</div><div class="note">${daysIn} days into the month</div></div>
  </div>
  <div class="grid two">
    <section class="card">
      <h3>Where the money went</h3>
      <canvas id="donut" class="chart" width="600" height="220" role="img" aria-label="Donut chart of spending by category"></canvas>
      <ul class="legend">${slices.map((s) => `<li><span class="dot" style="background:${s.color}"></span>${esc(s.name)} <span class="amt">${money(s.value)}</span></li>`).join('')}</ul>
    </section>
    <section class="card">
      <h3>Budgets closest to the limit</h3>
      ${topBudgets.map((x) => budgetBar(x.cat, x.spent, x.budget)).join('')}
      <p class="muted" style="margin-top:12px"><a href="#/planner">Adjust the plan →</a></p>
    </section>
  </div>
  <div class="grid two" style="margin-top:16px">
    <section class="card">
      <h3>Income vs spending — last 6 months</h3>
      <canvas id="bars" class="chart" width="600" height="200" role="img" aria-label="Bar chart of income and spending over six months"></canvas>
      <p class="muted"><span class="dot" style="background:#2e6b3e"></span>Income &nbsp; <span class="dot" style="background:#c2571f"></span>Spending</p>
    </section>
    <section class="card">
      <h3>Recent transactions</h3>
      <ul class="tx-list">${recent.map((t) => {
        const cat = t.type === 'income' ? incomeCatById(t.cat) : catById(t.cat);
        return `<li><span class="dot" style="background:${t.type === 'income' ? '#2e6b3e' : cat.color}"></span>
          <span class="desc">${esc(t.desc)}<small>${fmtDate(t.date)} · ${esc(cat.name)}</small></span>
          <span class="amount ${t.type === 'income' ? 'in' : 'out'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</span></li>`;
      }).join('')}</ul>
      <p class="muted" style="margin-top:12px"><a href="#/transactions">See all transactions →</a></p>
    </section>
  </div>`;
}

export function afterDashboard(state, month) {
  const byCat = spentByCategory(state.transactions, month);
  const slices = CATEGORIES
    .map((c) => ({ name: c.name, color: c.color, value: byCat[c.id] || 0 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  drawDonut(document.getElementById('donut'), slices);
  const history = state.history.slice(-6).map((h) => ({
    label: monthLabel(h.month).split(' ')[0].slice(0, 3),
    income: h.income, spent: h.spent,
  }));
  const income = sumForMonth(state.transactions, month, 'income');
  const spent = sumForMonth(state.transactions, month, 'expense');
  const live = history[history.length - 1];
  if (live) { live.income = income; live.spent = spent; }
  drawBars(document.getElementById('bars'), history);
}

export function renderPlanner(state, month) {
  const income = sumForMonth(state.transactions, month, 'income') || state.income;
  const totalBudget = CATEGORIES.reduce((s, c) => s + (state.budgets[c.id] || 0), 0);
  const diff = income - totalBudget;
  return `
  <div class="view-head">
    <div><h2>Monthly planner</h2><p>Set a limit for each category. The plan is saved on this device as you type.</p></div>
    ${monthSwitcher(month)}
  </div>
  <div class="grid two">
    <section class="card">
      <h3>Category budgets — ${monthLabel(month)}</h3>
      <form id="planner-form">
        ${CATEGORIES.map((c) => `
        <div class="plan-row">
          <div><div class="cat-name"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</div>
          <div class="cat-note">Spent so far: ${money(spentByCategory(state.transactions, month)[c.id] || 0)}</div></div>
          <label class="sr-only" for="budget-${c.id}">Budget for ${esc(c.name)}</label>
          <input type="number" id="budget-${c.id}" name="${c.id}" min="0" step="5" value="${state.budgets[c.id] || 0}">
        </div>`).join('')}
      </form>
    </section>
    <div>
      <section class="card">
        <h3>Your plan, summed up</h3>
        <div class="plan-total"><span>Planned spending</span><span>${money(totalBudget)}</span></div>
        <div class="plan-total"><span>Expected income</span><span>${money(income)}</span></div>
        <div class="callout ${diff >= 0 ? 'good' : 'bad'}">
          ${diff >= 0
            ? `This plan leaves <strong>${money(diff)}</strong> unspent — money for savings or a rainy day.`
            : `This plan overspends by <strong>${money(-diff)}</strong>. Trim a category or two to get back under your income.`}
        </div>
        <p class="muted">Tip: start with housing and groceries — the two biggest lines — then give every other category a firm number instead of “whatever is left”.</p>
      </section>
      <section class="card" style="margin-top:16px">
        <h3>How to use it</h3>
        <p>Change any number and it is saved at once. Come back during the month and the dashboard shows how each category is tracking against its limit — amber past 85%, red when over.</p>
      </section>
    </div>
  </div>`;
}

export function renderTransactions(state, month, filter) {
  const cats = filter.cat;
  const q = (filter.q || '').toLowerCase();
  let list = [...state.transactions]
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (cats !== 'all') list = list.filter((t) => t.cat === cats);
  if (q) list = list.filter((t) => t.desc.toLowerCase().includes(q));
  const income = sumForMonth(state.transactions, month, 'income');
  const spent = sumForMonth(state.transactions, month, 'expense');
  return `
  <div class="view-head">
    <div><h2>Transactions</h2><p>${list.length} entries in ${monthLabel(month)} · ${money(income)} in, ${money(spent)} out.</p></div>
    ${monthSwitcher(month)}
  </div>
  <div class="grid two">
    <section class="card">
      <h3>Add a transaction</h3>
      <form id="tx-form">
        <div class="form-row">
          <div class="field"><label for="tx-date">Date</label><input type="date" id="tx-date" value="2026-11-27" required></div>
          <div class="field"><label for="tx-type">Type</label>
            <select id="tx-type"><option value="expense">Expense</option><option value="income">Income</option></select></div>
        </div>
        <div class="field"><label for="tx-desc">Description</label><input type="text" id="tx-desc" placeholder="e.g. Weekly shop — market" required maxlength="80"></div>
        <div class="form-row">
          <div class="field"><label for="tx-cat">Category</label><select id="tx-cat"></select></div>
          <div class="field"><label for="tx-amount">Amount ($)</label><input type="number" id="tx-amount" min="0.01" step="0.01" placeholder="0.00" required></div>
        </div>
        <button class="btn" type="submit">Add transaction</button>
        <p class="muted" id="tx-msg" role="status" style="margin-top:10px"></p>
      </form>
    </section>
    <section class="card">
      <h3>Find it</h3>
      <div class="toolbar">
        <select id="filter-cat" aria-label="Filter by category">
          <option value="all">All categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${cats === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          ${INCOME_CATEGORIES.map((c) => `<option value="${c.id}" ${cats === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
        <input type="text" id="filter-q" placeholder="Search description…" value="${esc(filter.q || '')}" aria-label="Search descriptions">
      </div>
      ${list.length === 0 ? '<p class="empty">Nothing matches — try another month, category or search.</p>' : `
      <div style="overflow-x:auto">
      <table class="tx-table">
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
        <tbody>${list.map((t) => {
          const cat = t.type === 'income' ? incomeCatById(t.cat) : catById(t.cat);
          return `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.desc)}</td><td>${esc(cat.name)}</td>
            <td class="num ${t.type === 'income' ? 'pos' : ''}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>
            <td><button type="button" class="btn danger" data-delete="${t.id}">Delete</button></td></tr>`;
        }).join('')}</tbody>
      </table></div>`}
    </section>
  </div>`;
}

export function renderInsights(state, month) {
  const income = sumForMonth(state.transactions, month, 'income');
  const spent = sumForMonth(state.transactions, month, 'expense');
  const byCat = spentByCategory(state.transactions, month);
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const prevMonth = shiftMonth(month, -1);
  // Month-to-month comparison comes from the six-month history, which
  // holds whole months; the transaction ledger only carries this month.
  const prevHist = state.history.find((h) => h.month === prevMonth);
  const prevSpent = prevHist ? prevHist.spent : sumForMonth(state.transactions, prevMonth, 'expense');
  const prevIncome = prevHist ? prevHist.income : sumForMonth(state.transactions, prevMonth, 'income');
  const daysInMonth = new Date(Number(month.split('-')[0]), Number(month.split('-')[1]), 0).getDate();
  const isLiveMonth = month === '2026-11';
  const daysIn = isLiveMonth ? 26 : daysInMonth;
  const daysLeft = daysInMonth - daysIn;
  const daily = spent / daysIn;
  const projected = spent + daily * daysLeft;
  const over = CATEGORIES.filter((c) => (byCat[c.id] || 0) > (state.budgets[c.id] || 0));
  const tips = [];
  if (top) tips.push(`<strong>${esc(catById(top[0]).name)}</strong> is your biggest cost at ${money(top[1])} — ${Math.round((top[1] / spent) * 100)}% of all spending. One cheaper week there saves more than trimming every small line.`);
  if (prevSpent > 0) {
    const change = Math.round(((spent - prevSpent) / prevSpent) * 100);
    tips.push(change <= 0
      ? `You are spending <strong>${Math.abs(change)}% less</strong> than in ${monthLabel(prevMonth)} (${money(prevSpent)}). Keep the habit — the gap is already ${money(prevSpent - spent)}.`
      : `Spending is up <strong>${change}%</strong> on ${monthLabel(prevMonth)} (${money(prevSpent)}). Check dining out and shopping first; they move fastest.`);
  }
  if (over.length) {
    tips.push(`<strong>${over.map((c) => esc(c.name)).join(', ')}</strong> ${over.length === 1 ? 'is' : 'are'} already over budget with ${daysLeft} days left. Pause non-essential buys there until next month.`);
  } else {
    tips.push(`Every category is still inside its budget with ${daysLeft} days to go — a rare clean month.`);
  }
  tips.push(`At your current pace you will end the month near <strong>${money(projected)}</strong>, leaving about <strong>${money(income - projected)}</strong> of your income untouched.`);
  const dining = byCat.dining || 0;
  if (dining > 0) tips.push(`Dining out ran to ${money(dining)} (${Math.round((dining / spent) * 100)}% of spending). Two home-cooked dinners a week would cut roughly ${money(dining * 0.3)} a month.`);

  return `
  <div class="view-head">
    <div><h2>Insights</h2><p>What ${monthLabel(month)} is really telling you — computed from your own figures.</p></div>
    ${monthSwitcher(month)}
  </div>
  <div class="stats">
    <div class="stat"><div class="label">Projected month-end</div><div class="value">${money(projected)}</div><div class="note">At ${money(daily)}/day, ${daysLeft} days left</div></div>
    <div class="stat"><div class="label">vs ${monthLabel(prevMonth).split(' ')[0]}</div><div class="value ${spent <= prevSpent ? 'pos' : 'neg'}">${prevSpent > 0 ? Math.round(((spent - prevSpent) / prevSpent) * 100) + '%' : '—'}</div><div class="note">Spent ${money(prevSpent)} then</div></div>
    <div class="stat"><div class="label">Biggest category</div><div class="value" style="font-size:20px">${top ? esc(catById(top[0]).name) : '—'}</div><div class="note">${top ? money(top[1]) + ' · ' + Math.round((top[1] / spent) * 100) + '% of spending' : ''}</div></div>
    <div class="stat"><div class="label">Over budget</div><div class="value ${over.length ? 'neg' : 'pos'}">${over.length} of ${CATEGORIES.length}</div><div class="note">${over.length ? over.map((c) => esc(c.name)).join(', ') : 'All categories inside plan'}</div></div>
  </div>
  <div class="grid two">
    <section class="card">
      <h3>Five things worth knowing</h3>
      ${tips.map((t) => `<p class="tip">${t}</p>`).join('')}
    </section>
    <section class="card">
      <h3>Budget health — every category</h3>
      ${CATEGORIES.map((c) => budgetBar(c, byCat[c.id] || 0, state.budgets[c.id] || 0)).join('')}
    </section>
  </div>`;
}
