# Hub rules for the Agent Operating Guide

Append these sections to the guide created by Notion's official setup. Replace each `<link>` with the verified Notion link. Show the person the text before saving.

```markdown
## Agent Hub

- Hub: <link to Agent Hub>
- Inbox: <link> (raw intake)
- Projects: <link>
- Change Log: <link> (what changed, and when)
- Memories and About: Notion's built-in memory destination

## Memory format: Current and History

Every memory page has a Current section (only what is true now, with a status line: As of · Salience · Volatility · Last confirmed) and a History section (dated "was X → now Y" lines, newest first; month-only dates stay month-only).
When you change a memory, put the new truth in Current, move what it replaced into History with its date, update the dates, and add one Change Log row.

## Recall: newer wins, changes get called out

- Rely on Current by default. Open History only for "what changed", "why" or "when".
- When two facts disagree, the newer effective date wins.
- If a topic has a Change Log row from the last 14 days, mention the change when you use it.
- For "what's new" or catch-up questions, query the Change Log first: newest effective date first, High importance first.
- Prefer High-salience memories when several match.
- Read About's Recently changed section at session start.

## Change Log write contract

One row per meaningful change: Change, Memory URL, Project, Kind (New fact / Status change / Decision / Correction / Reversal), Importance, Effective date (full day only if known), Recorded date, Before, After, Source. Reversals and Corrections are always High. Never edit or delete existing rows.

## Inbox write contract (any source)

- Title: short and searchable. Body: the note itself, standing on its own.
- Source, Kind, Project (if clear), Captured at, Source link, Status = New.
- Automated sources (bots, voice-note pipelines, scripts) write ONLY new Inbox rows and never edit anything else.

## Dreaming

A scheduled task consolidates the Inbox and recent changes into memories each night and compresses old, quiet history on Sundays. It never deletes, never changes project status, and only proposes setup updates.

## Boundaries

No deleting, moving, archiving or reorganizing pages, no sharing changes, and no new schemas without approval. Never store secrets.
```

The "User preferences and exclusions" section (setup choice, memory-write consent, dreaming consent) is written by the person, not the agent. Offer them the lines; don't save standing permissions on their behalf.
