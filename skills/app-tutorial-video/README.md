# app-tutorial-video (Claude Code skill)

Claude reads your web app's code, plans tutorial videos per page and role, drives the app in Chrome while recording
(cursor, captions, highlights), adds AI narration, and gives you MP4s, captions and a library page (`out/index.html`).

## Install (once)

1. Unzip so the folder sits at `~/.claude/skills/app-tutorial-video`
   (Windows: `C:\Users\<you>\.claude\skills\app-tutorial-video`).
2. Install what the engine needs:

```bash
cd ~/.claude/skills/app-tutorial-video/engine
pnpm install                       # or: npm install
npx playwright install ffmpeg      # Playwright's video encoder
pip install -U edge-tts            # free Microsoft TTS voices (old versions get HTTP 403)
ffmpeg -version                    # system ffmpeg must be on PATH
```

You also need Node 22.6+ (it runs `.ts` files with `--experimental-strip-types`) and Google Chrome.

3. Restart Claude Code.

## Use

Open Claude Code in your app's repo and ask, e.g.:

- `/app-tutorial-video` the timesheet page, per role
- "make tutorial videos for every page, save them in Downloads"
- "update the videos, the UI changed"

Claude needs the app running **locally or on staging (never production)** and test logins for each role.
Recordings of a local copy of prod data will show real client names on screen, so check before sharing videos outside the client.

`examples/_client.ts` is the per-app helper template (logins read from an env file, `signIn`, `undoLocalWrites` teardown).
Claude copies and adapts it for your app.
