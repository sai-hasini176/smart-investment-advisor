import {
  sample,
  sampleProfile,
  blankProfile,
  simulate,
  solve,
  surplus,
  type Profile,
  type Plan,
  type Goal,
  type Events,
} from "./finance";
export interface Workspace {
  plan: Plan;
  profile: Profile;
  goal: Goal;
  events: Events;
  scenarios: Plan[];
  sample: boolean;
}
export interface Saved {
  id: string;
  name: string;
  date: string;
  data: Workspace;
}
export const key = "smart-investment-advisor.plans.v1";
export function initial(demo = true): Workspace {
  const plan = {
    ...sample,
    ...(demo ? {} : { monthly: 0, annual: 0, inflation: 0, months: 12 }),
  };
  return {
    plan,
    profile: { ...(demo ? sampleProfile : blankProfile) },
    goal: {
      name: demo ? "Education fund" : "My goal",
      amount: demo ? 2000000 : 0,
      today: true,
      plan: { ...plan },
    },
    events: {},
    scenarios: [{ ...plan }, { ...plan, months: plan.months + 60 }],
    sample: demo,
  };
}
export function validateWorkspace(w: Workspace) {
  if (
    !w ||
    !w.events ||
    typeof w.events !== "object" ||
    Array.isArray(w.events)
  )
    throw Error("Invalid simulation settings.");
  for (const k of ["pause", "increase", "withdrawal"] as const) {
    if (
      k in w.events &&
      w.events[k] !== undefined &&
      (!w.events[k] || typeof w.events[k] !== "object")
    )
      throw Error("Invalid simulation event: " + k);
  }
  simulate(w.plan, w.events);
  surplus(w.profile);
  solve(w.goal);
  if (
    typeof w.sample !== "boolean" ||
    typeof w.goal.today !== "boolean" ||
    typeof w.goal.name !== "string" ||
    !w.goal.name.trim() ||
    w.goal.name.length > 100
  )
    throw Error("Invalid goal or workspace settings.");
  if (!w.events || typeof w.events !== "object" || Array.isArray(w.events))
    throw Error("Invalid simulation events.");
  if (
    w.events.pause &&
    (!Array.isArray(w.events.pause) || w.events.pause.length !== 2)
  )
    throw Error("Invalid pause range.");
  if (
    !Array.isArray(w.scenarios) ||
    w.scenarios.length < 1 ||
    w.scenarios.length > 3
  )
    throw Error("Choose one to three comparison scenarios.");
  w.scenarios.forEach((p) => simulate(p));
}
export function decode(raw: string): Saved[] {
  if (raw.length > 3000000) throw Error("File exceeds the 3 MB import limit.");
  const doc = JSON.parse(raw);
  if (doc?.version !== 1 || !Array.isArray(doc.plans) || doc.plans.length > 200)
    throw Error("Choose a version 1 plan export with up to 200 plans.");
  const ids = new Set<string>();
  for (const p of doc.plans) {
    if (
      !p ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      p.name.length > 100 ||
      typeof p.id !== "string" ||
      !p.id ||
      ids.has(p.id) ||
      typeof p.date !== "string" ||
      !Number.isFinite(Date.parse(p.date))
    )
      throw Error("Invalid saved plan details.");
    ids.add(p.id);
    validateWorkspace(p.data);
  }
  return doc.plans;
}
export const encode = (plans: Saved[]) =>
  JSON.stringify({ version: 1, plans }, null, 2);
export function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function attempt<T>(
  fn: () => T,
): { ok: true; value: T } | { ok: false; error: string } {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Check the entered values.",
    };
  }
}
