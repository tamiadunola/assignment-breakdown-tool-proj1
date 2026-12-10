# Assignment Breakdown

A React + Vite web app that helps students break big assignments into small steps, and can import due dates from a syllabus PDF. Plain CSS. Guests save in the browser (localStorage); logged-in users save to Supabase (Auth + Postgres with Row Level Security). PDFs are read in the browser with PDF.js and must never be uploaded anywhere.

## Files
- src/App.jsx: the page, the form, and all the data functions
- src/AccountBar.jsx, src/AuthPanel.jsx: account bar (guest / logged in, save status) and log in / sign up form
- src/ImportOffer.jsx: "import this browser's assignments?" panel shown after login
- src/useAssignmentStore.js: chooses where the list is saved (localStorage for guests, Supabase when logged in); diff-based saving, load/save error states, retry
- src/supabase/: ALL Supabase code (config + secret-key guard, client, auth, store, row mapping, friendly errors, useAuth). Screens never import @supabase/supabase-js directly
- supabase/migrations/: database tables and RLS policies (SQL); supabase/tests + scripts/test-db.sh: RLS test (`npm run test:db`, needs local PostgreSQL)
- src/AssignmentCard.jsx: one assignment card (includes Add to calendar)
- src/DueSoonBanner.jsx: banner listing overdue and due-within-3-days assignments
- src/SyllabusImport.jsx: Upload syllabus button and the review screen
- src/rules.js: organizing logic (outline splitting, word forms, ordering, day planning, deadline wording via dueStatus, templates, safe loading, importing without duplicates, encouragement messages)
- src/syllabus.js: rule-based due-date finder for syllabus text (no screen code)
- src/pdfText.js: reads PDF text in the browser with PDF.js (lazy-loaded; worker bundled locally, never a CDN)
- src/calendar.js: builds .ics calendar files
- src/*.test.js: Vitest tests for the logic files (`npm test`)
- docs/sample-syllabus.pdf: made-up syllabus for trying the import
- src/index.css: all styles (dark theme; colours are named variables at the top)
- DECISIONS.md: plain-language note for each change; add an entry when making one

## How to work
- Keep the logic in rules.js, syllabus.js, pdfText.js and calendar.js, and the screen code in the components.
- Badge and banner wording both come from dueStatus in rules.js; don't duplicate it.
- Supabase settings live in .env.local (git-ignored); .env.example has names only. Only the publishable/anon key may be used in the front end; never the service_role / secret key, and never commit real values.
- Any new table needs Row Level Security on, with policies limited to `auth.uid() = user_id`, and a test in supabase/tests/rls_test.sql.
- Guest mode must keep working with no Supabase settings at all.
- Explain changes in simple language, using analogies.
- Keep each task finite. Say what "done" looks like before starting.
- Do not add AI, groups, sharing, payments, or a server of our own unless asked.