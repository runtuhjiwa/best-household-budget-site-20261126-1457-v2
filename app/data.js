// NestEgg data layer: categories, seed figures and the localStorage store.
// Everything the site shows lives here first, then in the browser's storage.

export const CATEGORIES = [
  { id: 'groceries',    name: 'Groceries',          color: '#2e6b3e' },
  { id: 'dining',       name: 'Dining out',         color: '#b7791f' },
  { id: 'transport',    name: 'Transport',          color: '#2f5d8a' },
  { id: 'housing',      name: 'Housing & utilities',color: '#6b4fa1' },
  { id: 'school',       name: 'School & kids',      color: '#c2571f' },
  { id: 'health',       name: 'Health',             color: '#3d8a7a' },
  { id: 'fun',          name: 'Entertainment',      color: '#a63d7a' },
  { id: 'shopping',     name: 'Shopping',           color: '#7a6a3d' },
  { id: 'savings',      name: 'Savings',            color: '#4a7a2e' },
  { id: 'other',        name: 'Other',              color: '#8a8a7a' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary' },
  { id: 'side',   name: 'Side income' },
  { id: 'other',  name: 'Other income' },
];

export const catById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[9];
export const incomeCatById = (id) => INCOME_CATEGORIES.find((c) => c.id === id) || INCOME_CATEGORIES[2];

export const money = (n) =>
  '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};
export const shiftMonth = (key, delta) => {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
};
export const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// Six months of history so the trend chart has something honest to show.
const HISTORY = [
  { month: '2026-06', income: 4850, spent: 3920 },
  { month: '2026-07', income: 4850, spent: 4155 },
  { month: '2026-08', income: 5120, spent: 3980 },
  { month: '2026-09', income: 4850, spent: 4310 },
  { month: '2026-10', income: 5300, spent: 4245 },
  { month: '2026-11', income: 5450, spent: 3485.39 },
];

const DEFAULT_BUDGETS = {
  groceries: 650, dining: 220, transport: 280, housing: 1450,
  school: 320, health: 150, fun: 180, shopping: 200, savings: 600, other: 100,
};

const SEED_TX = [
  // November 2026 — income
  ['2026-11-01', 'Salary — Maya (teacher)', 'salary', 'income', 3200],
  ['2026-11-01', 'Salary — Andi (driver)', 'salary', 'income', 1950],
  ['2026-11-14', 'Weekend tutoring', 'side', 'income', 300],
  // November 2026 — spending
  ['2026-11-01', 'Rent', 'housing', 'expense', 1100],
  ['2026-11-02', 'Weekly shop — Super Indo', 'groceries', 'expense', 148.5],
  ['2026-11-03', 'Electricity bill', 'housing', 'expense', 96.4],
  ['2026-11-04', 'Bus pass — Andi', 'transport', 'expense', 45],
  ['2026-11-05', 'School fees — Rani', 'school', 'expense', 180],
  ['2026-11-06', 'Dinner with family', 'dining', 'expense', 62.8],
  ['2026-11-07', 'Petrol', 'transport', 'expense', 38.2],
  ['2026-11-08', 'Weekly shop — market', 'groceries', 'expense', 121.75],
  ['2026-11-09', 'Water bill', 'housing', 'expense', 42.1],
  ['2026-11-10', 'Pharmacy — vitamins', 'health', 'expense', 28.9],
  ['2026-11-11', 'Cinema — family night', 'fun', 'expense', 44],
  ['2026-11-12', 'School books — Dimas', 'school', 'expense', 56.5],
  ['2026-11-13', 'Lunch — work canteen', 'dining', 'expense', 24.5],
  ['2026-11-14', 'Weekly shop — Super Indo', 'groceries', 'expense', 163.2],
  ['2026-11-15', 'Internet bill', 'housing', 'expense', 55],
  ['2026-11-16', 'New shoes — Rani', 'shopping', 'expense', 74.99],
  ['2026-11-17', 'Petrol', 'transport', 'expense', 41.6],
  ['2026-11-18', 'Dentist check-up', 'health', 'expense', 85],
  ['2026-11-19', 'Takeaway pizza', 'dining', 'expense', 31.4],
  ['2026-11-20', 'Weekly shop — market', 'groceries', 'expense', 139.9],
  ['2026-11-21', 'Transfer to savings', 'savings', 'expense', 600],
  ['2026-11-22', 'Board games — family', 'fun', 'expense', 38.5],
  ['2026-11-23', 'School lunch money', 'school', 'expense', 60],
  ['2026-11-24', 'Petrol', 'transport', 'expense', 36.75],
  ['2026-11-25', 'Weekly shop — Super Indo', 'groceries', 'expense', 152.4],
  ['2026-11-26', 'Haircut — Dimas', 'other', 'expense', 18],
].map(([date, desc, cat, type, amount], i) => ({ id: 'seed-' + (i + 1), date, desc, cat, type, amount }));

const KEY = 'nestegg-budget-v1';

function seed() {
  return {
    budgets: { ...DEFAULT_BUDGETS },
    income: 5450,
    transactions: SEED_TX,
    history: HISTORY,
  };
}

export const store = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        const data = seed();
        localStorage.setItem(KEY, JSON.stringify(data));
        return data;
      }
      return JSON.parse(raw);
    } catch {
      return seed();
    }
  },
  save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  },
  reset() {
    const data = seed();
    this.save(data);
    return data;
  },
};

export const sumForMonth = (txs, month, type) =>
  txs.filter((t) => t.date.startsWith(month) && t.type === type)
     .reduce((s, t) => s + t.amount, 0);

export const spentByCategory = (txs, month) => {
  const out = {};
  for (const t of txs) {
    if (t.date.startsWith(month) && t.type === 'expense') {
      out[t.cat] = (out[t.cat] || 0) + t.amount;
    }
  }
  return out;
};
