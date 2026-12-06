# Smart Investment Advisor

A browser-local workspace for educational SIP and goal planning in India. It opens with a labelled, editable sample. Choose **Reset** for a blank financial profile or **Load sample** to restore the example.

## Run locally

Use Node.js 22.12 or newer and npm. From the project directory:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Installing dependencies requires internet access. After installation the development server and calculations work locally. The production build includes fonts, charts and icons. No runtime API calls, credentials, backend or AI model are required.

```sh
npm run test       # Vitest, one pass
npm run typecheck  # strict TypeScript checks
npm run build      # type checking and production assets in dist/
```

Serve the contents of dist/ with any static HTTP server. Each browser origin has its own saved-plan collection.

## Using the workspace

| Section           | What you can do                                                                                                                                                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview          | Review the baseline, edit SIP assumptions and enter a financial profile. The monthly surplus subtracts essentials, debt repayments, commitments and the desired buffer from take-home income. Emergency savings are recorded separately. Risk comfort does not set returns or determine suitability. |
| SIP Calculator    | Set the starting SIP, existing investment, whole years and additional months, effective annual return, annual step-up, inflation and payment timing. View monthly or yearly charts and tables. The breakdown uses a positive stacked bar or a loss amount.                                           |
| What-if simulator | Within SIP Calculator, set an inclusive pause, a fixed monthly increase or a one-time withdrawal. Inspect the change relative to the baseline and export the modified schedule.                                                                                                                      |
| Goal Planner      | Name a goal, enter its horizon and choose today's or future rupees. Set assumptions and earmarked capital independently of the baseline. Compare the required SIP with surplus, the chosen SIP's shortfall or excess, and a two-year extension when available.                                       |
| Compare Scenarios | Edit one to three independent scenarios. The chart stops each series at its own horizon. The table includes nominal and inflation-adjusted outcomes.                                                                                                                                                 |
| Saved Plans       | Save a named snapshot, reopen it and save edits, duplicate or confirm deletion. Import versioned JSON as new copies, export all saved plans or export the current workspace.                                                                                                                         |
| Learn             | Explore compounding, timing, step-ups and purchasing power through plain-language explanations, a glossary and an engine-backed example.                                                                                                                                                             |

CSV and browser-print reports use the selected baseline or modified projection and table interval. They include the inputs, assumptions, timing, events, results, date and educational-use wording. Printing includes every period even when the screen table is paginated. Choose **Save as PDF** in the browser's print dialog.

## Calculation method

Percentages become decimals before calculation. Let r be the effective annual return, i the annual inflation rate, s the annual step-up and m the one-based month index. Existing capital is the opening balance at month zero.

- Monthly growth factor: f = (1 + r)^(1/12). The monthly rate is f − 1.
- Scheduled payment: C(m) = starting SIP × (1 + s)^floor((m − 1)/12). The first increase applies in month 13.
- Beginning of month (default): closing balance = (opening balance + payment) × f.
- End of month: closing balance = opening balance × f + payment.
- Today's value: closing balance / (1 + i)^(m/12).
- Total contributions include opening capital and actual payments. Gain or loss equals closing balance plus cumulative withdrawals minus total contributions.

The simulator first computes the scheduled step-up. It adds the fixed extra amount from its selected month onward, then sets the payment to zero during the pause. The fixed extra is not itself stepped up. It applies payment and growth in the selected timing order, then deducts the withdrawal. A withdrawal exceeding that month's available balance produces a validation message.

A target stated in today's rupees is multiplied by (1 + i)^(months/12). The solver first tests a zero contribution, then brackets the required starting SIP by doubling a bounded upper limit and bisects up to 100 times. It returns the upper bound. Calculations retain floating-point precision until display. Regression tests reproduce ordinary goal targets within ₹0.01. Precision at extreme magnitudes is limited by IEEE-754 arithmetic.

### Independently checked example

For ₹10,000 paid at the beginning of each month for 120 months, a 12% effective annual return, zero opening capital and zero step-up, a separate 50-digit decimal calculation of the annuity-due formula gives:

```text
f = 1.12^(1/12)
ending value = 10,000 × f × (f^120 − 1) / (f − 1)
             = ₹22,40,358.895594636…
contributions = ₹12,00,000
projected gain = ₹10,40,358.895594636…
```

The monthly simulation is tested against this benchmark to within one paisa.

## Limits and data handling

The model uses constant monthly growth. Market returns fluctuate. Taxes, fees, exit loads and changing product rules are excluded. Simulated withdrawals are bookkeeping events and do not model redemption terms or market-price changes. There are no investment product recommendations or live prices.

Inputs must be finite. Supported horizons cover 1–1,200 whole months. Return assumptions are greater than −100% and at most 100%. Inflation and annual increases range from 0–100%. Individual cash inputs are between ₹0 and ₹10 billion. The upper bounds keep unsupported calculations explicit.

Explicitly saved plans are stored under smart-investment-advisor.plans.v1 in localStorage. Editing a workspace keeps a draft in memory until saved. JSON files use a version 1 envelope with a plans array. Imports validate the file before writing and assign fresh IDs. A collection supports up to 200 plans and a 3 MB import limit. Unavailable storage, damaged data or a rejected write produces an error. Export the current workspace as JSON to keep a backup. Clearing browser data can erase saved plans. Local storage and JSON exports are unencrypted. The app has no account system and collects no bank credentials, account numbers, PAN or Aadhaar.

## Source layout

- src/finance.ts — typed validation, simulations, goal solver, aggregation and currency formatting.
- src/finance.test.ts — numerical, boundary, event and saved-data tests.
- src/data.ts and src/Saved.tsx — workspace schema, versioned backups and local persistence.
- src/App.tsx — navigation, financial profile and overview.
- src/Calculator.tsx — simulator, data tables, CSV and print reports.
- src/Planning.tsx — goals, scenarios and learning content.
- src/ui.tsx and src/components/ui/ — shared forms, Recharts, shadcn/ui-style Radix components and dashboard illustration.
- src/styles.css — Tailwind entry, dashboard styling and print styles.
