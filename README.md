# DeepSeek Discord Companion

A Discord bot that answers questions, reads the files you drop in, and describes your images. Text replies come from DeepSeek models through OpenRouter, image analysis from Google Gemini.

## What it can do

| Capability | In short |
|---|---|
| Chat | Ask anything in a channel the bot watches |
| Document reading | PDF, Word, Excel, PowerPoint, and plain text or code files |
| Image insight | Gemini describes the picture and picks up the text in it |
| Google links | Pulls content from Docs, Sheets, and Slides |
| Paged Replies | Long answers are split into embeds you can flip through |
| In-Chat Controls | Slash commands change the bot's settings from Discord |
| Live settings | Edits to `settings.json` apply without a restart |

## Getting started

You need Node.js 16 or newer, a Discord bot token, at least one OpenRouter API key, and a Gemini API key.

```bash
git clone https://github.com/Sadamdi/deepseek-chat
cd deepseek-chat
npm install
npm start
```

Create a `.env` file before the first run:

```env
DISCORD_BOT_TOKEN=your_discord_bot_token
CLIENT_ID=your_client_id
GUILD_ID=your_guild_id

# OpenRouter keys, rotated when one fails (2 to 5 are optional)
DEEPSEEK_API_KEY=your_key
DEEPSEEK_API_KEY2=
DEEPSEEK_API_KEY3=
DEEPSEEK_API_KEY4=
DEEPSEEK_API_KEY5=

GEMINI_API_KEY=your_key
```

## Using it

1. Run `/listen` in a channel (or pass a `target` channel ID) so the bot starts answering there.
2. Type a question, attach a file, or paste a Google Docs, Sheets, or Slides link.

## Layout

```
app.js                    entry point
settings.json             channels the bot answers in
core/settings.js          load, save, and watch settings
events/onMessage.js       incoming messages and attachments
events/onInteraction.js   slash command handling
interactions/             command definitions and registration
providers/llmClient.js    DeepSeek and Gemini calls
providers/workspaceReader.js   Google Docs, Sheets, Slides
lib/documentExtractor.js  text extraction from uploads
lib/replyPager.js         paged embeds
```

## License

MIT. See [LICENSE](LICENSE).
