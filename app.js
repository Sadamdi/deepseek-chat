import { Client, GatewayIntentBits as Intent } from "discord.js"
import dotenv from "dotenv"
import { settings } from "./core/settings.js"
import { routeInteraction } from "./events/onInteraction.js"
import { routeMessage } from "./events/onMessage.js"
import { publishCommands } from "./interactions/register.js"

dotenv.config()

const bot = new Client({
  intents: [Intent.Guilds, Intent.GuildMessages, Intent.MessageContent, Intent.DirectMessages],
})

settings.follow()

bot
  .once("ready", () => {
    console.log("Bot sudah online.")
    publishCommands()
  })
  .on("messageCreate", (message) => routeMessage(message, settings.current))
  .on("interactionCreate", (interaction) => routeInteraction(interaction, settings))
  .on("error", (error) => console.error("Client Discord bermasalah:", error))

bot.login(process.env.DISCORD_BOT_TOKEN).catch((error) => {
  console.error("Login gagal:", error)
  process.exit(1)
})
