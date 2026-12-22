# Due First

Will there be enough cash on the day tuition is due?

In the example, the term ends $310 ahead. On January 8 the student still needs $970. Aid only clears on January 20. Due First lets the student try a different payment date, see how late the aid could be and take a concrete question to the school.

## Open it

Open **Due First.html** in a modern browser with JavaScript enabled. It runs offline. No account, server, package installer or network request is required. Use the HTML file in a browser rather than a Drive or GitHub preview. If starting with just the source, run `node build.cjs` once in a clean project folder. The builder refuses to overwrite an existing file.

## A two-minute check

1. Start with **Pay in full**. Read the cash gap on January 8 and the final balance. Use the right arrow under the graph to see the next deposit. Each step is one transaction.
2. Choose **Try a split**. A hypothetical $1,200 moves to January 22. A $35 fee is charged on January 8. The new low is $195 and the final balance is $275.
3. Choose **Test the minimum**. Paying $1,005 later leaves exactly zero at the low point. Moving even one cent less fails.
4. Choose **Keep some cash aside**, enter 100, and try $1,105 later. Zero now means that the $100 cushion stays intact.
5. Move the aid slider to one day late, then two. The model pays bills before deposits that arrive on the same day, so the January 22 deposit misses the cutoff. At five days late, try January 26.
6. Open **Questions for my school**. The note leaves out the student’s cash balance and other spending. Nothing is sent. Try **Without aid**. The term can now end in deficit even if a payment date changes.

**Use my numbers** starts a blank plan after confirmation. Select a transaction to edit or remove it. Add income or expenses individually. All amounts are CAD. Reloading restores the example and discards edits. Do not enter account numbers, identification or private records.

## What the figures mean

The dates, student, costs and split in the example are fictional. This is a calendar exercise, not a payment agreement, financial recommendation or estimate of eligibility. A school may have no split option. Check actual amounts, due dates and conditions directly with the school or aid provider. Only enter a school credit once it has reduced the bill. Enter only the cash coming to the bank as a deposit.

- Opening cash minus the amount set aside is available before the first transaction. Credits already applied reduce only tuition. A fee is charged on the original due date only in split mode.
- Amounts are parsed as whole cents. Dates use validated ISO calendar days, UTC arithmetic and no clock time. Within a date, all bills precede deposits. This is a conservative assumption, independent of bank processing order.
- The lowest running balance measures the deepest gap. A negative point is money still needed, never a claim that a bank would allow an overdraft.
- Between due date A and later date B, a split raises each balance by the amount moved minus the fee. Before A it changes nothing. From B onward it reduces the original balance by the fee. So the minimum is the largest deficit in that middle interval after the fee, provided the outside intervals are affordable. There is a separate check at B even if the old schedule had no event there.
- If the second payment is too early, the first useful later date must follow an inflow. The solver checks the day after each later deposit in order. The outcome is only a possible date to ask about. It does not check weekends, holidays, policies or approval.
- To find the latest workable deposit date, remove cash aid and locate the first uncovered bill. If the missing amount never exceeds the deposit, the last safe date is the preceding calendar day. A bigger gap cannot be fixed solely by accelerating that deposit.

Up to 60 added transactions, one main bill, one bank aid deposit, one optional split and one flat fee are supported. Extra deposits can be entered as income. The slider tests a delay of up to 30 days. The graph uses equal spacing for transactions. It does not accrue interest or penalties. The offline model does not connect to banks, a university, GradBuddy or a payment service.

## Verification

Use Node's built-in runner with `node --test test.cjs`. A second implementation groups expenses and deposits into daily buckets and enumerates every nonzero cent split on 1,200 small seeded budgets, checking balances and dates. Cases also cover credits, exclusion, cushions, leap dates, the second payment on an empty day and the one-cent boundary.

The optional `node browser.cjs` suite uses Playwright and Chromium. It tests the compiled app when present and checks it against a fresh build. The suite runs with networking disabled and fails on unexpected requests. It exercises keyboard and touch input, add, edit, removal, resets and responsive layouts from 320 to 1,440 CSS pixels. BROWSER_FILE may name an existing Chromium executable.

## Files and credits

- `core.js` contains the calculation and solver. `visual.js` draws the SVG. `ui.js`, `index.src.html` and `design.css` supply the controls, text and design. `build.cjs` combines them into one document.
- `art.cjs` draws the cover. `demo.cjs` uses the running app with synthetic data, drawn cursor cues and text captions. Use `node demo.cjs --script` for the shot list, `--proof` to check the frames or no flag to render in a clean folder. Optional production tools are Node, Playwright 1.62.1, Chromium, @napi-rs/canvas 0.1.100 and FFmpeg with libx264. The artwork uses system fonts including Iowan Old Style, Helvetica Neue and Menlo. Rendering may vary with installed fonts. The app itself has no third-party runtime dependencies.
- The distinction between a payment to a school and money received by a student is informed by [Alberta Student Aid’s disbursement guidance](https://studentaid.alberta.ca/policy/student-aid-policy-manual/full-time-student-loans-and-grants/disbursements/). An example of where to check real dates is [Memorial University's finance office](https://mun.ca/finance/financial-services/cashiers-office-and-student-account-enquiries/important-dates/). The sample does not reproduce a school's policies.
- OpenAI Codex helped conceive the project and produced the initial implementation, tests, artwork, submission writing and demonstration. The calculator uses deterministic arithmetic. No generative model sees a student's entries. No claim of a school partnership, user study, sponsor API integration or measured financial outcome is made.
