import { SlashCommandBuilder } from "discord.js"

export const catalog = [
  new SlashCommandBuilder()
    .setName("listen")
    .setDescription("Minta bot menyimak sebuah channel")
    .addStringOption((input) =>
      input.setName("target").setDescription("ID channel (kosongkan untuk channel ini)"),
    ),
].map((entry) => entry.toJSON())
