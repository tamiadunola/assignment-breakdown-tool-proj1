# Assignment Breakdown

A React + Vite web app that helps students break big assignments into small steps. Plain CSS, no backend yet. Data saves in the browser (localStorage).

## Files
- src/App.jsx: the page, the form, and all the data functions
- src/AssignmentCard.jsx: one assignment card
- src/rules.js: organizing logic (outline splitting, word forms, ordering, day planning, templates, safe loading, encouragement messages)
- src/rules.test.js: Vitest tests for rules.js (`npm test`)
- src/index.css: all styles (dark theme; colours are named variables at the top)
- DECISIONS.md: plain-language note for each change; add an entry when making one

## How to work
- Keep the logic in rules.js and the screen code in the components.
- Explain changes in simple language, using analogies.
- Keep each task finite. Say what "done" looks like before starting.
- Do not add a backend, accounts, or AI unless asked.