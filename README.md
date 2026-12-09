# Assignment Breakdown

A small web app that helps students turn a big assignment into small, doable steps, then spread those steps across the days before the deadline. It can also read a course syllabus PDF and pull out the due dates, entirely in the browser.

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

React 19, Vite, plain CSS and PDF.js (for reading syllabus PDFs, loaded only when you upload one). Tests use Vitest. There's no backend, database or AI: everything happens in the browser.

## Project layout

| File | What it does |
|---|---|
| `src/App.jsx` | The page, the add-assignment form, and the functions that change the list |
| `src/AssignmentCard.jsx` | One assignment card: steps, progress, editing, planning, cheers, Add to calendar |
| `src/DueSoonBanner.jsx` | The banner listing overdue and due-soon work |
| `src/SyllabusImport.jsx` | The Upload syllabus button and the review screen |
| `src/rules.js` | Assignment logic, with no screen code: outline sorting, word forms, date planning, deadline wording, templates, safe loading, importing without duplicates, encouragement messages |
| `src/syllabus.js` | Finds due dates and titles in syllabus text (rule-based) |
| `src/pdfText.js` | Reads a PDF's text in the browser with PDF.js and rebuilds its lines |
| `src/calendar.js` | Builds `.ics` calendar files |
| `src/*.test.js` | Tests for the four logic files above |
| `src/index.css` | All styles. Theme colours are named at the top of the file |
| `DECISIONS.md` | Plain-language notes on each change and why it was made |

## Run it on your computer

You need [Node.js](https://nodejs.org/) version 20.19 or newer (22 LTS recommended).

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

## Other commands

| Command | What it does |
|---|---|
| `npm test` | Runs all the tests once |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Builds the production site into the `dist/` folder |
| `npm run preview` | Serves the built `dist/` folder locally to check it before deploying |

## Deploy

The app is a static site: `npm run build` produces plain HTML, CSS and JavaScript in `dist/`, which any static host can serve. `vercel.json` sets it up for Vercel:

- Framework: **Vite**
- Install command: `npm ci`
- Build command: `npm run build`
- Output folder: `dist`

## Changing things

- **Encouragement messages:** edit `STEP_MESSAGES` and `COMPLETE_MESSAGES` in `src/rules.js`.
- **Templates:** add an entry to `TEMPLATES` in `src/rules.js`. It appears in the dropdown automatically.
- **Colours:** edit the variables in the `:root` block at the top of `src/index.css`.
