import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  simulate,
  solve,
  surplus,
  rupee,
  compact,
  horizon,
  sample,
  type Goal,
  type Plan,
} from "./finance";
import { attempt, type Workspace } from "./data";
import { Metrics } from "./Calculator";
import { Num, PlanFields, Button, Growth, Notice } from "./ui";
export function GoalPage({
  w,
  update,
}: {
  w: Workspace;
  update: (s: Partial<Workspace>) => void;
}) {
  const g = w.goal,
    set = (patch: Partial<Goal>) => update({ goal: { ...g, ...patch } });
  const result = attempt(() => {
    const ans = solve(g);
    const chosen = simulate({ ...g.plan, monthly: w.plan.monthly }).last
      .balance;
    return { ...ans, chosen };
  });
  const longer = attempt(() =>
    solve({ ...g, plan: { ...g.plan, months: g.plan.months + 24 } }),
  );
  return (
    <>
      <section className="card">
        <h2>Goal details</h2>
        <div className="fields">
          <label className="field">
            Goal name
            <input
              value={g.name}
              maxLength={100}
              onChange={(e) => set({ name: e.target.value })}
            />
          </label>
          <Num
            label="Goal amount"
            value={g.amount}
            unit="₹"
            onChange={(amount) => set({ amount })}
          />
          <label className="field">
            Amount expressed in
            <select
              value={g.today ? "today" : "future"}
              onChange={(e) => set({ today: e.target.value === "today" })}
            >
              <option value="today">Today’s rupees</option>
              <option value="future">Future rupees</option>
            </select>
          </label>
        </div>
        <h3>Goal assumptions</h3>
        <PlanFields goal p={g.plan} set={(plan) => set({ plan })} />
      </section>
      {!g.name.trim() ? (
        <Notice error>Enter a name for your goal.</Notice>
      ) : !result.ok ? (
        <Notice error>{result.error}</Notice>
      ) : (
        <section className="card">
          <h2>{g.name} projection</h2>
          <Metrics
            items={[
              ["Future target", compact(result.value.target)],
              ["Required starting SIP", rupee(result.value.required)],
              ["Monthly surplus", rupee(surplus(w.profile))],
            ]}
          />
          <Notice>
            {result.value.required === 0
              ? "Your existing earmarked investment is sufficient under these assumptions."
              : result.value.required <= surplus(w.profile)
                ? "The required starting contribution fits your current surplus."
                : "The required starting contribution exceeds your surplus by " +
                  rupee(result.value.required - surplus(w.profile)) +
                  "."}
          </Notice>
          <h3>Alternative scenarios</h3>
          <p>
            At your chosen SIP of <b>{rupee(w.plan.monthly)}</b>, the projected
            ending value is <b>{rupee(result.value.chosen)}</b>, a{" "}
            {result.value.chosen >= result.value.target
              ? "projected excess"
              : "projected shortfall"}{" "}
            of{" "}
            <b>{rupee(Math.abs(result.value.chosen - result.value.target))}</b>.
          </p>
          {longer.ok && (
            <p>
              With two additional years, the required starting SIP becomes{" "}
              <b>{rupee(longer.value.required)}</b> for a future target of{" "}
              {rupee(longer.value.target)}.
            </p>
          )}
        </section>
      )}
    </>
  );
}
export function Compare({
  w,
  update,
}: {
  w: Workspace;
  update: (s: Partial<Workspace>) => void;
}) {
  const [index, select] = useState(0),
    i = Math.min(index, w.scenarios.length - 1),
    plans = w.scenarios;
  const scenarios = (p: Plan[]) => update({ scenarios: p });
  const results = attempt(() => plans.map((p) => simulate(p)));
  return (
    <>
      <section className="card">
        <div className="row">
          <h2>Scenario assumptions</h2>
          <Button
            disabled={plans.length === 3}
            onClick={() => {
              scenarios([...plans, { ...plans[i] }]);
              select(plans.length);
            }}
          >
            <Plus />
            Add scenario
          </Button>
        </div>
        <div className="tabs">
          {plans.map((_, j) => (
            <button
              key={j}
              onClick={() => select(j)}
              className={i === j ? "selected" : ""}
            >
              Scenario {String.fromCharCode(65 + j)}
            </button>
          ))}
        </div>
        <PlanFields
          key={i}
          p={plans[i]}
          set={(p) => scenarios(plans.map((s, j) => (i === j ? p : s)))}
        />
        {plans.length > 1 && (
          <Button
            className="mt-4"
            onClick={() => {
              scenarios(plans.filter((_, j) => i !== j));
              select(0);
            }}
          >
            <Trash2 />
            Remove scenario
          </Button>
        )}
      </section>
      {!results.ok ? (
        <Notice error>{results.error}</Notice>
      ) : (
        <>
          <Growth
            heading="Scenario growth"
            rows={results.value[0].rows}
            alternate={results.value.map((r, j) => ({
              name: "Scenario " + String.fromCharCode(65 + j),
              rows: r.rows,
            }))}
          />
          <section className="card">
            <h2>Side-by-side comparison</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Measure</th>
                    {plans.map((_, j) => (
                      <th key={j}>Scenario {String.fromCharCode(65 + j)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    "Starting contribution",
                    "Duration",
                    "Annual return",
                    "Annual increase",
                    "Total contributions",
                    "Ending value",
                    "Gain / loss",
                    "Today’s value",
                  ].map((l, k) => (
                    <tr key={l}>
                      <td>{l}</td>
                      {plans.map((p, j) => {
                        const r = results.value[j].last;
                        return (
                          <td key={j}>
                            {
                              [
                                rupee(p.monthly),
                                horizon(p.months),
                                p.annual + "%",
                                p.step + "%",
                                rupee(r.contributions),
                                rupee(r.balance),
                                rupee(r.gain),
                                rupee(r.real),
                              ][k]
                            }
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
export function Learn() {
  const example = {
    ...sample,
    existing: 10000,
    months: 12,
    monthly: 1000,
    annual: 0,
    inflation: 0,
  };
  return (
    <>
      <section className="card">
        <h2>Planning essentials</h2>
        {[
          [
            "What is a SIP?",
            "A systematic investment plan is a method of contributing a regular amount. The underlying investment determines risk, fees and actual outcomes.",
          ],
          [
            "How compounding works",
            "Each month, growth applies to the balance already accumulated, including earlier gains. Negative returns reduce the balance.",
          ],
          [
            "Nominal and inflation-adjusted value",
            "Nominal value is the rupee amount at the end of the plan. Today’s value discounts that amount by inflation to estimate its purchasing power.",
          ],
          [
            "Beginning or end of month",
            "A beginning-of-month payment experiences that month’s growth. An end-of-month payment first experiences growth in the following month.",
          ],
          [
            "Annual step-ups",
            "An annual increase of 10% turns a ₹10,000 monthly contribution into ₹11,000 in month 13 and ₹12,100 in month 25.",
          ],
          [
            "Assumed and actual returns",
            "An assumed return is a planning input. Actual monthly returns fluctuate. A constant effective monthly rate simplifies the calculation.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="card">
        <h2>Worked example</h2>
        <p>
          Start with ₹10,000 and contribute ₹1,000 at the beginning of each
          month for one year. With zero return, inflation and step-up, twelve
          payments add ₹12,000.
        </p>
        <Metrics
          items={[
            ["Engine ending value", rupee(simulate(example).last.balance)],
            ["Gain", rupee(simulate(example).last.gain)],
          ]}
        />
      </section>
      <section className="card">
        <h2>Glossary</h2>
        {[
          [
            "Surplus",
            "Income left after expenses, repayments, commitments and your chosen cash buffer.",
          ],
          [
            "Effective annual return",
            "The total growth rate over one year, including compounding.",
          ],
          [
            "Principal",
            "Money you contribute, including any existing invested amount.",
          ],
          ["Cash buffer", "Income you reserve for flexibility each month."],
          [
            "Lakh and crore",
            "One lakh is ₹1,00,000. One crore is ₹1,00,00,000.",
          ],
        ].map(([a, b]) => (
          <p key={a}>
            <b>{a}</b> · {b}
          </p>
        ))}
      </section>
    </>
  );
}
