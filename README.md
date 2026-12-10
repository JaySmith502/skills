# Skills by Jay Smith

Agent skills for AI agents that do real work. Each skill is a folder with a `SKILL.md`, following the open [Agent Skills](https://agentskills.io) format, so it works in Claude Code, Claude.ai, Claude Desktop, and any agent that reads skills.

## Skills

| Skill | What it does |
| --- | --- |
| [notion-memory-hub](skills/notion-memory-hub) | Turns Notion into one shared memory for all your AI agents. Raw notes land in an Inbox, memories keep current truth on top with dated history below, a Change Log records what changed and when, and a nightly "dreaming" pass consolidates it all. Requires the [Notion MCP](https://mcp.notion.com/mcp). |
| [app-tutorial-video](skills/app-tutorial-video) | Makes narrated, screen-recorded tutorial videos of a web app with nobody at the keyboard. Claude maps pages and roles from the code, drives the app in Chrome with Playwright (cursor, captions, highlights), adds AI narration, and delivers MP4s, captions and a library page. Needs Node 22.6+, Chrome, ffmpeg and `edge-tts`; see [its setup](skills/app-tutorial-video/README.md). |

## Install

Pick whichever route fits your setup.

### Claude Code (plugin marketplace)

```
/plugin marketplace add JaySmith502/skills
/plugin install notion-memory-hub@jaysmith-skills
/plugin install app-tutorial-video@jaysmith-skills
```

Or from your shell:

```bash
claude plugin marketplace add JaySmith502/skills
claude plugin install notion-memory-hub@jaysmith-skills
claude plugin install app-tutorial-video@jaysmith-skills
```

Updates arrive when you refresh the marketplace.

### Skills CLI (Claude Code, Cursor, Codex and other agents)

```bash
npx skills add JaySmith502/skills --skill notion-memory-hub
npx skills add JaySmith502/skills --skill app-tutorial-video
```

Add `-g` to install for all projects instead of the current one. Run `npx skills add JaySmith502/skills` without `--skill` to pick from the full list.

### Claude.ai or Claude Desktop (upload)

1. Download `notion-memory-hub.zip` or `app-tutorial-video.zip` from the [latest release](https://github.com/JaySmith502/skills/releases/tag/skills-latest).
2. Upload the zip in the Skills section of Claude's settings.

### Manual

Copy the skill folder into your agent's skills directory:

```bash
git clone https://github.com/JaySmith502/skills.git
cp -r skills/skills/notion-memory-hub ~/.claude/skills/
cp -r skills/skills/app-tutorial-video ~/.claude/skills/
```

Use `.claude/skills/` inside a project to install it for that project only.

## Use

- **notion-memory-hub**: ask your agent something like "Set up my Notion memory hub." It walks you through each step and asks before it creates anything.
- **app-tutorial-video**: this skill bundles a small engine that needs a one-time setup. You need Node 22.6+, Google Chrome, and `ffmpeg` on your PATH. Then, in the skill's `engine/` folder, run:

  ```bash
  pnpm install                    # or: npm install
  npx playwright install ffmpeg
  pip install -U edge-tts
  ```

  Where `engine/` lives depends on how you installed:
  - Upload, manual, or Skills CLI: `~/.claude/skills/app-tutorial-video/engine` (or `.claude/skills/...` in a project)
  - Claude Code plugin: `~/.claude/plugins/cache/jaysmith-skills/app-tutorial-video/<version>/skills/app-tutorial-video/engine`. Run the setup again after each plugin update, because each version gets its own folder.

  Restart Claude Code. Then, in your app's repo, type `/app-tutorial-video every page` (or name one page or role). Run it against a local or staging copy of the app, never production. See [its README](skills/app-tutorial-video/README.md) for details.

## Repo layout

```
.claude-plugin/marketplace.json   Claude Code marketplace catalog
skills/<skill-name>/SKILL.md      One folder per skill (CLI and manual installs read these)
skills/<skill-name>/references/   Templates the skill loads when needed
skills/<skill-name>/engine/       Bundled scripts, for skills that run code (app-tutorial-video)
.github/workflows/release.yml     Builds a downloadable zip for each skill
```

## License

[MIT](LICENSE)
