# Skills by Jay Smith

Agent skills for AI agents that do real work. Each skill is a folder with a `SKILL.md`, following the open [Agent Skills](https://agentskills.io) format, so it works in Claude Code, Claude.ai, Claude Desktop, and any agent that reads skills.

## Skills

| Skill | What it does |
| --- | --- |
| [notion-memory-hub](skills/notion-memory-hub) | Turns Notion into one shared memory for all your AI agents. Raw notes land in an Inbox, memories keep current truth on top with dated history below, a Change Log records what changed and when, and a nightly "dreaming" pass consolidates it all. Requires the [Notion MCP](https://mcp.notion.com/mcp). |

## Install

Pick whichever route fits your setup.

### Claude Code (plugin marketplace)

```
/plugin marketplace add JaySmith502/skills
/plugin install notion-memory-hub@jaysmith-skills
```

Or from your shell:

```bash
claude plugin marketplace add JaySmith502/skills
claude plugin install notion-memory-hub@jaysmith-skills
```

Updates arrive when you refresh the marketplace.

### Skills CLI (Claude Code, Cursor, Codex and other agents)

```bash
npx skills add JaySmith502/skills --skill notion-memory-hub
```

Add `-g` to install for all projects instead of the current one. Run `npx skills add JaySmith502/skills` without `--skill` to pick from the full list.

### Claude.ai or Claude Desktop (upload)

1. Download `notion-memory-hub.zip` from the [latest release](https://github.com/JaySmith502/skills/releases/tag/skills-latest).
2. Upload the zip in the Skills section of Claude's settings.

### Manual

Copy the skill folder into your agent's skills directory:

```bash
git clone https://github.com/JaySmith502/skills.git
cp -r skills/skills/notion-memory-hub ~/.claude/skills/
```

Use `.claude/skills/` inside a project to install it for that project only.

## Use

After installing, ask your agent something like "Set up my Notion memory hub." It walks you through each step and asks before it creates anything.

## Repo layout

```
.claude-plugin/marketplace.json   Claude Code marketplace catalog
skills/<skill-name>/SKILL.md      One folder per skill (CLI and manual installs read these)
skills/<skill-name>/references/   Templates the skill loads when needed
.github/workflows/release.yml     Builds a downloadable zip for each skill
```

## License

[MIT](LICENSE)
