import { REST, Routes } from "discord.js"
import { catalog } from "./definitions.js"

export const publishCommands = async () => {
  const { DISCORD_BOT_TOKEN: token, CLIENT_ID: clientId, GUILD_ID: guildId } = process.env
  const api = new REST({ version: "9" }).setToken(token)

  try {
    await api.put(Routes.applicationGuildCommands(clientId, guildId), { body: catalog })
    console.log("Slash command sudah diperbarui.")
  } catch (error) {
    console.error("Gagal mendaftarkan slash command:", error)
  }
}
