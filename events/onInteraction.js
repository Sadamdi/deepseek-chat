const actions = {
  async listen(interaction, store) {
    const target = interaction.options.getString("target") ?? interaction.channel.id
    const watched = store.current.respondChannels

    if (watched.includes(target)) return interaction.reply(`Channel ${target} sudah disimak.`)

    watched.push(target)
    const note = store.save()
      ? `Siap, channel ${target} sekarang disimak.`
      : "Channel belum tersimpan, coba sekali lagi."
    return interaction.reply(note)
  },
}

export const routeInteraction = async (interaction, store) => {
  if (!interaction.isCommand()) return
  await actions[interaction.commandName]?.(interaction, store)
}
