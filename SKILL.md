---
name: retro-prompt
description: Make the user's In Retro-Prompt, a year recap of how they used Claude (Claude Code history plus an optional claude.ai export) as a 1995-style story page. Use only when the user asks for it ("/retro-prompt", "make my In Retro-Prompt", "my Claude year recap"). Never start it on your own.
argument-hint: "[path to claude.ai export] [year]"
---

# In Retro-Prompt

Makes one HTML page from the user's own files. Everything runs on their computer; the script makes no network requests. What they typed with the command (may be empty): $ARGUMENTS

## Steps

1. **Check Node.** Run `node --version`. It needs 18 or newer. If it's missing, tell the user to get it from nodejs.org, or to use the web page instead (https://snarf1h.github.io/in-retro-prompt/), and stop.
2. **Ask one thing**, unless they already said: do they also want their claude.ai chats in it? If yes, they need their export: on a computer, claude.ai > Settings > Privacy > Export data. The emailed link works for 24 hours and gives a small `manifest` file with a link for each part. They need `conversations`, `projects` and `frames`, saved in one folder. They can skip the rest: `light_metadata` holds billing and sign-in details, and the script never opens it. Don't look for the export yourself and don't open those files. If they'd rather not, go on without it.
3. **Make the page:**
   `node "${CLAUDE_SKILL_DIR}/cli/retro-prompt.mjs" --name "<their first name>" [--chat "<zip or folder>"] [--year <year>]`
   It opens in their browser and prints where it was saved. Large histories take a minute or two.
4. **Offer the tips slide** in one line: "Want me to write up to three lines about your year for one extra slide? You approve them first." If they say no, you're done.
   - Get the numbers with the same command plus `--facts --no-open`. Use only what it prints. Don't read their transcripts or export for this.
   - Write three short lines (under 140 characters each) that follow "Did you know…". Dry and kind, about habits and numbers. Never about health, money, relationships, job hunting or politics. No names of people, employers, clients or projects. Every number must match the facts exactly.
   - Show them and wait for a yes. Change or drop what they don't like.
   - Save the approved lines as a JSON list in a temporary file and run the command from step 3 again with `--tips "<that file>"`.

## Good to know

- Claude Code deletes sessions after 30 days by default, so the Claude Code part may be short. The page says so. To keep more from now on, they can set `"cleanupPeriodDays": 400` in `~/.claude/settings.json`. Offer it, and don't change it without a yes.
- **Two computers:** run it with `--counts` on the other one. That writes a small file with numbers only. Add it here with `--add "<file>"`.
- The page has a private view with their first prompt and project names. Tell them to share the pictures, not the HTML file.
- Don't repeat the numbers in the chat before they've seen the page. Opening it is the fun part.
