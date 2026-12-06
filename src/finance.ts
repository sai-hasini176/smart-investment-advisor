export type Timing = "beginning" | "end";
export interface Plan {
  monthly: number;
  months: number;
  annual: number;
  existing: number;
  step: number;
  inflation: number;
  timing: Timing;
}
export interface Events {
  pause?: [number, number];
  withdrawal?: { month: number; amount: number };
  increase?: { month: number; amount: number };
}
export interface Profile {
  income: number;
  expenses: number;
  debt: number;
  commitments: number;
  buffer: number;
  savings: number;
  risk: "low" | "medium" | "high";
}
export interface Goal {
  name: string;
  amount: number;
  today: boolean;
  plan: Plan;
}
export interface Row {
  month: number;
  opening: number;
  payment: number;
  withdrawn: number;
  contributions: number;
  balance: number;
  gain: number;
  real: number;
}
export const sample: Plan = {
  monthly: 10000,
  months: 120,
  annual: 12,
  existing: 0,
  step: 0,
  inflation: 6,
  timing: "beginning",
};
export const sampleProfile: Profile = {
  income: 75000,
  expenses: 30000,
  debt: 7500,
  commitments: 5000,
  buffer: 10000,
  savings: 90000,
  risk: "medium",
};
export const blankProfile: Profile = {
  income: 0,
  expenses: 0,
  debt: 0,
  commitments: 0,
  buffer: 0,
  savings: 0,
  risk: "medium",
};
export function range(n: number, min: number, max: number, label: string) {
  if (!Number.isFinite(n) || n < min || n > max)
    throw Error(label + " must be between " + min + " and " + max + ".");
}
export const MAX_CASH = 1e10;
export function cash(n: number, label: string) {
  range(n, 0, MAX_CASH, label);
}
export function duration(n: number) {
  range(n, 1, 1200, "Duration in months");
  if (!Number.isInteger(n)) throw Error("Enter whole months.");
}
export function validate(p: Plan) {
  duration(p.months);
  cash(p.monthly, "Monthly contribution");
  cash(p.existing, "Existing amount");
  if (!Number.isFinite(p.annual) || p.annual <= -100 || p.annual > 100)
    throw Error("Assumed return must be greater than −100% and at most 100%.");
  range(p.step, 0, 100, "Annual increase");
  range(p.inflation, 0, 100, "Inflation");
  if (!["end", "beginning"].includes(p.timing))
    throw Error("Choose a contribution timing.");
}
export function surplus(p: Profile) {
  for (const k of [
    "income",
    "expenses",
    "debt",
    "commitments",
    "buffer",
    "savings",
  ] as const)
    cash(p[k], k);
  if (!["low", "medium", "high"].includes(p.risk))
    throw Error("Choose a risk comfort level.");
  return p.income - p.expenses - p.debt - p.commitments - p.buffer;
}
export function simulate(p: Plan, e: Events = {}) {
  validate(p);
  function month(m: number) {
    if (!Number.isInteger(m) || m < 1 || m > p.months)
      throw Error("Event month must be within the projection.");
  }
  if (e.pause) {
    month(e.pause[0]);
    month(e.pause[1]);
    if (e.pause[1] < e.pause[0])
      throw Error("Pause end must follow its start.");
  }
  for (const v of [e.withdrawal, e.increase])
    if (v) {
      month(v.month);
      cash(v.amount, "Event amount");
    }
  const factor = Math.exp(Math.log1p(p.annual / 100) / 12);
  let balance = p.existing,
    contributions = p.existing,
    withdrawals = 0;
  const rows: Row[] = [
    {
      month: 0,
      opening: balance,
      payment: 0,
      withdrawn: 0,
      contributions,
      balance,
      gain: 0,
      real: balance,
    },
  ];
  for (let m = 1; m <= p.months; m++) {
    const opening = balance;
    const base = p.monthly * (1 + p.step / 100) ** Math.floor((m - 1) / 12);
    const extra = e.increase && m >= e.increase.month ? e.increase.amount : 0;
    const payment =
      e.pause && m >= e.pause[0] && m <= e.pause[1] ? 0 : base + extra;
    balance =
      p.timing === "beginning"
        ? (balance + payment) * factor
        : balance * factor + payment;
    const withdrawn = e.withdrawal?.month === m ? e.withdrawal.amount : 0;
    if (withdrawn > balance)
      throw Error(
        "Withdrawal exceeds the available balance in month " +
          m +
          " (₹" +
          balance.toFixed(2) +
          "). Reduce the amount.",
      );
    balance -= withdrawn;
    contributions += payment;
    withdrawals += withdrawn;
    const gain = balance + withdrawals - contributions;
    const real = balance / (1 + p.inflation / 100) ** (m / 12);
    if (![balance, contributions, gain, real].every(Number.isFinite))
      throw Error("Projection exceeds the supported range.");
    rows.push({
      month: m,
      opening,
      payment,
      withdrawn,
      contributions,
      balance,
      gain,
      real,
    });
  }
  return { rows, last: rows[rows.length - 1] };
}
export function solve(g: Goal) {
  validate(g.plan);
  cash(g.amount, "Goal amount");
  const target =
    g.amount *
    (g.today ? (1 + g.plan.inflation / 100) ** (g.plan.months / 12) : 1);
  const end = (monthly: number) =>
    simulate({ ...g.plan, monthly }).last.balance;
  if (end(0) >= target) return { target, required: 0 };
  let low = 0,
    high = 1;
  while (high < MAX_CASH && end(high) < target)
    high = Math.min(MAX_CASH, high * 2);
  if (end(high) < target)
    throw Error(
      "Goal requires a contribution above the supported limit. Try a longer duration.",
    );
  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    if (mid === high || mid === low) break;
    if (end(mid) >= target) high = mid;
    else low = mid;
  }
  return { target, required: high };
}
export function yearly(rows: Row[]) {
  return rows.filter((r, i) => r.month % 12 === 0 || i === rows.length - 1);
}
const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
export const rupee = (v: number) => currency.format(v);
export function compact(v: number) {
  const n = Math.abs(v);
  const d = n >= 1e7 ? 1e7 : n >= 1e5 ? 1e5 : 1;
  return d === 1
    ? rupee(v)
    : "₹" +
        (v / d).toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
        (d === 1e7 ? " Cr" : " L");
}
export function horizon(m: number) {
  return (
    [
      Math.floor(m / 12) ? Math.floor(m / 12) + "y" : "",
      m % 12 ? (m % 12) + "m" : "",
    ]
      .filter(Boolean)
      .join(" ") || "0m"
  );
}

export function tableRows(rows: Row[], period: string) {
  const ends = period === "Monthly" ? rows : yearly(rows);
  return ends.map((r, i) => {
    const start = i ? ends[i - 1].month + 1 : 0;
    const slice = rows.slice(start, r.month + 1);
    return {
      ...r,
      opening: slice[0].opening,
      payment: slice.reduce((v, z) => v + z.payment, 0),
      withdrawn: slice.reduce((v, z) => v + z.withdrawn, 0),
    };
  });
}
