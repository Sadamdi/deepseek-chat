import fs from "fs"
import { fileURLToPath } from "url"

const FILE = fileURLToPath(new URL("../settings.json", import.meta.url))
const blank = () => ({ respondChannels: [] })

class SettingsStore {
  current = this.load()

  load() {
    try {
      if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify(blank(), null, 2))
      return { ...blank(), ...JSON.parse(fs.readFileSync(FILE, "utf-8")) }
    } catch (error) {
      console.error("Pengaturan tidak terbaca:", error)
      return blank()
    }
  }

  save() {
    try {
      fs.writeFileSync(FILE, JSON.stringify(this.current, null, 2))
      return true
    } catch (error) {
      console.error("Pengaturan tidak tersimpan:", error)
      return false
    }
  }

  follow() {
    fs.watchFile(FILE, (now, before) => {
      if (now.mtime === before.mtime) return
      console.log("settings.json berubah, memuat ulang.")
      this.current = this.load()
    })
  }
}

export const settings = new SettingsStore()
