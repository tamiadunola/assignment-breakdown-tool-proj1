# Assignment Breakdown

A small web app that helps students turn a big assignment into small, doable steps, then spread those steps across the days before the deadline. It can also read a course syllabus PDF and pull out the due dates, entirely in the browser. Use it as a guest straight away, or create an account to keep your assignments in sync across devices.

![Assignment Breakdown on desktop](docs/screenshot-desktop.png)

## What it does

- **Add an assignment** with a name, an optional description and a deadline.
- **Start from a template** (Essay, Lab report, Presentation, Coding project) to get a ready-made list of steps, or start empty.
- **Add steps** one at a time, or **paste an outline**. The app strips bullets and numbers, skips duplicates, and sorts steps into a sensible order (research → plan → write → revise → proofread → submit). It understands word forms like *writing* and *drafted*.
- **Edit** an assignment's name, deadline and description, or the text of any step.
- **Tick steps off** and watch the progress bar fill. You get a short cheer for each step and a bigger one when the assignment is complete.
- **Plan my days** gives each unfinished step a "Do by" date, spread evenly from today to the day before the deadline. Steps added later show "No date yet". Overdue assignments get a notice asking for a new deadline instead.
- **Deadline badges** show days left, *Due tomorrow*, *Overdue* or *Complete*.
- **Due-soon banner** at the top lists anything overdue or due within 3 days, with the same wording as the badges.
- **Add to calendar** downloads an `.ics` file for any deadline, which Google Calendar, Apple Calendar and Outlook can import.
- **Import from a syllabus:** upload a course syllabus PDF and the app finds the due dates (see below).
- Everything is **saved in your browser** (`localStorage`). No account and no server. If the saved data is ever damaged, the app starts fresh instead of crashing.
- Dark theme with a soft pink accent and gold for "finished". Every text colour meets the WCAG AA contrast minimum, and the layout works on phones.

<img src="docs/screenshot-phone.png" alt="Assignment Breakdown on a phone" width="260">

## Accounts and cloud saving

- **Guest mode (no sign-in):** everything is saved in this browser, as before. Try it right away.
- **With an account:** sign up with email and password, confirm your email, and log in. Your assignments are saved to the cloud ([Supabase](https://supabase.com)), so they appear on any device where you log in. The bar at the top always shows where your work is saved and whether the last save worked.
- **Importing:** after you first log in, if this browser has guest assignments, the app *asks* whether to import them into your account. Nothing moves until you click Import. Duplicates are skipped, and the browser's copy is kept.
- **If a save fails** (for example, you're offline), your changes stay on screen with a "Couldn't save" message and a **Try again** button.
- **Privacy:** each person can only ever read or change their own rows. This is enforced inside the database by Row Level Security, not just by the app; see [DECISIONS.md](DECISIONS.md#what-is-row-level-security). Syllabus PDFs are still never uploaded.

<img src="docs/screenshot-login-phone.png" alt="Log in panel on a phone" width="260">

## Syllabus import

1. Click **Upload syllabus** and choose a PDF.
2. The app reads the text and finds lines that mention a deadline (due, exam, quiz, project, paper…) **and** a date: `Dec 15`, `December 15, 2026`, `2026-12-15`, `12/15` and similar. A date with no year is taken to be the next time that date comes round.
3. A review screen shows each find with an editable title and date, plus the original line from the syllabus. Untick anything wrong. Items that mention a deadline but have no readable date are listed separately: give them a date or skip them.
4. **Add** creates the assignments, skipping any you already have with the same name and date.

**Privacy:** the PDF is read on your device with [PDF.js](https://mozilla.github.io/pdf.js/) and is never uploaded. There's no server to send it to.

**Try it:** [`docs/sample-syllabus.pdf`](docs/sample-syllabus.pdf) is a made-up syllabus for testing.

**Limits:** scanned PDFs (pictures of pages) aren't supported yet, and the date finder uses simple rules, so it can miss or misread unusual layouts. That's why there's a review step. See *Limits of the rule-based approach* in [DECISIONS.md](DECISIONS.md).

![The syllabus review screen](docs/screenshot-syllabus-review.png)

## Built with

React 19, Vite, plain CSS, PDF.js (for reading syllabus PDFs, loaded only when you upload one) and Supabase (accounts and a Postgres database, loaded only when configured). Tests use Vitest, plus a Postgres test for the security rules. There's no server of our own and no AI.

## Project layout

| File | What it does |
|---|---|
| `src/App.jsx` | The page, the add-assignment form, and the functions that change the list |
| `src/AccountBar.jsx`, `src/AuthPanel.jsx` | The account bar (guest / logged in, save status) and the log in / sign up form |
| `src/ImportOffer.jsx` | The "import this browser's assignments?" panel |
| `src/useAssignmentStore.js` | Keeps the list saved in the right place: browser storage for guests, the cloud when logged in |
| `src/supabase/` | **All Supabase code**, kept apart from the screens: settings check, connection, sign-in, loading and saving, friendly errors |
| `supabase/migrations/` | The database tables and Row Level Security rules (SQL) |
| `supabase/tests/`, `scripts/test-db.sh` | The database security test |
| `src/AssignmentCard.jsx` | One assignment card: steps, progress, editing, planning, cheers, Add to calendar |
| `src/DueSoonBanner.jsx` | The banner listing overdue and due-soon work |
| `src/SyllabusImport.jsx` | The Upload syllabus button and the review screen |
| `src/rules.js` | Assignment logic, with no screen code: outline sorting, word forms, date planning, deadline wording, templates, safe loading, importing without duplicates, encouragement messages |
| `src/syllabus.js` | Finds due dates and titles in syllabus text (rule-based) |
| `src/pdfText.js` | Reads a PDF's text in the browser with PDF.js and rebuilds its lines |
| `src/calendar.js` | Builds `.ics` calendar files |
| `src/**/*.test.js` | Tests for the logic files above |
| `src/index.css` | All styles. Theme colours are named at the top of the file |
| `DECISIONS.md` | Plain-language notes on each change and why it was made |

## Run it on your computer

You need [Node.js](https://nodejs.org/) version 20.19 or newer (22 LTS recommended).

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173). Without any further setup the app runs in guest mode.

### Turning on accounts (optional)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the project's **SQL Editor**, run the file in `supabase/migrations/` once.
3. Copy `.env.example` to `.env.local` and fill in your **Project URL** and **publishable key** (called the *anon public* key on older projects). `.env.local` is ignored by git.
4. Restart `npm run dev`. The account bar appears at the top.

Never use the **secret / service_role** key in this app. It bypasses all security rules, and the app refuses to start accounts if it sees one.

## Other commands

| Command | What it does |
|---|---|
| `npm test` | Runs all the tests once |
| `npm run test:db` | Tests the database security rules on a throwaway local Postgres (needs PostgreSQL installed; never touches your real project) |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Builds the production site into the `dist/` folder |
| `npm run preview` | Serves the built `dist/` folder locally to check it before deploying |

## Deploy

The app is a static site: `npm run build` produces plain HTML, CSS and JavaScript in `dist/`, which any static host can serve. `vercel.json` sets it up for Vercel:

- Framework: **Vite**
- Install command: `npm ci`
- Build command: `npm run build`
- Output folder: `dist`

To turn on accounts in the deployed site, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under the Vercel project's **Settings → Environment Variables**, redeploy, and add the site's address to Supabase's **Authentication → URL Configuration**. Without them, the deployed site runs in guest mode.

## Changing things

- **Encouragement messages:** edit `STEP_MESSAGES` and `COMPLETE_MESSAGES` in `src/rules.js`.
- **Templates:** add an entry to `TEMPLATES` in `src/rules.js`. It appears in the dropdown automatically.
- **Colours:** edit the variables in the `:root` block at the top of `src/index.css`.
