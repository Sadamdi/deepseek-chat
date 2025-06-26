import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js"

const PAGE_SIZE = 3800
const LIFETIME = 300 * 60 * 1000

export const splitPages = (text) => {
  const pages = []
  let rest = text

  while (rest.length >= PAGE_SIZE) {
    const window = rest.slice(0, PAGE_SIZE)
    const cut = Math.max(...[" ", ".", "\n"].map((mark) => window.lastIndexOf(mark))) + 1
    const end = cut || PAGE_SIZE
    pages.push(rest.slice(0, end))
    rest = rest.slice(end)
  }

  if (rest) pages.push(rest)
  return pages
}

const button = (id, label, style, disabled = false) =>
  new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style).setDisabled(disabled)

class Pager {
  page = 0

  constructor(source, pages) {
    this.source = source
    this.pages = pages
  }

  render(frozen = false) {
    const { author, guild } = this.source
    const last = this.pages.length - 1

    const embed = new EmbedBuilder()
      .setColor("#0099ff")
      .setAuthor({ name: author.username, iconURL: author.displayAvatarURL() })
      .setDescription(this.pages[this.page])
      .setFooter({
        text: `${new Date().toLocaleString()} | Server: ${guild.name} | Halaman ${this.page + 1}/${last + 1}`,
        iconURL: guild.iconURL() || undefined,
      })

    const controls = new ActionRowBuilder().addComponents(
      button("pager:back", "◀️", ButtonStyle.Primary, frozen || this.page === 0),
      button("pager:next", "▶️", ButtonStyle.Primary, frozen || this.page === last),
      button("pager:drop", "Hapus", ButtonStyle.Danger, frozen).setEmoji("🗑️"),
    )

    return { embeds: [embed], components: [controls] }
  }

  async start() {
    const sent = await this.source.reply(this.render())
    const collector = sent.createMessageComponentCollector({ time: LIFETIME })

    collector.on("collect", async (click) => {
      try {
        if (click.user.id !== this.source.author.id) {
          await click.reply({ content: "Tombol ini bukan untukmu.", ephemeral: true })
          return
        }

        if (click.customId === "pager:drop") {
          collector.stop("deleted")
          await sent.delete()
          return
        }

        this.page += click.customId === "pager:next" ? 1 : -1
        await click.update(this.render())
      } catch (error) {
        console.error("Tombol halaman bermasalah:", error)
        collector.stop("error")
      }
    })

    collector.on("end", (_, reason) => {
      if (reason !== "deleted") sent.edit(this.render(true)).catch(() => {})
    })
  }
}

export const replyInPages = async (source, text) => {
  const pages = splitPages(text)
  if (pages.length) await new Pager(source, pages).start()
}
