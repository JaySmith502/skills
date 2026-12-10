# Authoring tutorials

## Contents
- Setup
- Spec format
- Helpers
- Selectors that hold up
- Narration
- Teardown
- Pitfalls already hit

## Setup

```bash
ENGINE_DIR="$HOME/.claude/skills/app-tutorial-video/engine"   # or wherever this skill lives
(cd "$ENGINE_DIR" && pnpm install)          # once; playwright lives here
npx --prefix "$ENGINE_DIR" playwright install ffmpeg   # Playwright's own video encoder
pip install -U edge-tts                      # old versions get HTTP 403 from Microsoft
ffmpeg -version && ffprobe -version          # system ffmpeg on PATH, for composing
```

Chrome must be installed: the engine launches `channel: "chrome"`, so no Playwright browser download is needed.
Run everything from the workspace (the `demo-studio` folder, see SKILL.md), because `out/` and `probe/` are relative to the cwd.

## Spec format

```ts
import type { Tutorial } from "<absolute path to this skill>/engine/src/render.ts"   // forward slashes on Windows too
import { APP_URL, signIn, undoLocalWrites } from "./_client.ts"

const t: Tutorial = {
  title: "Logging your time",        // shown on the library page
  role: "staff",                     // groups the library page
  page: "/time",
  summary: "Add a project row, type your hours, see what is left.",
  baseUrl: APP_URL,
  voice: "en-US-AvaMultilingualNeural", // default; `edge-tts --list-voices` for others (id-ID-GadisNeural for Bahasa)
  rate: "+0%",
  setup: signIn("member"),           // off camera; its cookies carry into the recording
  teardown: undoLocalWrites("member", ["time_entries"]),
  startPath: "/time",
  steps: [
    { say: "This is your timesheet.", do: async (h) => h.highlight(h.page.getByRole("heading", { name: "Timesheet" })) },
    { say: "To start, click Add row.", do: async (h) => h.click(h.page.getByRole("button", { name: "Add row" })) },
    { say: "That's it." },             // a step without `do` just holds on screen while it is spoken
  ],
}
export default t
```

Each step lasts as long as its narration (plus a short gap) or its action, whichever is longer. Keep actions shorter than the line.

`_client.ts` holds the base URL, test logins (read from the repo's env file, never hard-coded) and `signIn(role)`.
Copy `examples/_client.ts` and adapt it.

## Helpers (`h` inside `do`)

| Helper | Does |
|---|---|
| `h.point(t)` | glide the cursor to it (keeps it above the caption) |
| `h.click(t)` | glide + click with a ripple |
| `h.type(t, text)` | click, then type at human speed |
| `h.highlight(t)` | outline box + dim the rest until the step ends |
| `h.card("Label")` | the nearest bordered box around that exact text: use this to highlight a card/panel/table |
| `h.keepClear(t)` | scroll so it sits above the caption bar (bottom ~190px) |
| `h.scrollTo(t)` | smooth-scroll it to the middle |
| `h.goto(path)` | navigate and keep the overlay |
| `h.pause(ms)` | wait |
| `h.page` | the Playwright page, for anything else |

`t` is a CSS selector string or a Playwright Locator. After a click that navigates, `await h.page.waitForURL(...)`,
`waitForLoadState("networkidle")`, then `h.page.evaluate(() => (window as any).__demo?.ensure())` to redraw the overlay.

## Selectors that hold up

Order of preference: `getByRole(role, { name })` → `getByLabel(aria-label)` → `getByText(exact)` → CSS.
Read the component source for the real strings. CSS `text-transform: uppercase` doesn't change the DOM text, so match the source casing.
Scope duplicates: the "Add row" button in a dialog is `page.getByRole("dialog").getByRole("button", { name: "Add row" })`.
Don't highlight with `xpath=ancestor::*[N]`. It grabs the whole page. Use `h.card(text)` or `ancestor::tr[1]`/`ancestor::td[1]`.

## Narration

- Second person, present tense: "Click Add row", "Here you see…". Say what's happening as it happens on screen.
- One idea per step, 1–2 sentences, under ~25 words. Read numbers the way a person would ("twenty and a half hours").
- Use the app's own labels, in the app's language. Explain *why* a thing matters once ("so you can rebalance early").
- Open with what the page is for and who it's for. Close with the habit that keeps the data right.
- English for English-speaking client teams. Match the audience if the user asks for another language (switch the voice too).

## Teardown

Write the smallest undo that's provably right, then verify with a SQL count after the run.
For local Supabase, `docker exec supabase_db_<project> psql -U postgres -tAc "<sql>"` works. See `undoLocalWrites` in
`examples/_client.ts` (deletes rows a login created since the run started: `"table"`, `"table:user_col"`, `"table:*"`).
Check the author column is really filled before relying on it: an `updated_by` column that the app never fills needs `table:*`.

## Pitfalls already hit

- Git Bash turns `/dashboard` into `C:/Program Files/Git/dashboard`: `export MSYS_NO_PATHCONV=1`.
- `edge-tts` 403 → `pip install -U edge-tts`.
- Playwright "Executable doesn't exist … ffmpeg" → `npx playwright install ffmpeg`.
- Parallel renders film each other's test data. Render sequentially.
- Picking a combobox option can auto-open the next field (focus moves). That's fine, but don't narrate as if the user clicked it.
- Next.js dev badge ("Rendering…") is hidden by the overlay CSS. If another framework shows a dev overlay, add its selector in `overlay.ts`.
- Docker Desktop may be off: start it, then wait for the DB container to be healthy before `supabase start` succeeds.
- A test login that "should" work may not (password drifted). Reset it in the local DB only and report it.
- `pnpm dev` can degrade to 10–15 s per request after hours of use; `page.goto` then times out in `signIn`. Film against a
  production build (`next start`, e.g. :3200) when one exists: check `.next/BUILD_ID` is newer than the last UI commit and
  that the bundle has the local Supabase URL (`grep -rl 127.0.0.1:54321 .next/static`). `_client.ts` reads `APP_URL`.
- Teardown used to be skipped when a step threw, leaving test rows behind. The engine now runs teardown on failure too,
  but still check with a count after a failed run.
- Writes also leave rows in side tables: audit logs and notification tables. `undoLocalWrites`
  clears both for the run window; join-tables without `created_at` (e.g. `project_members`) need `extraSql` by id.
- Base UI tabs are `role="tab"` (not button/link); Base UI Select options are `role="option"` after clicking the trigger
  (`getByLabel(aria-label)`); shadcn cards are `[data-slot=card]`, which is a steadier highlight than `h.card()` when the
  title text isn't unique.
- `fullPage` probe screenshots of a shell with an inner scroll container only show the viewport; scroll in the video instead.
- A zero-height element (e.g. a nav with `overflow-x-auto` in a flex column without `shrink-0`) is invisible but still in the
  DOM: check `boundingBox()` when a probe shows an unexplained gap. That's an app bug worth reporting.
- Contact sheet for QC: tile all step stills into one image with ffmpeg (`-i out/<name>/frames/step-%02d.png -vf tile=4x3`)
  so one look covers a whole video. `drawtext` labels crash on some Windows ffmpeg builds; skip them.

- **Hidden inputs in table rows.** Server-action forms put `<input type="hidden">` (ids) first in each row, so `row.locator("input").first()` waits forever on an invisible field. Use `row.locator("input:not([type=hidden])").first()`.
- **Short lines + slow actions.** The QC frame (and the viewer) sees the action only if it lands while the line is spoken. A two-second line ("Utilisation holds each person's month.") ends before a scroll + tab click finishes; give a step with navigation a line of 4+ seconds.
- **App bug found while filming.** Don't film around it silently. Fix it on its own branch in a worktree (separate session is fine), run that build on a fresh port, re-render the affected videos against it, and name the branch in the report so it gets merged.
- **Orphaned servers.** Before stopping someone's server, check it has no established connections and its launching shell is gone (`Get-NetTCPConnection`, parent process chain); only then stop it, and only when the user says it's unused.
- **Typing into a cell that already has a value appends.** `type("17")` into a cell holding 27 gives 2717, the app rejects it and the narration lies. Click, `Control+A`, then type.
- **Highlight the card row, not "parent of a card".** `card(...).locator("xpath=..")` can be the whole page. For a strip of stat cards, find the nearest ancestor that holds both the first and last card's label (`ancestor::*[.//*[text()='Last']][1]`).
- **Loose text matches hit chrome.** `getByText(/account lead/i)` matched the role label under the user's email, not the notification. Point at the full visible sentence.
- **Search filters hide list items.** After a step typed into a search box, later steps that point at other list items time out. Clear the search (`fill("")`) first.
- **Wide tables scroll sideways.** Pointing at a far-right column scrolls the table, and later rows show without names. Point at the name cell, or reset `scrollLeft` to 0 before the next step.
- **Thin role data.** A role whose test login sees near-empty pages makes a useless video. Seed a reversible demo set (one SQL file plus an exact undo file, fixed ids like `dec0de00-…`), e.g. a demo team member linked to the lead's login, a vertical and managed people, a few entries this week. DB triggers that record "who did it" (notifications, audit) need an actor: set `request.jwt.claims` to an admin inside the seed transaction, or nothing is recorded.
