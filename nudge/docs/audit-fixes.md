# Nudge: UX/UI audit fix log

Response to the *Nudge – Lumen Crafts UX/UI Audit & Product Improvement Backlog* (NUD-001 to NUD-023).
All fixes are in the clickable demo (`demo/template.html` → `demo/index.html`). Store-level changes
(`src/db.js`, `src/memstore.js`, `src/commands.js`) apply to the server too and are covered by `npm test`.

Verification: an automated browser run (Chromium) exercises each flow below at 1440, 1024, 768 and 390 px,
in light and dark themes, checks that nothing overflows sideways and that there are no console errors, and measures the contrast of
every visible text element against WCAG AA (0 failures in either theme). `npm test`: 36 passing.

| ID | Pri | Status | What changed |
|---|---|---|---|
| NUD-001 | P1 | Fixed | Fixed reading order: page title + who you are working as → 5 equal-size KPI cards → tabs → view. KPI cards are buttons that jump to the matching view or filter. One primary (filled) button per area. |
| NUD-002 | P2 | Fixed | Proper tablist (ARIA roles, arrow-key navigation) with an underline active state, live counts (open leads, open follow-ups, messages sent) and a one-line description of each tab's purpose. |
| NUD-003 | P1 | Fixed | Chat column widened to 340–420 px, bubbles 90 % wide, more padding, 15 px text, long text wraps instead of clipping. |
| NUD-004 | P1 | Fixed | Suggestions wrap onto rows (scroll vertically if many, nothing clipped) and can be hidden. Composer is an auto-growing textarea: Enter sends, Shift + Enter adds a line, send button disabled when empty, hint shown under the field. |
| NUD-005 | P1 | Fixed | Each team command now gets a structured confirmation card under the reply: what was created or changed (name, phone, stage before → after, value, reminder date + relative time, task, who gets the nudge, note text) with **Open lead** and **Undo**. Unclear or failed commands are marked "Needs more detail"; typos get "Did you mean *remind*?" (in `commands.js`, so live WhatsApp benefits too). |
| NUD-006 | P1 | Fixed | Card structure: name (primary, single line) + ⋯ menu; phone in +91 xxxxx xxxxx format and source (secondary); footer row with owner initial, priority, follow-up status, value, going-cold, lost reason. |
| NUD-007 | P1 | Fixed | ⋯ menu on every card (keyboard accessible): open, edit details, assign to a teammate, move to any stage, delete. Edit name / number / owner in the lead panel. Delete asks for confirmation in a dialog and can be undone. Everything persists across reloads. |
| NUD-008 | P1 | Fixed | Dragged card fades; target column gets a dashed outline, tint and "Drop to move to …" label. Moves show a toast with Undo. Dropping on Won asks for the value, on Lost asks for a reason. A drop for a lead that no longer exists changes nothing and says so. Touch and keyboard users move cards from the ⋯ menu. |
| NUD-009 | P2 | Fixed | Consistent card padding and minimum height; name/sub-line truncate with ellipsis; tags wrap inside the card; column header and count aligned. |
| NUD-010 | P0 | Fixed | Full lifecycle: create (chat or panel), **Done**, **+1 hour**, **Tomorrow 10 AM**, **Reschedule** (time, task, assignee). Status shown on every follow-up: Scheduled · nudge to X / Due now / Overdue · nudge delivered / Completed. Rescheduling re-arms delivery (`rescheduleReminder` in both stores). Clock shows the time-zone abbreviation; all times use the browser's zone. |
| NUD-011 | P1 | Fixed | KPIs split into **Overdue** and **Due later today** (no more mixed "2 due today · 1 overdue"). Follow-ups view filters Overdue / Later today / Upcoming / All open / Completed with counts, plus an owner filter. Counts come from the same records as the KPIs (checked automatically); completed items are excluded from pending counts. |
| NUD-012 | P2 | Fixed | 5-step type scale (13/14/15/18/26 px) as tokens; primary = 600–800 weight ink, secondary = muted 13–14 px. |
| NUD-013 | P1 | Fixed | Colours retuned (darker green for text and buttons, darker amber/red/muted). Every visible text passes 4.5:1 (3:1 large) in light and dark. Focus ring on every control. Status is always written in words ("Overdue", "Going cold", "Hot"), never shown by colour alone. |
| NUD-014 | P2 | Fixed | Spacing tokens (4/8/12/16/24/32 px) and a shared 12 px radius used across header, KPIs, tabs, board, panels and drawer. |
| NUD-015 | P1 | Fixed | ≥ 980 px: chat + workspace side by side, five columns fit without horizontal scroll at 1440 px. < 980 px: a WhatsApp / Workspace switch shows one at a time. < 760 px: board shows one stage at a time with a stage switcher. < 600 px: 2-column KPIs, single-row scrolling tabs. No horizontal overflow at 390, 768, 1024, 1440 px. |
| NUD-016 | P1 | Added | Lead panel: contact details, source, owner, created date, last activity, priority with reasons, follow-ups, full timeline incl. customer messages. |
| NUD-017 | P1 | Added | Search by name or number, owner filter (incl. unassigned), filters (hot, follow-up overdue, going cold), sort (priority, next follow-up, recent activity, value, name), clear filters. |
| NUD-018 | P1 | Added | Add-lead form checks while you type: same number blocks saving and links to the existing lead; same name/first name warns with links but allows saving. Editing a number checks the same. Chat `add` with a known number already returned "Already had". |
| NUD-019 | P2 | Added | Moving to Lost asks for a reason (Price, Timing, Chose a competitor, No response + details). Reason shows on the card, in the panel and in Insights. Chat `lost Priya too pricey` already stored one. |
| NUD-020 | P2 | Added | Insights tab: win rate, average won deal, leads by stage, leads/wins/value by source, lost reasons, per-person open leads, wins, value, follow-ups and overdue. |
| NUD-021 | P2 | Added | Roles: Asha = Owner, Ravi = Member. Members cannot delete leads, restore backups or reset (controls disabled with an explanation). Activity tab lists every change with who made it, filterable by person. |
| NUD-022 | P3 | Added | Priority 0–100 (Hot/Warm/Cool) from stage, recency, follow-up state and whether the customer reached out; reasons shown in the panel; sortable and filterable. |
| NUD-023 | P2 | Added | Data dialog: export leads as CSV (copy or download), full backup as JSON (copy or download), restore from a backup file (owner only, with confirmation), reset demo (owner only, with confirmation). |

## Definition of done

- [x] Acceptance criteria met (automated browser run, see above)
- [x] Desktop, tablet and mobile layouts tested (1440 / 1024 / 768 / 390 px)
- [x] Empty states (every column, list, filter and chart), success toasts and errors (duplicate number, bad backup file, blocked copy)
- [x] Data persists (reload test) and every board change can be undone
- [x] Keyboard: tabs (arrow keys), card menus (arrow keys, Esc returns focus), drawer (Esc, focus returns), dialogs, Enter to send
- [x] No regressions: 36 unit tests across SQLite and the browser store
- [ ] QA sign-off (yours)

## Known limits

- The demo is single-user per browser; roles are simulated by switching between Asha and Ravi.
- `public/app.html` (the SQLite-backed board served by the Node server) was not redesigned. The server API does not yet
  expose reschedule, owner changes or lost reasons, so the demo is the reference for porting those.
- Downloads go through the artifact viewer’s save prompt when hosted on claude.ai, and a normal browser download when the file is opened directly. If either is blocked, Copy still works and the page says so.
