# Agent Hub database schemas

Create these only after the person approves. Put them inside the private Agent Hub page.

## Inbox

Raw intake from any agent or automation. Automated sources write only new rows here.

| Column | Type | Values |
| --- | --- | --- |
| Title | Title | Short, searchable, no agent-name prefix |
| Source | Select | One option per tool the person uses (e.g. Claude chat, Claude Code, ChatGPT, Voice note, a bot's name), plus Manual |
| Kind | Select | Decision / Update / Idea / Task / Fact / Preference |
| Project | Relation → Projects | |
| Captured at | Date | When it happened |
| Source link | URL | Where it came from, if anywhere |
| Status | Select | New / Merged / Discarded |
| Merged into | URL | The memory or project page it was merged into |

## Projects

| Column | Type | Values |
| --- | --- | --- |
| Name | Title | |
| Status | Select | Active / Paused / Done |
| Kind | Select | Client / Internal / Partner / Personal |
| Summary | Text | One line |
| Aliases | Text | Other names agents may use for it |
| Links | URL | Repo, drive folder or live page |
| Memory | URL | The project's memory page |

## Change Log

One row per meaningful change. Query this first for "what changed" questions.

| Column | Type | Values |
| --- | --- | --- |
| Change | Title | Short, searchable, e.g. "Acme: audit replaced by 30-day pilot" |
| Memory | URL | The memory page the change updated |
| Project | Relation → Projects | |
| Kind | Select | New fact / Status change / Decision / Correction / Reversal |
| Importance | Select | High / Medium / Low |
| Effective date | Date | When it changed in reality. Full day only if known |
| Recorded date | Date | When it was logged |
| Before | Text | One sentence |
| After | Text | One sentence. Start with the month if only a month is known |
| Source | Select | Dream pass, Import, Manual, plus one option per agent |

Importance rules: Reversals and Corrections are always High. Client scope, pricing or status changes are High. Other decisions are Medium. Minor details are Low.

Never edit or delete existing Change Log rows. If a change is itself corrected, add a new row.
