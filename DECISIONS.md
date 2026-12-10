# Decisions

Plain-language notes on what changed in Release 1 and why. Each entry is written so it can be explained out loud in an interview.

## 1. Removed unused starter files and fixed the tab title

**What:** Deleted `src/App.css`, `src/assets/` (hero.png, react.svg, vite.svg) and `public/icons.svg`. Changed the browser tab title from `assignment-breakdown` to `Assignment Breakdown`.

**Why:** These files came with the Vite starter template and nothing in the app used them. Leaving them in is like keeping the packaging after you've moved into a new flat: it takes up space and makes visitors wonder whether it matters. Fewer files means less to read and less to wonder about.

## 2. Cleaned up indentation

**What:** Re-indented `addSubtasks` and `updateAssignment` in `App.jsx`, and `handlePlan` and `handleOutline` in `AssignmentCard.jsx`.

**Why:** The code ran the same before and after, but the inside of those functions sat at the wrong depth, so it was hard to see where each function started and ended. Consistent indentation is like consistent paragraph spacing in an essay: it lets the reader see the structure at a glance.

## 3. The app no longer crashes on broken saved data

**What:** Added `parseSavedAssignments` to `rules.js`. `App.jsx` now uses it to read the saved list from the browser. If the saved text is missing, isn't valid JSON, isn't a list, or contains assignments without a name or deadline, the bad parts are thrown away and the app starts with what's left (or an empty list).

**Why:** Before, the app trusted whatever was in `localStorage`. One broken character (from an old version of the app, a browser extension, or someone editing it by hand) made `JSON.parse` throw, and the whole page went blank. Now it's like a postal worker who gets a smudged letter: instead of shutting the post office, they set that letter aside and keep delivering the rest. The check lives in `rules.js` so it can be tested without a browser.

## 4. Names and steps are trimmed

**What:** Added `cleanText` to `rules.js`, which removes spaces at the start and end and squeezes double spaces into one. It runs on assignment names (when adding and editing) and on step text (typed or pasted). Descriptions are only trimmed at the ends, so line breaks inside them survive.

**Why:** `"  Essay  "` and `"Essay"` look the same on screen but are different to the computer. That breaks sorting, duplicate checks and tidy display. A step made of only spaces is also now ignored instead of added as a blank row.

## 5. Cards show the description, friendly dates, and editable steps

**What:**
- The description you type when adding an assignment now shows under its name, and the edit form (✎) has a box to change it.
- Deadlines show as "Due Dec 15" instead of "Due 2026-12-15", using the `prettyDate` helper that was already there for step dates. The year is added only when it isn't this year, so a January deadline set in December is still clear.
- Each step has its own ✎ button. It swaps the step for a small text box with Save and Cancel. Enter saves and Escape cancels. Empty text isn't saved.

**Why:** The description was saved but never shown, like filling in a form whose answer goes in a drawer nobody opens. ISO dates (`2026-12-15`) are made for computers to sort, not for people to read at a glance. Being able to fix a typo in a step without deleting and retyping it is the basic edit people expect from any list.

## 6. "Start from a template" dropdown

**What:** The add-assignment form has an optional dropdown built from the `TEMPLATES` list in `rules.js` (Essay, Lab report, Presentation, Coding project). If you pick one, the new assignment starts with that template's steps already filled in. "No template" is the default and starts empty, as before.

**Why:** The templates were already written but nothing used them: a recipe book sitting in a locked cupboard. The dropdown is built straight from the `TEMPLATES` object, so adding a new template in `rules.js` adds it to the menu automatically, with no screen code to change. The steps are only a starting point; you can edit or delete any of them.

## 7. Smarter "Plan my days"

**What:**
- Once an assignment has been planned, any unfinished step without a date shows "No date yet". That way a step added after planning doesn't silently look as if it has no deadline. After planning, the button reads "Re-plan my days", which dates the new steps too.
- If the assignment is already overdue, "Plan my days" doesn't change any dates. It shows a short notice: *"This assignment is overdue. Change the deadline first, then plan your days."* The notice clears when you save an edit.
- The decision lives in a new `planDays` function in `rules.js`, which returns either new dates or a notice. `hasPlan` answers "has this been planned yet?".

**Why:** A plan that quietly leaves some steps undated is like a seating chart that forgets a few guests: they turn up with nowhere to sit. Labelling them makes the gap visible. For overdue work, putting every step on "today" was technically a plan but not an honest one. It's better to tell the student and let them pick a realistic new deadline. Keeping the decision in `rules.js` means it can be tested without a browser.

## 8. The outline sorter understands word forms

**What:** Added `wordForms` to `rules.js`. Before looking a word up in the stage lists (research → plan → write → revise → proofread → submit), the sorter now also tries its likely base forms. It strips `-ing`, `-ed`, `-es` and `-s`, and tries adding back an `e` (writing → write) or removing a doubled letter (planning → plan). A small list handles irregular words: wrote and written → write, built → build, revision → revise, citations → cite.

**Why:** Before, only the exact word matched, so "Write the draft" was sorted but "Writing the draft" wasn't. People rarely write outlines in the exact form a computer expects. The approach is like a librarian who knows "running" belongs on the same shelf as "run": it makes a few sensible guesses and only accepts one if it's a real stage word. That keeps it simple (no dictionary or AI needed) and avoids false matches.

## 9. Styled the outline message

**What:** The message shown after pasting an outline (for example "Added 3 steps, skipped 1 duplicate.") now has its own style: a small box with a pink line on the left.

**Why:** It used to look like ordinary text and was easy to miss. Feedback should look like feedback, so you can tell at a glance that something happened.

## 10. Encouragement messages

**What:** Ticking a step shows a short, friendly message on that card for about 2.5 seconds ("Nice one! One step closer."). Ticking the last step shows a bigger, centred message for about 6 seconds ("Assignment complete! … 🎉"). Un-ticking shows nothing. The message lists (`STEP_MESSAGES`, `COMPLETE_MESSAGES`) and the logic that picks one (`pickMessage`, `cheerFor`) are in `rules.js`. The card only displays the result. The pop-in animation is turned off for people whose device is set to reduce motion.

**Why:** Breaking work into steps only helps if finishing a step feels like something. A small reward for each step and a bigger one at the finish line is how fitness apps and games keep people going. Keeping the words in `rules.js` means changing the tone is like editing a list of quotes: no screen code to touch. The random picker takes an optional "dice" function, so tests can make it pick a known message.

## 11. Dark theme: charcoal, soft pink, gold

**What:** Rewrote `index.css` around a small set of named colours at the top of the file (CSS custom properties like `--bg`, `--pink`, `--gold`). The page is charcoal, cards are a slightly lighter charcoal, soft pink is the main accent (buttons, headings, ticks, the progress bar), and gold is saved for "you finished": a full progress bar, the Complete badge, the card border and the big cheer. The phone layout puts each step's date and buttons on their own line so long step names don't get squashed. I also fixed "1 steps done" to read "1 step done".

**Contrast check:** I measured every text and background pair with the WCAG contrast formula. The lowest is 6.55:1 (grey text on a step row), well above the 4.5:1 minimum for normal text. Most pairs are 7:1 or higher.

| Pair | Ratio |
|---|---|
| Main text on page | 15.2 : 1 |
| Grey text on step row | 6.6 : 1 |
| Button text on pink | 8.9 : 1 |
| Complete badge (dark on gold) | 10.4 : 1 |
| Overdue badge / notice | 7.2 : 1 |

**Why:** Putting every colour in one named list is like a paint palette: change `--pink` once and every pink thing updates, instead of hunting through 300 lines. Gold is used sparingly on purpose. If everything is highlighted, nothing is, so gold only ever means "done". I checked the result with screenshots at desktop width and at 375px (a typical phone), and confirmed the page never scrolls sideways.

## 12. Tests for the logic in `rules.js`

**What:** Added Vitest (a test runner made by the same people as Vite, installed only for development, so it isn't shipped with the app). `src/rules.test.js` has 19 small tests that cover every exported function: outline splitting and sorting, word forms, duplicates and leftovers, date spreading, overdue planning, templates, recovering from broken saved data, text cleanup, and the encouragement picker. Run them with `npm test`.

**Why:** Tests are like a smoke alarm: you set them up once and they warn you when a later change breaks something that used to work. Keeping the logic in `rules.js`, separate from the screen code, is what makes this easy, because the tests can call plain functions without opening a browser. Two tricks keep them reliable. Dates are tested with a frozen "today" (fake timers), so they don't break tomorrow. The message picker accepts a pretend dice roll, so the "random" message is predictable in a test.

## 13. README and ready for Vercel

**What:** Wrote a real `README.md` with what the app does, screenshots, the file layout, and how to run, test and build it. Added `vercel.json`, which tells Vercel this is a Vite app: install with `npm ci`, build with `npm run build`, serve the `dist` folder. Added an `engines` field to `package.json` saying the Node version Vite needs (20.19 or newer), so Vercel picks a compatible one. Added `.vercel` to `.gitignore` so Vercel's local settings folder is never committed.

**Why:** The README is the front door of a portfolio project. It's the first thing a recruiter or reviewer reads, so it should say what the app does in a minute. `vercel.json` is like writing the oven temperature on the recipe card: Vercel would probably guess correctly, but writing it down means nobody has to guess, and the settings are visible in the code. `npm ci` installs exactly the versions in `package-lock.json`, so the live site is built the same way as on my machine. Deploying is a separate, deliberate step done by hand. These files only make it ready.

---

# Release 2: syllabus upload

## 14. Due-soon banner, with badge wording shared in one place

**What:** Moved the badge logic out of `AssignmentCard.jsx` into `rules.js` as `dueStatus`, which returns the wording ("Overdue by 2 days", "Due today", "Due tomorrow", "3 days left", "Complete ✓") and a tone (overdue, soon, complete). `daysUntil` and `prettyDate` moved there too. A new `DueSoonBanner.jsx` at the top of the dashboard lists every unfinished assignment that is overdue or due within 3 days (`SOON_DAYS`), most urgent first, using the same `dueStatus`. When nothing is urgent, the banner doesn't appear. Its edge is gold when things are only due soon and red when something is overdue.

**Why:** The banner and the card badge must never disagree. If they each worked out the wording separately, one could say "Due tomorrow" while the other said "1 days left". Sharing one function is like a school having one official clock instead of every classroom setting its own. Finished assignments are left out of the banner because there's nothing left to do. The functions take "today" as an input, so tests can freeze the date.

## 15. Add to calendar (.ics download)

**What:** Each card has an **Add to calendar** button next to Plan my days. It downloads a small `.ics` file, the standard calendar format that Google Calendar, Apple Calendar and Outlook all import. The file holds one all-day event on the deadline, titled "Due: *assignment name*", with the description and a reminder the day before. The file is built by a new `src/calendar.js`, which has only text-building logic and its own tests (`calendar.test.js`). The card just hands the text to the browser as a download.

**Why:** An `.ics` file is like a printed invitation that any calendar app knows how to read. It needs no Google or Apple account, no login and no server, which keeps the "everything stays in the browser" promise. The format has fussy rules: Windows-style line endings, escaping commas and semicolons, splitting lines over 75 bytes, and an all-day event "ending" the next day. Those are handled and tested. I also checked a downloaded file with an independent calendar parser, which read the right date and title. Calendar code went in its own file, like `syllabus.js`, so `rules.js` stays focused on assignments and steps.

## 16. The date finder: `src/syllabus.js`

**What:** A new file with no screen code that takes plain syllabus text and returns two lists:
- **dated:** lines that contain a due-date word *and* a date, with a cleaned-up title and the date as `YYYY-MM-DD`, sorted by date.
- **undated:** lines with a due-date word but no date (like "Peer review assignment — date TBA"), so you can fill in a date or skip them.

How it decides, step by step:
1. **Split the text into lines.** Each line is judged on its own.
2. **Look for a due-date word** as a whole word: due, deadline, exam, midterm, quiz, test, assignment, homework, project, paper, essay, report, presentation, final, submit, submission. "Residue" doesn't count as "due", and "contest" doesn't count as "test". No due word means the line is skipped, so "Oct 27 Fall break, no class" is ignored even though it has a date.
3. **Look for dates** in these forms: `Dec 15`, `Dec. 15th`, `December 15, 2026`, `15 December 2026`, `2026-12-15`, `12/15`, `12/15/2026` and `12/15/26`. A range like `Dec 14-18` uses the first day. Impossible dates like Feb 30 are rejected.
4. **Fill in a missing year** with the next time that date comes round. In August, "Jan 15" means next January. Today counts as upcoming, and Feb 29 jumps to the next leap year.
5. **Build a title** by removing the date, weekday names, times ("at 11:59 pm"), "Week 3" labels, "TBA", and the words "due" and "deadline". If the line holds two sentences, it keeps the one with the due word ("Reading: Chapter 2. Quiz 1 in class" → "Quiz 1 in class").
6. **Filter out undated noise:** a line with no date is only kept if it looks like a schedule item: 12 words or fewer, no `%` (grading tables), and not a full sentence ending in a full stop (policy text).
7. **Remove duplicates** where the same title and date appear twice.

**Why:** This is the "brain" of the feature, so it lives apart from the screens, the same way `rules.js` does. That makes it testable with plain text: 21 tests use a made-up syllabus covering every date format, a deadline with no date, lines with a date but no due word, grading percentages, policy sentences, impossible dates, the year rollover and leap years. It works like a highlighter pen with a checklist: for each line, "does it mention a deadline?" and "does it have a date?". Only lines with both get highlighted. The rules are simple on purpose. They're predictable and explainable, and the review screen lets a person fix anything they get wrong. See "Limits of the rule-based approach" below.

## 17. Reading the PDF in the browser with PDF.js

**What:** An **Upload syllabus** button (in a new "Import from a syllabus" section) opens a file picker for PDFs. `src/pdfText.js` reads the file with PDF.js, Mozilla's PDF reader, the same one built into Firefox, and turns it into plain text lines for `syllabus.js`.

- **Privacy:** the file is read from memory on the device. It's never sent anywhere. I checked by recording every network request during an upload: the only ones were the app fetching its own PDF.js files from its own site, with no requests carrying data. PDF.js's helper ("worker") file is bundled with the app instead of loaded from a CDN (an outside server), and font downloading is turned off, so nothing outside the app is contacted.
- **Speed:** PDF.js is large (about 1.7 MB including its worker), so it's loaded only when someone actually uploads a file. Everyone else keeps the fast, small app. The main bundle grew by about 11 kB.
- **Rebuilding lines:** PDF.js returns loose pieces of text with positions, not lines. `itemsToLines` groups pieces at the same height into one line, left to right, top to bottom. A wide gap between pieces (like between table columns) becomes ` | `, so the date finder can tell a table's "Topic" column from its "Due" column.
- **Friendly failures, never a crash:**
  - **Scanned PDF**, i.e. fewer than 20 readable letters or digits: "This PDF looks like a scan… Scanned PDFs aren't supported yet."
  - **Password-protected PDF:** asks for a copy without a password.
  - **Damaged file:** says it couldn't be opened.
  - **Not a PDF:** asks for a .pdf.
  - **Over 20 MB:** asks for a smaller file.
- **Sample file:** `docs/sample-syllabus.pdf` is a made-up "Marine Biology 210" syllabus (fictional school and instructor) for trying the feature.

**Why:** PDF.js is to a PDF what a translator is to a letter in another language: the browser can't read a PDF's text on its own. Doing it on the device keeps the promise that a student's documents stay private and avoids needing a server. A scan is a photo of text, not text, so reading it would need OCR (optical character recognition). That's heavy and error-prone, so it's out of scope for now, and the app says so plainly instead of showing an empty list.

**Bug found while testing:** in PDF.js version 6, the "close this file" method moved, and my first version called the old one. Every good PDF was reported as damaged, because the clean-up step crashed and hid the real result. Testing with a real PDF in a real browser caught it; the unit tests couldn't have, because they don't load PDF.js. It's now fixed, and the clean-up can't hide a result.

## 18. The review screen, and adding without duplicates

**What:** After a PDF is read, a review screen lists what was found, in two groups:
- **Deadlines with a date:** each row has a tick box (ticked to start with), an editable title, an editable date, and a small "From: …" line showing the original syllabus text, so you can check the guess against the source. "Select all" and "Select none" links help with long lists.
- **No clear date:** rows that mention a deadline but had no date the rules could read. They start unticked, and the tick box is locked until you pick a date. Picking a date ticks the row; leaving it blank skips it.

The **Add N assignments** button always shows how many will be added. It hands the ticked rows to `addImportedAssignments` in `rules.js`, which skips any assignment that already exists with the same name and the same deadline (ignoring capital letters and extra spaces), and also skips repeats within the import itself. You then get a message like "Added 1 assignment, skipped 8 that already existed with the same name and date." Imported assignments get the description "From syllabus: *file name*", so you can tell where they came from.

**Why:** The rules will sometimes guess wrong, so a person stays in charge. The review screen is like a cashier showing you the receipt before you pay: you can remove a wrong item or fix a price before it counts. Showing the original line next to each guess makes checking quick. Duplicate skipping means uploading the same syllabus twice (or after adding a few deadlines by hand) doesn't fill the dashboard with copies. That logic lives in `rules.js`, so it's tested without a browser.

**Tested in a real browser** with the sample PDF:
- I edited a title, unticked a row and gave the undated row a date; 9 assignments were added, exactly as expected.
- Uploading the same file again added only the row I'd unticked the first time and skipped the other 8.
- At phone width the rows stack, with the title on top and the date below, and the page never scrolls sideways.
- Every new colour pair is above 6.5:1 contrast.

## 19. Documentation for Release 2

**What:** The README now explains the syllabus import (how it works, the privacy promise, the sample PDF and its limits), the due-soon banner and Add to calendar, with fresh screenshots. `CLAUDE.md` lists the new files and the "never upload the PDF" rule. This file gained the entries above and the limits below.

**Why:** A feature nobody can find or explain might as well not exist. Writing the limits down is part of being honest about what the tool does.

---

## Limits of the rule-based approach

The syllabus import uses fixed rules, not AI. That makes it fast, private, free, predictable and easy to test, and it's the main reason a review screen exists. These are the cases it gets wrong or can't handle, and why.

**Reading the PDF**
- **Scanned PDFs aren't supported.** A scan is a picture of text, not text. Reading it needs OCR (optical character recognition), which is heavy and error-prone. The app detects it and says so instead.
- **Unusual layouts can scramble lines.** PDFs store text as positioned pieces, not lines. The app rebuilds lines by height on the page, which works for normal text and simple tables. Two-column pages, rotated text, or a table cell that wraps onto two lines can mix up or split items.
- **Column detection is a guess.** A wide gap is treated as a new table column. Text spread out with wide spacing could be split wrongly, and very tight tables may not be split at all.

**Finding deadlines**
- **It depends on a word list.** A line needs a word like *due, exam, quiz, project, paper…* Deadlines named differently ("Problem set 3", "Lab 4", "Reading response") are missed unless the line also says "due". Adding more words catches more but also adds false alarms.
- **Words don't mean deadlines.** "Final grades posted Dec 20" or "Quiz review session Oct 3" look like deadlines to the rules. The review screen is where a person catches these.
- **One date per line.** If a line holds two deadlines ("Draft due 11/2, final due Dec 1"), only the first date is used, and the title may include both.
- **Policy filtering is rough.** Lines without a date are kept only if they're short, have no `%` and don't end with a full stop. This drops most policy and grading text, but can also drop a real item written as a sentence, or keep a heading.

**Understanding dates**
- **Slash dates are read US-style (month/day).** `05/06` becomes May 6, never 5 June. Only when the first number can't be a month (`15/12`) is it read as day/month.
- **Missing years are a guess.** A date with no year is taken as the next one coming up. A syllabus for a past term, or one read well before term starts, can get the wrong year. Each row shows the date so it can be fixed.
- **Only the listed formats are understood.** Relative dates ("Week 5 Friday", "two weeks after the midterm"), "the 15th", and other languages aren't recognised. Ranges use the first day ("Dec 14-18" → Dec 14).
- **"May" is also an ordinary word.** "You may 2…" could in theory be read as May 2. It's rare, because a number has to follow straight after.
- **Times are dropped.** "11:59 pm" is removed from the title, and every assignment is a whole-day deadline.

**Titles**
- **Titles are cleaned by rules,** so some come out awkward ("Final exam, Room 101") or, in the worst case, "Untitled deadline". Every title is editable before adding.

**How I'd improve it later:** support more date phrasings, let the user choose US or day/month dates, use the term start and end dates written in the syllabus to pick the year, and add optional OCR for scans. An AI model could handle messy layouts better, but it would cost money, need a server or an API key, and send the student's document elsewhere, which goes against this release's privacy promise.

---

# Release 3: accounts and cloud saving

## 20. Database tables and Row Level Security

**What:** `supabase/migrations/20261210000000_assignments_and_steps.sql` creates two tables in Supabase's Postgres database:
- **`assignments`:** id, owner (`user_id`), name, description, deadline, and created/updated times.
- **`steps`:** id, the assignment it belongs to, owner, text, done, do-by date, and position (to keep your order).

Steps live in their own table because one assignment has many steps. That's the standard "one-to-many" shape, like a folder holding pages. Steps store their owner too. That keeps the security rule identical on both tables, and a combined link to the assignment, `(assignment_id, user_id)`, makes it impossible to attach a step to someone else's assignment. The database also refuses blank names and steps, and deleting an assignment deletes its steps.

**Row Level Security** is turned on for both tables, with policies saying a logged-in user may only read, add, change or delete rows where `user_id` is their own ID. Logged-out visitors get no access at all. (Full explanation below, under "What is Row Level Security?")

**Tested:** `npm run test:db` builds a throwaway Postgres database on the computer, loads the real schema file, and runs 10 checks with two pretend users, Alex and Blake:
- Blake can't see, change or delete Alex's rows.
- Blake can't create a row labelled as Alex's, or hand his own row to Alex.
- Blake can't attach a step to Alex's assignment.
- Logged-out visitors get nothing.
- Deleting an assignment removes its steps.

To prove the test isn't just passing by default, I switched security off on one table and ran it again: it failed straight away with "Blake must not see Alex's assignments". Supabase is built on Postgres, so the only stand-in is a tiny fake of Supabase's "who is logged in" function (`supabase/tests/supabase_stub.sql`).

**Why:** Data rules belong in the database, not only in the app. The app is like a shop's front desk; the database is the vault. Anyone can skip the front desk and talk to the vault directly using the public key, so the vault has to check every request itself.

## What is Row Level Security?

**In one sentence:** Row Level Security (RLS) is a database feature that checks *every row* against a rule before letting anyone read or change it. In this app the rule is: you may only touch rows with your own user ID on them.

**The analogy:** picture a building of post office boxes. Everyone can walk into the building (that's the public "publishable" key, which ships inside the website). RLS is the lock on each box: your key opens only your box. Without RLS, the building would be one big open table of everybody's mail.

**Why this app needs it:**
1. **The website talks to the database directly.** There's no server of our own in between. The address and the publishable key are visible to anyone who opens the browser's developer tools. That's normal and expected for Supabase, but it means the app can't be the thing keeping data private: anyone could copy the key and send their own requests.
2. **RLS runs inside the database,** so it applies no matter where a request comes from: our app, a script, or someone poking around. The database knows who's asking from the signed login token, and `auth.uid()` reads it. A person can't fake being someone else without that person's password.
3. **Mistakes in the app can't leak data.** Even if a bug in the screens asked for "all assignments", the database would only return the logged-in person's own. Security doesn't depend on every line of front-end code being perfect.
4. **Safe by default.** Once RLS is on, everything is refused unless a policy allows it. Forgetting a rule means something doesn't work, not that something leaks.

**What the policies say** (one for each action, on each table): *select*, *insert*, *update* and *delete* are allowed only when `auth.uid() = user_id`. Inserts and updates are also checked *after* the change (`with check`), so you can't create a row in someone else's name or hand yours over to them.

**The key that ignores RLS:** Supabase also has a "service role" key that bypasses all of this, meant for trusted servers. It's never used anywhere in this app or repo. If it were ever put in the website, anyone could read everyone's data.

## 21. A separate `src/supabase/` folder, and keeping secrets out

**What:** All the code that talks to Supabase lives in `src/supabase/`:
- **`config.js`** reads the two settings (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) and decides whether accounts are switched on.
- **`client.js`** creates the single connection, loading the Supabase library only when accounts are configured.
- **`auth.js`** handles sign up, log in, log out, and watching who is logged in.
- **`errors.js`** turns technical errors into plain messages.

The screens never import the Supabase library directly; they only call these functions.

- **No settings, no problem:** if the two values are missing, the app simply runs in guest mode. Tests, builds and a Vercel site without the settings all keep working.
- **A guard against the wrong key:** if someone pastes the *secret* (service-role) key by mistake, `config.js` recognises it and refuses to switch accounts on, with a console warning. Both the new `sb_secret_…` style and the old JWT style with `"role": "service_role"` are spotted. That key bypasses Row Level Security, so it must never ship in a website.
- **Files:** `.env.example` lists the two names with empty values and is committed. `.env.local` holds your real values and is ignored by git; the existing `.gitignore` already covered it, and I confirmed that with `git check-ignore`.
- **Friendly errors:** "That email and password don't match", "An account with this email already exists", "That password is too weak", "Please confirm your email first", "Too many attempts", and "Can't reach the server" for offline. One subtle case: when email confirmation is on, Supabase deliberately doesn't say "this email is taken", so strangers can't use the sign-up form to discover who has an account. It quietly returns an empty result instead, and `auth.js` spots that and shows the "already exists" message.
- **Tested:** 10 new tests cover the config check, the secret-key guard and the error messages.

**Why:** Keeping the Supabase code in one folder is like wiring a house through one fuse box: if you ever switch providers, you rewire the box, not every room. The two values in `.env.local` are not secrets in the password sense, because Supabase designs them to be public, but keeping them out of git is good habit and lets each copy of the app (your laptop, Vercel) point at its own project.

## 22. Sign up, log in and log out

**What:**
- **Account bar:** a new bar under the title shows where your work is saved. As a guest it reads "Guest · saved in this browser only", with **Log in** and **Sign up** buttons. Logged in, it shows your email, the save status and **Log out**.
- **The form:** the buttons open a small panel with *Log in* / *Sign up* tabs, an email field, and a password field with a **Show** button. Sign-up passwords need at least 8 characters, checked before anything is sent.
- **Email confirmation:** after signing up, the panel says "Check your email" and names the address. Logging in before confirming gives "Please confirm your email first".
- **Errors:** come from `src/supabase/errors.js`, so they're plain and specific.
- **Not set up:** if Supabase isn't configured, the bar doesn't appear and the app is exactly the guest app from Release 2.
- **UUIDs:** new assignments and steps now get random UUIDs (like `3f2a…-…`) instead of time-based numbers, because that's what the cloud database uses. `newId()` in `rules.js` makes them, with a fallback for browsers that lack `crypto.randomUUID`. Existing guest data with number IDs keeps working.
- **Groundwork for cloud saving:** `diffAssignments` compares two versions of the list and returns only what changed. It's tested here and used in the next step.

**Tested end to end against a real Supabase,** running locally in Docker with a test inbox catching the emails:
- a short password is caught;
- sign-up sends a confirmation email;
- logging in before confirming is refused with the right message;
- a wrong password gets "That email and password don't match";
- the correct password logs in, and the login survives a page refresh;
- signing up again with the same email, even in capitals, gets "An account with this email already exists";
- logging out returns to guest.

**Why:** Showing where data is saved, all the time, avoids the worst surprise a student could get: thinking their work is backed up when it isn't. It's like the "saved to cloud" label in Google Docs.

## 23. Cloud saving, with loading and failed-save states

**What:**
- **`src/supabase/store.js`** loads your assignments and steps (two queries) and saves changes. **`src/supabase/mapping.js`** translates between the app's shape (`subtasks`, `doBy`) and the database's (`steps`, `do_by`, `position`).
- **`src/useAssignmentStore.js`** is the switch: signed out, it saves to browser storage exactly as before; signed in, it loads from the cloud and saves there. Guest data and cloud data never mix. Logging in doesn't overwrite or upload the browser's guest list, and logging out brings it back untouched.
- **Saving sends only what changed.** The hook remembers the list as it was at the last successful save. About 0.4 seconds after an edit, `diffAssignments` works out the differences (new, changed, re-ordered and deleted assignments and steps), and only those rows are sent. Every write is an "upsert" (insert-or-update), so repeating a save is harmless.
- **When a save fails** (offline, server down, expired login), nothing on screen is undone. A message pinned to the bottom of the screen says "Couldn't save your latest changes. They're still here on screen", followed by the reason and a **Try again** button. The account bar says "Not saved". Because "last saved" didn't move, the next attempt sends *everything* not yet saved, not just the latest click. The browser also warns before closing the tab, and logging out asks first.
- **Loading:** "Loading your assignments…" shows while the list arrives. If loading fails, a message with **Try again** replaces the list, rather than showing an empty list that looks like lost work.

**Why:** Sending only the changes is like a bank sending today's transactions, not reprinting your whole statement: it's quicker, and it means two devices editing different things don't overwrite each other's work. Keeping unsaved changes on screen matters because losing a student's work is the one thing a planner must never do. The message is pinned to the bottom because the first version showed it at the top of the page, where nobody scrolled down to a step would see it. I caught that from a screenshot.

**Tested end to end** with two separate browsers ("laptop" and "phone") and two accounts on a local Supabase:
- an assignment with a template, a ticked step, an edited step and planned dates appeared identically on the second browser;
- a step deleted on the phone was gone on the laptop after a refresh;
- the second account saw none of the first's data, and the other way round;
- with the network cut, a tick stayed on screen and the message appeared;
- **Try again** saved it, once the network was back, and the other browser then saw it;
- logging out brought back the browser's guest list, untouched.

I also sent hand-made requests straight to the database, skipping the app, as the second user: reading, renaming and deleting the first user's assignment all returned nothing and changed nothing. A logged-out request was refused outright.

## 24. Offering to import this browser's assignments

**What:** After you log in, if this browser has assignments you made as a guest, a gold-edged panel asks: "Bring your assignments with you? This browser has 2 assignments you made as a guest…" It has two buttons, **Import 2 assignments** and **Don't import**.
- **Nothing moves until you click.** I checked that the account was still empty while the offer was showing.
- **Import** copies the assignments, with their steps, ticks, do-by dates and descriptions, into your account. It gives them new cloud IDs, skips anything already in the account with the same name and deadline (ignoring capital letters), and reports, for example, "Imported 1 assignment, skipped 1 you already had." The normal cloud saving then sends them, so a failed import shows the same "Couldn't save" message and **Try again**.
- **The browser's guest copy is left as it is,** like a backup. Logging out still shows it.
- **Your answer is remembered** for that account in that browser, so the offer doesn't nag you on every login. Browsers with no guest assignments never see it. The decision rule is `shouldOfferImport` in `rules.js`, with a test.

**Why:** Moving someone's data without asking is a surprise, even when it's helpful: they may have been trying the app with made-up homework. It's like a removal company asking which boxes to bring instead of loading everything. Skipping duplicates means importing after you've already added a few things by hand doesn't create copies.

**Tested end to end on the local Supabase:**
- **Import:** the offer showed the right count; the account was empty until I clicked; after importing, a second browser saw both assignments with the steps, tick and description; the offer didn't come back after logging in again; and the guest copy was still there after logging out.
- **Decline:** nothing was imported, and the offer stayed gone after a refresh.
- **Duplicates:** with "history ESSAY" already in the account on the same date, importing added only the lab report and said it skipped 1.

## 25. Guest mode re-checked, privacy re-checked, and documentation

**What:**
- **Guest mode re-checked:** I re-ran the browser checks from Releases 1 and 2 on a build with no Supabase settings: broken saved data, editing, templates, planning, the overdue notice, cheers, the due-soon banner, and the syllabus upload with a good, a scanned and a broken PDF. All of it behaves as before, and no account bar appears. Three of the old check scripts needed their selectors updated for screens Release 2 had changed; the app itself didn't need changing.
- **Privacy re-checked while logged in:** reading a syllabus sent nothing to the server. Adding its 9 deadlines sent one small request (about 1.3 kB) with just the assignment rows; the PDF itself is 28 kB.
- **Docs:** the README explains guest mode, accounts, the import offer, failed saves and privacy, with a phone screenshot, plus how to turn accounts on locally and on Vercel. `CLAUDE.md` now lists the new files and the rules: Supabase code stays in `src/supabase/`, every new table needs RLS and a test, the service-role key is never used, and guest mode must keep working.

## 26. Clearer sign-up errors on the real Supabase project

**What:** On the live Vercel site, sign-up showed only "Something went wrong. Please try again." The app now names the common real-world causes:
- **Email address not allowed:** Supabase's free email sender only emails people on the Supabase project's team. Signing up with any other address now says so and suggests using that email or adding an email provider (SMTP).
- **Wrong connection settings** (a mistyped key or URL in Vercel): it now says to check the two values and redeploy.
- **The confirmation email failed to send:** it now says so and asks you to wait and try again.

Anything still unrecognised keeps the general message, and the technical reason is written to the browser console (F12 → Console) for whoever fixes it. That's Supabase's error text only, never a key or password.

**Follow-up:** The console then showed the real cause: "Invalid path specified in request URL". The Supabase URL in Vercel had extra text after the address (such as `/rest/v1/`). The app now keeps only the start of the link (`https://abc.supabase.co`), so a longer copied link still works, and this error now shows the "connection settings" message too.

**Why:** A vague error is like a car's "check engine" light with no code: you know something's wrong but not where to look. Tests cover each new message.

## Limits and next steps for accounts

- **No live sync between open tabs or devices.** Another device sees changes when it loads or refreshes, not instantly. Supabase Realtime could add this later.
- **Last save wins.** If the same step is edited on two devices before either refreshes, the later save replaces the earlier one. Edits to *different* things don't clash, because only changed rows are sent.
- **No password reset yet.** It needs email-link handling and a "choose a new password" screen.
- **The free email service is limited.** Supabase's built-in email sender only sends a few emails per hour and isn't meant for real use. A public launch would need a proper email provider (SMTP) in Supabase's settings.
- **The import offer is answered once per account per browser.** If you decline and later add more guest assignments in that browser, it won't ask again.
- **Offline editing isn't stored.** While logged in and offline, changes stay on screen (with the warning) but aren't saved anywhere until **Try again** succeeds. Closing the tab first loses them, which is why the browser asks before closing.
