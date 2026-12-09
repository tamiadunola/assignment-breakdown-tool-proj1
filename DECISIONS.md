# Decisions

Plain-language notes on what changed in Release 1 and why. Each entry is written so it can be explained out loud in an interview.

## 1. Removed unused starter files and fixed the tab title

**What:** Deleted `src/App.css`, `src/assets/` (hero.png, react.svg, vite.svg) and `public/icons.svg`. Changed the browser tab title from `assignment-breakdown` to `Assignment Breakdown`.

**Why:** These files came with the Vite starter template and nothing in the app used them. Leaving them in is like keeping the packaging after you've moved into a new flat: it takes up space and makes visitors wonder whether it matters. Fewer files means less to read and less to wonder about.

## 2. Cleaned up indentation

**What:** Re-indented `addSubtasks` and `updateAssignment` in `App.jsx`, and `handlePlan` and `handleOutline` in `AssignmentCard.jsx`.

**Why:** The code ran the same before and after, but the inside of those functions sat at the wrong depth, so it was hard to see where each function started and ended. Consistent indentation is like consistent paragraph spacing in an essay: it lets the reader see the structure at a glance.
