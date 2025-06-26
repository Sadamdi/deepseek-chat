import { extractAttachment } from "../lib/documentExtractor.js"
import { replyInPages } from "../lib/replyPager.js"
import { askModel, lookAtImage } from "../providers/llmClient.js"
import { readGoogleLink } from "../providers/workspaceReader.js"

const isPicture = (type = "") => type.startsWith("image/") && type !== "image/gif"

const describePicture = async (message, attachment) => {
  const stamp = new Date()
  const origin = `Gambar dari ${message.author.username} di server ${message.guild.name}, ${stamp.toLocaleTimeString()} ${stamp.toLocaleDateString()}`
  const note = message.content ? `\n\nPesan pengirim: "${message.content}"` : ""
  return `${origin}${note}\n\nUraian gambar:\n${await lookAtImage(attachment.url)}`
}

const toText = async (message, attachment) => {
  const type = attachment.contentType ?? ""
  if (isPicture(type)) return describePicture(message, attachment)
  if (type.startsWith("video/")) return "Ada video yang dikirim, tetapi video belum bisa diuraikan."
  return (await extractAttachment(attachment)) ?? "Jenis file ini belum didukung."
}

const answerAttachment = async (message, attachment) => {
  try {
    return await askModel(message.channel.id, `Tolong analisis: ${await toText(message, attachment)}`)
  } catch (error) {
    console.error(`Lampiran ${attachment.name} gagal diproses:`, error)
    return `Lampiran ${attachment.name} gagal diproses.`
  }
}

const EMBED_LINES = [
  ["Penulis", (embed) => embed.author?.name],
  ["Judul", (embed) => embed.title],
  ["Deskripsi", (embed) => embed.description],
  ["Kolom", (embed) => embed.fields?.map((field) => `${field.name}: ${field.value}`).join("\n")],
  ["Catatan kaki", (embed) => embed.footer?.text],
  ["URL", (embed) => embed.url],
]

// Pesan terusan bisa hanya berisi embed, jadi teksnya dirangkai dari embed.
const flattenEmbeds = (embeds) => {
  const blocks = embeds.map((embed, index) => {
    const lines = EMBED_LINES.map(([title, pick]) => [title, pick(embed)])
      .filter(([, value]) => value)
      .map(([title, value]) => `${title}: ${value}`)
    return `Embed ${index + 1}:\n${lines.join("\n")}`
  })
  return `Ini pesan terusan yang hanya berisi embed:\n\n${blocks.join("\n\n")}`
}

const answerText = async (message) => {
  let text = message.content
  if (!text.trim() && message.embeds.length) text = flattenEmbeds(message.embeds)

  const linked = await readGoogleLink(text)
  if (linked) return linked

  const picture = message.embeds.find((embed) => embed.image?.url)?.image.url
  if (picture) text += `\n\nUraian gambar pada embed:\n${await lookAtImage(picture)}`

  return askModel(message.channel.id, text)
}

export const routeMessage = async (message, { respondChannels }) => {
  if (message.author.bot || !respondChannels.includes(message.channel.id)) return

  try {
    await message.channel.sendTyping()

    const files = [...message.attachments.values()]
    const reply = files.length
      ? (await Promise.all(files.map((file) => answerAttachment(message, file)))).join("\n\n")
      : await answerText(message)

    await replyInPages(message, reply)
  } catch (error) {
    console.error("Pesan gagal diproses:", error)
    await message.reply("Maaf, pesanmu gagal diproses.")
  }
}
