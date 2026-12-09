# Assignment Breakdown

A small web app that helps students turn a big assignment into small, doable steps, then spread those steps across the days before the deadline.

![Assignment Breakdown on desktop](docs/screenshot-desktop.png)

## What it does

- **Add an assignment** with a name, an optional description and a deadline.
- **Start from a template** (Essay, Lab report, Presentation, Coding project) to get a ready-made list of steps, or start empty.
- **Add steps** one at a time, or **paste an outline**. The app strips bullets and numbers, skips duplicates, and sorts steps into a sensible order (research → plan → write → revise → proofread → submit). It understands word forms like *writing* and *drafted*.
- **Edit** an assignment's name, deadline and description, or the text of any step.
- **Tick steps off** and watch the progress bar fill. You get a short cheer for each step and a bigger one when the assignment is complete.
- **Plan my days** gives each unfinished step a "Do by" date, spread evenly from today to the day before the deadline. Steps added later show "No date yet". Overdue assignments get a notice asking for a new deadline instead.
- **Deadline badges** show days left, *Due tomorrow*, *Overdue* or *Complete*.
- Everything is **saved in your browser** (`localStorage`). No account and no server. If the saved data is ever damaged, the app starts fresh instead of crashing.
- Dark theme with a soft pink accent and gold for "finished". Every text colour meets the WCAG AA contrast minimum, and the layout works on phones.

<img src="docs/screenshot-phone.png" alt="Assignment Breakdown on a phone" width="260">

## Built with

React 19, Vite, and plain CSS. Tests use Vitest. There's no backend or database: data stays in the browser.

## Project layout

| File | What it does |
|---|---|
| `src/App.jsx` | The page, the add-assignment form, and the functions that change the list |
| `src/AssignmentCard.jsx` | One assignment card: steps, progress, editing, planning, cheers |
| `src/rules.js` | All the logic, with no screen code: outline sorting, word forms, date planning, templates, safe loading, encouragement messages |
| `src/rules.test.js` | Tests for everything in `rules.js` |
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
| `npm test` | Runs the tests once |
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
