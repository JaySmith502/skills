# Memory page format: Current and History

Every memory page in Notion's Memories database uses this body. Keep the page's title (the topic, not the fact) and its Type (Profile / Preference / Work / People / Notes).

```markdown
## Current

<callout icon="🟢" color="green_bg">
As of <date start="YYYY-MM-DD" /> · Salience: High|Medium|Low · Volatility: Volatile|Stable · Last confirmed: <date start="YYYY-MM-DD" />
</callout>

Project: <link to the Projects row, if any>

- Only what is true now. One standalone bullet per fact.
- Refer to the person by name, never "the user".

## History

- <date start="YYYY-MM-DD" />: was X → now Y.
- Sept 2026: was X → now Y. (Month-only dates stay month-only; never invent a day.)
- <date start="YYYY-MM-DD" />: Imported into Notion.
```

## Rules

- **As of**: the date of the newest fact on the page.
- **Salience**: High = active work with recent activity, decisions, or things the person flagged. Medium = ongoing but quiet. Low = paused, done or background.
- **Volatility**: Volatile = changed more than once, or within the last 30 days. Stable otherwise.
- **History** is newest first. Nothing is lost: everything on the page lives in Current or History.

## Changing a memory

1. Put the new truth in Current.
2. Move what it replaced into History as "was X → now Y" with its date.
3. Update the As of and Last confirmed dates.
4. Add one Change Log row.

## Recall

- Rely on Current by default. Open History only for "what changed", "why" or "when" questions.
- When two facts disagree, the newer effective date wins. Page edit time alone is not evidence.
- If a topic has a Change Log row from the last 14 days, say so when you use it ("this changed Oct 19: ...").
