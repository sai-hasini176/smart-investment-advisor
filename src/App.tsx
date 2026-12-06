import { useState } from "react";
import {
  LayoutDashboard,
  Calculator as CalcIcon,
  Goal as GoalIcon,
  GitCompareArrows,
  Bookmark,
  BookOpen,
  Menu,
  ChevronRight,
  ShieldCheck,
  ChartNoAxesCombined,
  Wallet,
  TrendingUp,
  CalendarDays,
  SlidersHorizontal,
  FlaskConical,
  Coins,
  Save,
  RotateCcw,
  GraduationCap,
  PanelLeft,
  Info,
} from "lucide-react";
import {
  surplus,
  simulate,
  rupee,
  compact,
  horizon,
  type Plan,
  type Profile,
} from "./finance";
import {
  initial,
  attempt,
  validateWorkspace,
  type Saved,
  type Workspace,
} from "./data";
import { Modal, Button, Num, Notice, PlanFields, CoinArt, Growth } from "./ui";
import { Calculator, limitations } from "./Calculator";
import { GoalPage, Compare, Learn } from "./Planning";
import { SavedPage, usePlans } from "./Saved";
const nav = [
  ["Overview", LayoutDashboard],
  ["SIP Calculator", CalcIcon],
  ["Goal Planner", GoalIcon],
  ["Compare Scenarios", GitCompareArrows],
  ["Saved Plans", Bookmark],
  ["Learn", BookOpen],
] as const;
type Page = (typeof nav)[number][0];
const descriptions: Record<Page, string> = {
  Overview: "Your contributions, projections and monthly surplus at a glance.",
  "SIP Calculator": "Explore how regular contributions could grow over time.",
  "Goal Planner":
    "Work backwards from a goal to find your starting monthly contribution.",
  "Compare Scenarios":
    "Explore how different assumptions change your projection.",
  "Saved Plans": "Revisit, duplicate and back up your planning workspaces.",
  Learn: "Understand the assumptions behind your investment plan.",
};
const profileLabels = {
  income: "Monthly take-home income",
  expenses: "Essential expenses",
  debt: "Debt repayments",
  commitments: "Other commitments",
  buffer: "Desired cash buffer",
  savings: "Existing emergency savings",
};
function EditProfile({
  p,
  close,
  apply,
}: {
  p: Profile;
  close: () => void;
  apply: (p: Profile) => void;
}) {
  const [draft, set] = useState({ ...p }),
    result = attempt(() => surplus(draft));
  return (
    <Modal title="Financial profile" onClose={close}>
      <p>Use monthly figures to calculate your available surplus.</p>
      <div className="fields">
        {(Object.keys(profileLabels) as (keyof typeof profileLabels)[]).map(
          (k) => (
            <Num
              key={k}
              label={profileLabels[k]}
              unit="₹"
              value={draft[k]}
              onChange={(v) => set({ ...draft, [k]: v })}
            />
          ),
        )}
        <label className="field">
          Risk comfort
          <select
            value={draft.risk}
            onChange={(e) =>
              set({ ...draft, risk: e.target.value as Profile["risk"] })
            }
          >
            {["low", "medium", "high"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Emergency savings are held separately. Risk comfort alone cannot
        determine suitability and has no effect on the assumed return.
      </p>
      {result.ok ? (
        <Notice>Remaining monthly surplus · {rupee(result.value)}</Notice>
      ) : (
        <Notice error>{result.error}</Notice>
      )}
      <Button
        variant="default"
        disabled={!result.ok}
        onClick={() => apply(draft)}
      >
        Apply profile
      </Button>
    </Modal>
  );
}
function EditPlan({
  p,
  close,
  apply,
}: {
  p: Plan;
  close: () => void;
  apply: (p: Plan) => void;
}) {
  const [draft, set] = useState({ ...p }),
    r = attempt(() => simulate(draft));
  return (
    <Modal title="Edit projection assumptions" onClose={close}>
      <PlanFields p={draft} set={set} />
      {!r.ok && <Notice error>{r.error}</Notice>}
      <Button
        className="mt-4"
        variant="default"
        disabled={!r.ok}
        onClick={() => apply(draft)}
      >
        Apply assumptions
      </Button>
    </Modal>
  );
}
function Metric({
  icon: Icon,
  label,
  value,
  hint,
  color,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
  color: string;
}) {
  return (
    <div className="card metric">
      <div className="metrichead">
        <span className={"iconbox " + color}>
          <Icon size={19} />
        </span>
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}
export default function App() {
  const [w, set] = useState(() => initial()),
    [page, setPage] = useState<Page>("Overview"),
    [menu, setMenu] = useState(false),
    [dialog, show] = useState(""),
    [name, setName] = useState(""),
    [id, setId] = useState(""),
    [feedback, notify] = useState("");
  const store = usePlans();
  function go(p: Page) {
    setPage(p);
    setMenu(false);
    notify("");
    window.scrollTo(0, 0);
  }
  function update(p: Partial<Workspace>) {
    set((v) => ({ ...v, ...p, sample: false }));
    notify("");
  }
  function replace(demo: boolean) {
    set(initial(demo));
    setName("");
    setId("");
    show("");
    go("Overview");
  }
  function save() {
    show("save");
    if (!name) setName(w.sample ? "Sample SIP plan" : "My SIP plan");
  }
  const result = attempt(() => simulate(w.plan)),
    available = surplus(w.profile);
  function open(p: Saved) {
    set(structuredClone(p.data));
    setName(p.name);
    setId(p.id);
    go("Overview");
    notify("Opened “" + p.name + "”.");
  }
  const valid = dialog === "save" ? attempt(() => validateWorkspace(w)) : null;
  return (
    <div className="app">
      {menu && (
        <button
          aria-label="Close navigation"
          className="scrim"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <span className="mark">
            <ChartNoAxesCombined size={27} />
          </span>
          <div>
            Smart Investment<strong>Advisor</strong>
          </div>
        </div>
        <div className="navlabel">WORKSPACE</div>
        <nav>
          {nav.map(([n, Icon]) => (
            <button
              key={n}
              aria-current={page === n ? "page" : undefined}
              className={n === page ? "active" : ""}
              onClick={() => go(n)}
            >
              <Icon size={19} />
              {n}
            </button>
          ))}
        </nav>
        <div className="sidebottom">
          <div className="edu">
            <GraduationCap size={22} />
            <b>Educational workspace</b>
            <span>Explore with illustrative projections.</span>
          </div>
          <div className="sideactions">
            <button
              onClick={() => {
                show("sample");
                setMenu(false);
              }}
            >
              <FlaskConical />
              Load sample
            </button>
            <button
              onClick={() => {
                show("reset");
                setMenu(false);
              }}
            >
              <RotateCcw />
              Reset
            </button>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="crumb">
            <button
              className="mobiletoggle"
              aria-label="Open navigation"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <PanelLeft size={17} className="desktopicon" />
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{page}</b>
          </div>
          <div className="local">
            <ShieldCheck size={16} />
            Browser-local
          </div>
        </header>
        <article>
          <div className="pageheading">
            <div>
              <h1>{page === "Overview" ? "Planning overview" : page}</h1>
              <p>{descriptions[page]}</p>
            </div>
            {page !== "Saved Plans" && (
              <Button variant="default" onClick={save}>
                <Bookmark size={16} />
                Save plan
              </Button>
            )}
          </div>
          {feedback && <Notice>{feedback}</Notice>}
          {store.error && <Notice error>{store.error}</Notice>}
          {page === "Overview" && (
            <>
              {result.ok ? (
                <>
                  <section className="hero">
                    <div className="herocontent">
                      <div className="herolabel">
                        <span className="herotag">
                          <FlaskConical size={13} />
                          {w.sample ? "Sample scenario" : "Current scenario"}
                        </span>
                      </div>
                      <h2>Projected ending value</h2>
                      <strong>{rupee(result.value.last.balance)}</strong>
                      <div className="heroparams">
                        <span>
                          <CalendarDays />
                          {horizon(w.plan.months).replace(
                            /^(\d+)y$/,
                            "$1 years",
                          )}
                        </span>
                        <span>
                          <TrendingUp />
                          {w.plan.annual}% annual return
                        </span>
                      </div>
                    </div>
                    <CoinArt />
                  </section>
                  <div className="metrics">
                    <Metric
                      icon={Wallet}
                      label="Monthly contribution"
                      value={rupee(w.plan.monthly)}
                      hint="Starting SIP amount"
                      color="mint"
                    />
                    <Metric
                      icon={Coins}
                      label="Total contributions"
                      value={compact(result.value.last.contributions)}
                      hint="Across the plan duration"
                      color="blue"
                    />
                    <Metric
                      icon={TrendingUp}
                      label={
                        result.value.last.gain < 0
                          ? "Projected loss"
                          : "Projected gain"
                      }
                      value={compact(result.value.last.gain)}
                      hint="Based on assumed return"
                      color="lilac"
                    />
                  </div>
                </>
              ) : (
                <Notice error>
                  {result.error} Edit the inputs in SIP Calculator.
                </Notice>
              )}
              <div className="overviewgrid">
                {result.ok && <Growth rows={result.value.rows} />}
                <section className="card assumptions">
                  <div className="row">
                    <h2>Plan snapshot</h2>
                    <SlidersHorizontal size={18} />
                  </div>
                  <div className="dataitems">
                    {[
                      ["Duration", horizon(w.plan.months)],
                      ["Annual return", w.plan.annual + "%"],
                      ["Annual step-up", w.plan.step + "%"],
                      ["Inflation", w.plan.inflation + "%"],
                      [
                        "Contributions",
                        w.plan.timing === "beginning"
                          ? "Month start"
                          : "Month end",
                      ],
                    ].map(([l, v]) => (
                      <div key={l}>
                        <span>{l}</span>
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>
                  <Button onClick={() => show("assumptions")}>
                    <SlidersHorizontal size={15} />
                    Edit assumptions
                  </Button>
                </section>
              </div>
              <section className="card profile">
                <div className="row">
                  <div>
                    <div className="overline">
                      <Wallet size={15} />
                      MONTHLY BUDGET
                    </div>
                    <h2>Financial profile</h2>
                  </div>
                  <Button onClick={() => show("profile")}>Edit profile</Button>
                </div>
                <div className="budget">
                  {(
                    Object.keys(profileLabels) as (keyof typeof profileLabels)[]
                  )
                    .filter((k) => k !== "savings")
                    .map((k) => (
                      <div key={k}>
                        <small>{profileLabels[k]}</small>
                        <b>{rupee(w.profile[k])}</b>
                      </div>
                    ))}
                  <div className="surplus">
                    <small>Remaining surplus</small>
                    <b>{rupee(available)}</b>
                  </div>
                </div>
                <small>
                  Surplus = income − expenses − repayments − commitments −
                  buffer. Emergency savings of {rupee(w.profile.savings)} stay
                  separate.
                </small>
                {w.plan.monthly > available && (
                  <Notice error>
                    Chosen contribution exceeds your monthly surplus by{" "}
                    {rupee(w.plan.monthly - available)}.
                  </Notice>
                )}
              </section>
            </>
          )}
          {page === "SIP Calculator" && <Calculator w={w} update={update} />}
          {page === "Goal Planner" && <GoalPage w={w} update={update} />}
          {page === "Compare Scenarios" && <Compare w={w} update={update} />}
          {page === "Learn" && <Learn />}
          {page === "Saved Plans" && (
            <SavedPage store={store} open={open} save={save} current={w} />
          )}
          <footer>
            <Info size={16} />
            <span>{limitations}</span>
          </footer>
        </article>
      </main>
      {dialog === "profile" && (
        <EditProfile
          p={w.profile}
          close={() => show("")}
          apply={(profile) => {
            update({ profile });
            show("");
          }}
        />
      )}
      {dialog === "assumptions" && (
        <EditPlan
          p={w.plan}
          close={() => show("")}
          apply={(plan) => {
            update({ plan });
            show("");
          }}
        />
      )}
      {dialog === "save" && (
        <Modal title="Save plan" onClose={() => show("")}>
          <label className="field">
            Plan name
            <input
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <p>
            Saves your profile, SIP, goal, scenarios and simulation events in
            this browser.
          </p>
          {valid && !valid.ok && <Notice error>{valid.error}</Notice>}
          {store.error && <Notice error>{store.error}</Notice>}
          <Button
            variant="default"
            disabled={!name.trim() || !valid?.ok}
            onClick={() => {
              const item = {
                id: id || crypto.randomUUID(),
                name: name.trim(),
                date: new Date().toISOString(),
                data: w,
              };
              if (
                store.persist([
                  ...store.plans.filter((p) => p.id !== item.id),
                  item,
                ])
              ) {
                setId(item.id);
                show("");
                notify("Saved “" + item.name + "”.");
              }
            }}
          >
            <Save />
            Save plan
          </Button>
        </Modal>
      )}
      {(dialog === "reset" || dialog === "sample") && (
        <Modal
          title={
            dialog === "reset"
              ? "Reset current workspace?"
              : "Load sample scenario?"
          }
          onClose={() => show("")}
        >
          <p>
            This replaces your current inputs. You can reopen saved plans from
            Saved Plans.
          </p>
          <div className="actions">
            <Button onClick={() => show("")}>Cancel</Button>
            <Button
              variant="default"
              onClick={() => replace(dialog === "sample")}
            >
              {dialog === "sample" ? "Load sample" : "Reset workspace"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
