import { useState } from "react";
import { Download, Printer, SlidersHorizontal } from "lucide-react";
import {
  simulate,
  compact,
  rupee,
  tableRows,
  surplus,
  type Plan,
  type Events,
  type Row,
} from "./finance";
import { attempt, download, type Workspace } from "./data";
import { Button, Growth, Num, Notice, PlanFields } from "./ui";
export const limitations =
  "Educational projection using constant monthly returns. Taxes, fees, exit loads and changing product-specific rules are excluded. Actual outcomes vary.";
export function Metrics({ items }: { items: [string, string][] }) {
  return (
    <div className="results">
      {items.map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
function eventDescription(e: Events) {
  return (
    [
      e.pause ? "Pause months " + e.pause.join("–") : "",
      e.increase
        ? "Add ₹" +
          e.increase.amount +
          " monthly from month " +
          e.increase.month
        : "",
      e.withdrawal
        ? "Withdraw ₹" +
          e.withdrawal.amount +
          " after month " +
          e.withdrawal.month +
          " growth and contributions"
        : "",
    ]
      .filter(Boolean)
      .join(". ") || "None"
  );
}
function reportInfo(p: Plan, r: Row, e: Events, date: string) {
  return [
    ["Calculation date", date],
    ["Starting monthly contribution INR", p.monthly],
    ["Existing investment INR", p.existing],
    ["Duration months", p.months],
    ["Effective annual return %", p.annual],
    ["Annual step-up %", p.step],
    ["Effective annual inflation %", p.inflation],
    ["Timing", p.timing + " of month"],
    ["Simulation events", eventDescription(e)],
    ["Total contributions INR", r.contributions],
    ["Ending balance INR", r.balance],
    ["Gain or loss INR", r.gain],
    ["Ending balance in today’s INR", r.real],
    ["Limitations", limitations],
  ];
}
export function Report({
  p,
  rows,
  events,
}: {
  p: Plan;
  rows: Row[];
  events: Events;
}) {
  const [period, setPeriod] = useState("Yearly"),
    [page, setPage] = useState(0);
  const list = tableRows(rows, period),
    current = Math.min(page, Math.floor((list.length - 1) / 12)),
    date = new Date().toLocaleDateString("en-IN", { dateStyle: "long" });
  const info = reportInfo(p, rows[rows.length - 1], events, date);
  const headings = [
    "Month ending",
    "Opening balance",
    "Contribution",
    "Withdrawal",
    "Total contributions",
    "Ending value",
    "Gain / loss",
    "Today’s value",
  ];
  const values = (r: Row) => [
    r.month,
    r.opening,
    r.payment,
    r.withdrawn,
    r.contributions,
    r.balance,
    r.gain,
    r.real,
  ];
  function csv() {
    const lines = [
      ["Smart Investment Advisor · " + period + " projection"],
      ...info,
      [],
      headings,
      ...list.map((r) => values(r).map((x, i) => (i ? x.toFixed(2) : x))),
    ];
    download(
      "sip-" + period.toLowerCase() + ".csv",
      "\uFEFF" +
        lines
          .map((l) =>
            l.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
          )
          .join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  return (
    <section className="card report">
      <div className="print-only">
        <h1>Smart Investment Advisor</h1>
        <p>{period} projection report</p>
        {info.map(([k, v]) => (
          <p key={k}>
            {k} · {v}
          </p>
        ))}
      </div>
      <div className="row">
        <h2>Projection table</h2>
        <div className="actions">
          <select
            aria-label="Table interval"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setPage(0);
            }}
          >
            <option>Yearly</option>
            <option>Monthly</option>
          </select>
          <Button onClick={csv}>
            <Download />
            CSV
          </Button>
          <Button onClick={() => window.print()}>
            <Printer />
            Print / PDF
          </Button>
        </div>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headings.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((r, i) => (
              <tr
                key={r.month}
                className={Math.floor(i / 12) === current ? "" : "print-row"}
              >
                {values(r).map((v, j) => (
                  <td key={j}>{j ? rupee(v) : v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length > 12 && (
        <div className="row pagination">
          <Button disabled={!current} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <small>
            Page {current + 1} of {Math.ceil(list.length / 12)}
          </small>
          <Button
            disabled={(current + 1) * 12 >= list.length}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </section>
  );
}
export function Calculator({
  w,
  update,
}: {
  w: Workspace;
  update: (s: Partial<Workspace>) => void;
}) {
  const [tab, setTab] = useState("Projection"),
    p = w.plan,
    e = w.events;
  const baseline = attempt(() => simulate(p)),
    modified = attempt(() => simulate(p, e)),
    active = tab === "What-if simulator" ? modified : baseline;
  const setEvents = (v: Events) => update({ events: v });
  const updatePlan = (plan: Plan) => update({ plan });
  return (
    <>
      <div className="tabs">
        {["Projection", "What-if simulator"].map((s) => (
          <button
            key={s}
            className={s === tab ? "selected" : ""}
            onClick={() => setTab(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {tab === "Projection" ? (
        <section className="card">
          <h2>
            <SlidersHorizontal />
            SIP inputs & assumptions
          </h2>
          <PlanFields p={p} set={updatePlan} />
          {p.monthly > surplus(w.profile) && (
            <Notice error>
              Contribution exceeds your monthly surplus by{" "}
              {rupee(p.monthly - surplus(w.profile))}.
            </Notice>
          )}
        </section>
      ) : (
        <section className="card">
          <h2>Change the contribution schedule</h2>
          <p>
            Each month, apply the annual step-up, add the fixed increase, then
            apply the pause. Apply growth and contributions in the selected
            timing order. Deduct the withdrawal last.
          </p>
          {(["pause", "increase", "withdrawal"] as const).map((k) => (
            <div key={k} className="event">
              <label>
                <input
                  type="checkbox"
                  checked={!!e[k]}
                  onChange={(v) =>
                    setEvents({
                      ...e,
                      [k]: v.target.checked
                        ? k === "pause"
                          ? [1, 1]
                          : { month: 1, amount: 0 }
                        : undefined,
                    })
                  }
                />
                {
                  {
                    pause: "Pause contributions",
                    increase: "Increase monthly contribution",
                    withdrawal: "Make a one-time withdrawal",
                  }[k]
                }
              </label>
              {e[k] && (
                <div className="fields">
                  {k === "pause" && e.pause ? (
                    <>
                      <Num
                        label="First paused month"
                        value={e.pause[0]}
                        onChange={(v) =>
                          setEvents({ ...e, pause: [v, e.pause![1]] })
                        }
                      />
                      <Num
                        label="Last paused month"
                        value={e.pause[1]}
                        onChange={(v) =>
                          setEvents({ ...e, pause: [e.pause![0], v] })
                        }
                      />
                    </>
                  ) : k !== "pause" && e[k] ? (
                    <>
                      <Num
                        label="Event month"
                        value={e[k]!.month}
                        onChange={(v) =>
                          setEvents({ ...e, [k]: { ...e[k], month: v } })
                        }
                      />
                      <Num
                        label={
                          k === "increase"
                            ? "Additional amount each month"
                            : "Withdrawal amount"
                        }
                        unit="₹"
                        value={e[k]!.amount}
                        onChange={(v) =>
                          setEvents({ ...e, [k]: { ...e[k], amount: v } })
                        }
                      />
                    </>
                  ) : null}
                </div>
              )}
            </div>
          ))}
          <small>
            This simplified withdrawal model excludes actual redemption rules
            and market-price movements.
          </small>
        </section>
      )}
      {!active.ok ? (
        <Notice error>{active.error}</Notice>
      ) : (
        <>
          <section className="card">
            <h2>
              {tab === "Projection"
                ? "Projection results"
                : "Modified projection"}
            </h2>
            <Metrics
              items={[
                ["Ending value", compact(active.value.last.balance)],
                [
                  "Total contributions",
                  compact(active.value.last.contributions),
                ],
                ["Gain / loss", compact(active.value.last.gain)],
                ["Today’s value", compact(active.value.last.real)],
              ]}
            />
            {tab === "Projection" &&
            active.value.last.balance > 0 &&
            active.value.last.gain >= 0 ? (
              <>
                <div className="splitbar">
                  <i
                    style={{
                      width:
                        (100 * active.value.last.contributions) /
                          active.value.last.balance +
                        "%",
                    }}
                  />
                </div>
                <small>
                  Contributions{" "}
                  {Math.round(
                    (100 * active.value.last.contributions) /
                      active.value.last.balance,
                  )}
                  % · Estimated gains{" "}
                  {Math.round(
                    (100 * active.value.last.gain) / active.value.last.balance,
                  )}
                  %
                </small>
              </>
            ) : tab === "Projection" && active.value.last.gain < 0 ? (
              <Notice>
                Projected loss of {rupee(-active.value.last.gain)} relative to
                contributions.
              </Notice>
            ) : null}
            {tab !== "Projection" && baseline.ok && (
              <Notice>
                Baseline {rupee(baseline.value.last.balance)} · Change in ending
                value{" "}
                {rupee(active.value.last.balance - baseline.value.last.balance)}
              </Notice>
            )}
          </section>
          <Growth
            rows={active.value.rows}
            alternate={
              tab !== "Projection" && baseline.ok
                ? [
                    { name: "Modified", rows: active.value.rows },
                    { name: "Baseline", rows: baseline.value.rows },
                  ]
                : undefined
            }
          />
          <Report
            p={p}
            rows={active.value.rows}
            events={tab === "Projection" ? {} : e}
          />
        </>
      )}
    </>
  );
}
