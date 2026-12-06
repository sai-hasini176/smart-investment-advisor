import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  compact,
  horizon,
  rupee,
  yearly,
  type Plan,
  type Row,
} from "./finance";
import { Button } from "./components/ui/button";
export { Button };
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal" aria-describedby={undefined}>
          <div className="row">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button aria-label="Close dialog">
                <X size={17} />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Num({
  label,
  value,
  onChange,
  unit,
  min = 0,
  max,
  step = "any",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: string;
}) {
  return (
    <label className="field">
      {label}
      <span>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.valueAsNumber)}
        />
        {unit && <small>{unit}</small>}
      </span>
    </label>
  );
}
export function PlanFields({
  p,
  set,
  goal = false,
}: {
  p: Plan;
  set: (p: Plan) => void;
  goal?: boolean;
}) {
  const [years, setYears] = useState(Math.floor(p.months / 12)),
    [months, setMonths] = useState(p.months % 12);
  const num = (
    label: string,
    k: "monthly" | "annual" | "existing" | "step" | "inflation",
    unit: string,
    min = 0,
  ) => (
    <Num
      label={label}
      value={p[k]}
      onChange={(v) => set({ ...p, [k]: v })}
      unit={unit}
      min={min}
    />
  );
  function changeDuration(y: number, m: number) {
    setYears(y);
    setMonths(m);
    set({
      ...p,
      months:
        Number.isInteger(y) && y >= 0 && Number.isInteger(m) && m >= 0 && m < 12
          ? y * 12 + m
          : NaN,
    });
  }
  return (
    <div className="fields">
      {!goal && num("Starting monthly contribution", "monthly", "₹")}
      {num(
        goal ? "Amount earmarked for goal" : "Existing invested amount",
        "existing",
        "₹",
      )}
      <Num
        label="Duration · years"
        value={years}
        onChange={(v) => changeDuration(v, months)}
        unit="yr"
        step="1"
      />
      <Num
        label="Additional months (0–11)"
        value={months}
        onChange={(v) => changeDuration(years, v)}
        unit="mo"
        step="1"
        max={11}
      />
      {num("Assumed annual return", "annual", "%", -99.999999)}
      {num("Annual contribution increase", "step", "%")}
      {num("Annual inflation", "inflation", "%")}
      <label className="field">
        Contribution timing
        <select
          value={p.timing}
          onChange={(e) =>
            set({ ...p, timing: e.target.value as Plan["timing"] })
          }
        >
          <option value="beginning">Beginning of month</option>
          <option value="end">End of month</option>
        </select>
      </label>
    </div>
  );
}
export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <p
      role={error ? "alert" : undefined}
      className={"notice " + (error ? "error" : "")}
    >
      {children}
    </p>
  );
}
export function Growth({
  rows,
  alternate,
  heading = "Growth projection",
}: {
  rows: Row[];
  alternate?: { name: string; rows: Row[] }[];
  heading?: string;
}) {
  const [freq, setFreq] = useState("Yearly");
  const series = alternate || [
    { name: "Projected value", rows },
    { name: "Contributions", rows },
  ];
  const colors = ["#008f82", "#7995cd", "#ac72be"];
  const longest = series.reduce((a, b) =>
    a.rows.length >= b.rows.length ? a : b,
  ).rows;
  const points = (freq === "Yearly" ? yearly(longest) : longest).map(
    (r) => r.month,
  );
  if (freq === "Yearly") series.forEach((s) => points.push(s.rows.length - 1));
  const data = [...new Set(points)]
    .sort((a, b) => a - b)
    .map((month) =>
      Object.fromEntries([
        ["month", month],
        ...series.map((s, i) => [
          "s" + i,
          !alternate && i === 1
            ? s.rows[month]?.contributions
            : s.rows[month]?.balance,
        ]),
      ]),
    );
  return (
    <section className="card chart">
      <div className="row">
        <h2>{heading}</h2>
        <select
          aria-label="Chart interval"
          value={freq}
          onChange={(e) => setFreq(e.target.value)}
        >
          <option>Yearly</option>
          <option>Monthly</option>
        </select>
      </div>
      <div className="legend">
        {series.map((s, i) => (
          <span key={i}>
            <i style={{ background: colors[i] }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ left: 0, right: 12, top: 12, bottom: 2 }}
          >
            <defs>
              <linearGradient id="area-teal" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#39b7a5" stopOpacity=".30" />
                <stop offset="1" stopColor="#6cccbc" stopOpacity=".035" />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 4"
              stroke="#dfe6e8"
            />
            <XAxis
              type="number"
              domain={[0, "dataMax"]}
              dataKey="month"
              tickFormatter={(m) => horizon(m)}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12 }}
              allowDecimals={false}
            />
            <YAxis
              width={65}
              tickFormatter={compact}
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              labelFormatter={(m) => "Month " + m}
              formatter={(v: number) => rupee(v)}
            />
            {series.map((s, i) => (
              <Area
                key={i}
                type="monotone"
                name={s.name}
                dataKey={"s" + i}
                isAnimationActive={false}
                stroke={colors[i]}
                strokeWidth={2.7}
                strokeDasharray={!alternate && i === 1 ? "6 5" : undefined}
                fill={i === 0 ? "url(#area-teal)" : "transparent"}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
export function CoinArt() {
  const stacks = [
    [120, 140, 3],
    [215, 125, 5],
    [310, 110, 8],
  ] as const;
  return (
    <svg className="coin-art" viewBox="0 0 430 210" aria-hidden="true">
      <defs>
        <linearGradient id="metal">
          <stop stopColor="#098a82" />
          <stop offset=".52" stopColor="#62d8bd" />
          <stop offset="1" stopColor="#118f83" />
        </linearGradient>
        <linearGradient id="coinTop" x2="1" y2="1">
          <stop stopColor="#b1f0d7" />
          <stop offset="1" stopColor="#54c9ad" />
        </linearGradient>
        <pattern id="iso" width="66" height="32" patternUnits="userSpaceOnUse">
          <path
            d="M0 0L66 32M66 0L0 32"
            stroke="#86e1c9"
            strokeWidth=".65"
            opacity=".18"
          />
        </pattern>
      </defs>
      <path d="M0 110L200 10 430 112 230 210Z" fill="url(#iso)" />
      {stacks.map(([x, y, n]) => (
        <g key={x} transform={"translate(" + x + " " + y + ")"}>
          <ellipse cy="8" rx="48" ry="16" fill="#052e36" opacity=".42" />
          {Array.from({ length: n }, (_, i) => (
            <g key={i} transform={"translate(0 " + -i * 7 + ")"}>
              <path
                d="M-40 -2v6a40 15 0 0 0 80 0v-6"
                fill="url(#metal)"
                stroke="#1b837c"
                strokeWidth="1"
              />
              <ellipse
                cy="-2"
                rx="40"
                ry="15"
                fill="url(#coinTop)"
                stroke="#84d8be"
              />
              {i === n - 1 && (
                <>
                  <ellipse
                    cy="-2"
                    rx="32"
                    ry="11"
                    fill="none"
                    stroke="#258e7b"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    transform="skewX(-16) scale(1 .65)"
                    fill="#198b79"
                    fontSize="29"
                    fontWeight="bold"
                  >
                    ₹
                  </text>
                </>
              )}
            </g>
          ))}
        </g>
      ))}
      {[
        [75, 81],
        [355, 29],
        [365, 125],
      ].map(([x, y]) => (
        <path
          key={x}
          d={"M" + x + " " + (y - 5) + "q0 5 5 5q-5 0 -5 5q0 -5 -5 -5q5 0 5 -5"}
          fill="#b2e9d4"
        />
      ))}
    </svg>
  );
}
