import { describe, expect, it } from "vitest";
import {
  simulate,
  sample,
  sampleProfile,
  solve,
  surplus,
  yearly,
  type Plan,
} from "./finance";
import { decode, encode, initial } from "./data";
const base: Plan = {
  ...sample,
  monthly: 1000,
  months: 12,
  annual: 0,
  existing: 10000,
  inflation: 0,
};
describe("monthly projections", () => {
  it("includes opening capital and twelve payments at zero return", () => {
    const r = simulate(base);
    expect(r.rows[0].balance).toBe(10000);
    expect(r.last).toMatchObject({
      balance: 22000,
      contributions: 22000,
      gain: 0,
      real: 22000,
    });
  });
  it("matches the independent 50-digit decimal annuity-due benchmark within one paisa", () =>
    expect(
      Math.abs(simulate(sample).last.balance - 2240358.8955946362),
    ).toBeLessThan(0.01));
  it("compounds beginning payments one month longer", () => {
    const p = { ...base, existing: 0, annual: 12, months: 1 };
    expect(simulate(p).last.balance).toBeCloseTo(1000 * 1.12 ** (1 / 12), 9);
    expect(simulate({ ...p, timing: "end" }).last.balance).toBe(1000);
  });
  it("applies a full effective year to month-zero capital", () =>
    expect(
      simulate({ ...base, monthly: 0, annual: 10 }).last.balance,
    ).toBeCloseTo(11000, 8));
  it("models a negative annual return", () =>
    expect(
      simulate({ ...base, monthly: 0, annual: -50 }).last.gain,
    ).toBeCloseTo(-5000, 8));
  it("starts annual increases at months 13 and 25", () => {
    const { rows } = simulate({ ...base, months: 25, step: 10 });
    expect(rows[12].payment).toBe(1000);
    expect(rows[13].payment).toBe(1100);
    expect(rows[25].payment).toBeCloseTo(1210, 9);
    expect(yearly(rows).map((r) => r.month)).toEqual([0, 12, 24, 25]);
  });
  it("discounts purchasing power over fractional years", () =>
    expect(
      simulate({ ...base, months: 6, inflation: 21 }).last.real,
    ).toBeCloseTo(16000 / 1.1, 9));
  it("keeps emergency savings out of monthly surplus", () => {
    expect(surplus({ ...sampleProfile, savings: 0 })).toBe(22500);
    expect(surplus(sampleProfile)).toBe(22500);
  });
  it("handles the maximum duration and valid negative rates", () => {
    const r = simulate({ ...sample, months: 1200, annual: -99.99 });
    expect(r.rows.length).toBe(1201);
    expect(r.last.balance).toBeGreaterThan(0);
  });
  it.each([
    { months: 0 },
    { months: 1.5 },
    { months: 1201 },
    { annual: -100 },
    { annual: -110 },
    { annual: NaN },
    { existing: Infinity },
    { monthly: -1 },
    { inflation: -1 },
    { monthly: 1e20 },
  ])("rejects invalid inputs %o", (patch) =>
    expect(() => simulate({ ...base, ...patch })).toThrow(),
  );
});
describe("schedule events", () => {
  it("applies pauses inclusively and adds the fixed increase after the annual step-up", () => {
    const r = simulate(
      { ...base, months: 14, step: 10 },
      { pause: [12, 13], increase: { month: 12, amount: 200 } },
    );
    expect(r.rows.slice(11).map((x) => x.payment)).toEqual([1000, 0, 0, 1300]);
  });
  it("withdraws after growth and payments and tracks investment gains separately", () => {
    const r = simulate(
      { ...base, months: 1, annual: 12, timing: "end" },
      { withdrawal: { month: 1, amount: 11000 } },
    ).last;
    expect(r.balance).toBeCloseTo(10000 * (1.12 ** (1 / 12) - 1), 8);
    expect(r.gain).toBeCloseTo(r.balance, 8);
    expect(r.withdrawn).toBe(11000);
  });
  it("allows an exact balance withdrawal", () =>
    expect(
      simulate(
        { ...base, months: 1 },
        { withdrawal: { month: 1, amount: 11000 } },
      ).last.balance,
    ).toBe(0));
  it("rejects oversized withdrawals, reversed pauses and out-of-bounds events", () => {
    expect(() =>
      simulate(base, { withdrawal: { month: 1, amount: 11001 } }),
    ).toThrow(/exceeds/);
    expect(() => simulate(base, { pause: [3, 2] })).toThrow();
    expect(() =>
      simulate(base, { increase: { month: 13, amount: 1 } }),
    ).toThrow();
  });
});
describe("goal solver", () => {
  it.each([0, 10])(
    "reproduces the inflation-adjusted target with step-up %i",
    (step) => {
      const p = { ...sample, step, existing: 15000 };
      const g = solve({ name: "Home", amount: 2000000, today: true, plan: p });
      expect(g.target).toBeCloseTo(2e6 * 1.06 ** 10, 6);
      expect(
        Math.abs(
          simulate({ ...p, monthly: g.required }).last.balance - g.target,
        ),
      ).toBeLessThan(0.01);
    },
  );
  it("returns zero when existing capital is sufficient", () =>
    expect(
      solve({ name: "Goal", amount: 9999, today: false, plan: base }).required,
    ).toBe(0));
  it("retains a future-denominated target for a one-month zero-return plan", () => {
    const result = solve({
      name: "Goal",
      amount: 20000,
      today: false,
      plan: { ...base, months: 1, inflation: 6 },
    });
    expect(result.target).toBe(20000);
    expect(result.required).toBeCloseTo(10000, 8);
  });
  it("reports an unreachable bounded contribution", () =>
    expect(() =>
      solve({
        name: "Goal",
        amount: 1e10,
        today: false,
        plan: { ...base, existing: 0, months: 1, annual: -99.99 },
      }),
    ).toThrow(/limit/));
});
describe("plan backups", () => {
  const saved = {
    id: "plan",
    name: "Example",
    date: new Date(0).toISOString(),
    data: initial(),
  };
  it("round trips the full workspace", () =>
    expect(decode(encode([saved]))).toEqual([saved]));
  it("rejects corrupt, incompatible and duplicate entries", () => {
    for (const raw of [
      "{",
      '{"version":9,"plans":[]}',
      encode([saved, saved]),
      encode([
        {
          ...saved,
          data: { ...saved.data, profile: { ...sampleProfile, income: -1 } },
        },
      ]),
    ])
      expect(() => decode(raw)).toThrow();
  });
});
