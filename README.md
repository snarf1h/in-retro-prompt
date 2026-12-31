# In Retro-Prompt

Your year with Claude, the 1995 edition. It counts your claude.ai chats and your Claude Code history together and turns them into a story you can tap through and share.

**Make yours: https://snarf1h.github.io/in-retro-prompt/**

![Five sample slides](docs/sample.png)

*Sample numbers for a made-up person called Sam.*

## Make yours

**On the web page:** open [the page](https://snarf1h.github.io/in-retro-prompt/), press **Make mine** and follow the three steps. You need a computer, because Claude's data export can't be downloaded in the phone apps.

**In Claude Code:** install the plugin and type `/retro-prompt`. It needs [Node](https://nodejs.org) 18 or newer.

```
/plugin marketplace add snarf1h/in-retro-prompt
/plugin install in-retro-prompt@in-retro-prompt
```

You can also run it without Claude: `node cli/retro-prompt.mjs --chat <your export>`. Add `--help` for the options.

## What it does with your data

Nothing leaves your computer. The page is a single file with no analytics and no outside requests, and its security policy tells the browser to block every connection. You can turn off your internet and it still works.

- From an export it opens only the chats, projects and page list. It never opens the files with your billing, sign-in history, email address or memories.
- **Safe to share** shows numbers, hours and broad topics. Topics that look like health, money, relationships, job hunting, politics, religion or law are counted as "Everything else".
- **Private** adds your first prompt, project names, titles and swear words. It's off by default.
- The HTML file that the command makes holds the private view too. Share the pictures, not the file, or use `--safe`.

## How the numbers work

- **Prompts** are messages you typed. Helper agents, scheduled jobs, notifications and pasted text don't count.
- **Hours** are estimated from message times. Pauses over 10 minutes don't count, and two sessions at once count once.
- **Cost** is what the API would have charged at the prices of December 24, 2026. It isn't what you paid. Claude Code logs its exact token counts. The chat export has none, so chats are a rough guess from their length.
- **Where you stand** compares your monthly Claude Code use with 1,451 people on Viberank. They signed themselves up, so they use AI more than most. If you only chat, it compares your messages with the ChatGPT average of mid-2025 instead: 2.5 billion messages a day from 700 million weekly users.
- **Paper and disks:** 500 words a page, 27.94 cm a page, a CN Tower of 553.3 m, 1.44 MB a floppy, a 28.8k modem at 3,600 bytes a second.

Claude Code deletes sessions after 30 days by default, so that part may only cover your last month. To keep more from now on, set `"cleanupPeriodDays": 400` in `~/.claude/settings.json`.

Used two computers? Run the command with `--counts` on one and `--add` its small file on the other. It holds numbers only.

## Sources

- [Claude API prices](https://platform.claude.com/docs/en/about-claude/pricing) and [Claude Code's average cost for company developers](https://code.claude.com/docs/en/costs)
- Viberank, "AI coding usage data", https://www.viberank.app/data (accessed 2026-12-24), CC BY 4.0
- ChatGPT's [700 million weekly users](https://openai.com/index/how-people-are-using-chatgpt/) (OpenAI) and [2.5 billion messages a day](https://c3.unu.edu/blog/what-over-2-5-billion-daily-messages-reveal-about-how-people-use-chatgpt) (United Nations University), 2025
- [Average reading speed](https://www.gwern.net/doc/psychology/linguistics/2019-brysbaert.pdf), Brysbaert, 2019
- 1995 prices: [America Online](https://money.cnn.com/1996/10/29/technology/aol/), [Windows 95](https://archive.seattletimes.com/archive/19950607/2125167/microsoft-suggests-20995-retail-price-for-windows-95)

## Build and test

No packages to install. `node tools/build.mjs` writes the page to `docs/`, and `python tools/pictures.py` makes the pictures there. `node --test tests/engine.test.mjs tests/cli.test.mjs` runs the counting tests. `python tests/page_test.py <folder>` drives the page in a browser (needs Playwright and Pillow; add `webkit` for Safari's engine).

## Credits and licence

MIT. Built on the counting code of [claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk, with ideas from its contributors. See [NOTICE.md](NOTICE.md).

An unofficial project for people who use Claude. It isn't made by, endorsed by or connected to Anthropic, Microsoft, America Online or OpenAI.
