---
name: app-tutorial-video
description: Make narrated screen-recorded tutorial videos of a web app we built for a client, with nobody at the keyboard. Claude reads the codebase to find the pages and roles, writes the steps and narration, drives the app in Chrome with Playwright while recording (visible cursor, captions, highlights), voices it with AI TTS, and delivers MP4s, captions and a library page. Use this whenever the user asks for a tutorial, walkthrough, demo video, how-to video, training video, onboarding video, screen recording or "video guide" of an app or a page/feature of it, for any client, even if they only say "bikin video tutorial", "rekamin flow X", "guide buat user", "per role", or "update video-nya, UI-nya berubah".
---

# App tutorial videos

The user wants a tutorial library they never have to record or script themselves. They usually say only what app and roughly what scope.
So: work out the scope from their words, find everything else in the codebase, and come back with finished, checked videos.

The engine is bundled in `engine/` (this skill's folder, usually `~/.claude/skills/app-tutorial-video`). Resolve the absolute
path of `engine/src` once at the start and use it as `$ENGINE` below. The workspace for tutorials and outputs (`tutorials/`, `out/`) is a
`demo-studio` folder next to the app's repo (create it on first use) unless the user names another place, e.g. Downloads.
The best examples are tutorials already in that workspace. `examples/_client.ts` is the starting helper for a new app.

## 1. Read the request: scope is whatever they asked for

| They say | You make |
|---|---|
| "semua", "tiap page", "full guide", nothing specific | One video per page, per role that can open it (see step 2). Group shared pages sensibly. |
| A role ("buat staff", "lead aja") | Every page that role can open, from that role's login |
| A page or feature ("timesheet", "allocation grid", "cara import") | That flow only, for each role that uses it differently (one video if they look the same) |
| "update", "UI berubah", "rerender" | Re-render the existing tutorials, fix the ones whose selectors broke, report what changed |
| A specific audience/language ("buat klien", "bahasa Indonesia") | Same, with narration and voice to match |

Don't ask them to list pages or write steps. That's what they want to avoid. Ask only when the scope is truly ambiguous *and* the
answer changes a lot of work (e.g. which of two apps). Otherwise pick, state the pick in one line, and go.

## 2. Map the app (from code, not from the user)

Read the project's `CLAUDE.md`/`README`, then the route list (`app/**/page.tsx` or the router), the nav/sidebar component,
and the auth/role checks. Build a page × role table: which roles see each page, what each page is *for*, and the 1–3 tasks
a user actually does there. Data scoping by role matters too (a lead seeing only their clients is worth saying in the video).

Then plan the videos: one main task per video, 45–90 seconds, 6–12 steps. A page with two unrelated jobs gets two videos.
A read-only page gets a "how to read this" tour. Order them the way a new user would learn the app.
For a big scope, show the user the plan as a short table *and keep going*, unless they've told you to wait.

## 3. Safe environment (non-negotiable, explain if it blocks)

- Record against **local or staging only, never production**. Check the env file the app runs with points at localhost/staging.
  A video that clicks "save" on prod writes real client data.
- Use the project's **test logins** (look for `.env.test-logins*`, seed files, `supabase/seed.sql`). If a role has no working
  login, fix it in the local DB only (and say so in the report).
- Every run that writes data needs a **teardown** that removes exactly what it wrote, verified with a count afterwards.
  The leftovers otherwise appear in the next video and corrupt the local data.
- The local DB is often a copy of prod, so **real client names and money appear on screen**. Fine for videos the client's own
  team will watch. Say so in the report, and warn before anything is meant for public or portfolio use.

Preflight checks: the app is up (start Docker/DB/dev server if needed). `edge-tts`, `ffmpeg`, Chrome and the engine deps are installed.
See `references/authoring.md` → Setup.

## 4. Look before you write

For each role, run the probe to screenshot the pages as that login sees them, then **look at the screenshots**:

```bash
export MSYS_NO_PATHCONV=1   # Git Bash on Windows, or "/time" becomes a Windows path
ENGINE="$HOME/.claude/skills/app-tutorial-video/engine/src"   # or wherever this skill lives
node --experimental-strip-types "$ENGINE/probe.ts" tutorials/<any-tutorial-for-that-role>.ts /page1 /page2
```

Read the page's components for exact button text, `aria-label`s and labels. Selectors come from there, not guesses.
Pick data that tells a story on screen (a red cell to fix, a flagged client) when it's there. That beats generic clicking.

## 5. Write the tutorial files

One file per video in `tutorials/`, named `<client>-<role>-<task>.ts`, sharing a `_<client>.ts` helper for logins and teardown.
The spec format, helpers, selector tactics and narration style are in `references/authoring.md`. Read it before the first file.

Narration in short: speak to the viewer ("you"), one idea per step, say what's on screen as it happens, plain words,
no UI jargon the app doesn't use, and end on the habit that keeps the data good.

## 6. Render one at a time, then check every frame

```bash
node --experimental-strip-types "$ENGINE/render.ts" tutorials/<name>.ts      # -> out/<name>/
```

Run renders **sequentially** (teardown of one must finish before the next films). Each render writes
`out/<name>/frames/step-NN.png`, one still per step. **Look at every one** before calling a video done:

- the right page and state for that line of narration, and the cursor/highlight on the thing being talked about
- the caption is not covering what the step is about, and the highlight is the card itself, not the whole page
- no leftovers from another run, no dev-mode badges or error overlays, nothing half-loaded
- teardown printed the expected count, and a DB count confirms it is clean

Fix and re-render until they all pass. Expect 1–3 passes on a new app. That's normal; the frames are how you find the problems.

## 7. Deliver

```bash
node --experimental-strip-types "$ENGINE/index.ts" out --title "<Client> app tutorials"
```

That writes `out/index.html` (all videos by role, playable, with captions) and `out/index.md`. Report to the user
(recap first, plain words):

- a table: role · video · what it covers · length
- full paths to `out/index.html` and the MP4s
- what you changed outside the videos (test logins, local data), and anything left running (Docker, dev server)
- caveats: real data on screen, TTS voice (free edge-tts; ElevenLabs/OpenAI TTS for paid delivery), pages skipped and why
- one next action for them, or "nothing needed"

Then save any new pitfall you hit into `references/authoring.md` so the next run avoids it.
