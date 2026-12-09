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
