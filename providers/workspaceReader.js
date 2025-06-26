import axios from "axios"
import fs from "fs"
import { fileURLToPath } from "url"
import { parsePdf } from "../lib/documentExtractor.js"

const slidesToText = async (data, id) => {
  const scratch = fileURLToPath(new URL(`../temp_slide_${id}.pdf`, import.meta.url))
  fs.writeFileSync(scratch, data)
  try {
    return await parsePdf(scratch)
  } finally {
    fs.rmSync(scratch, { force: true })
  }
}

const SOURCES = [
  { title: "Google Docs", path: "document", suffix: "export?format=txt" },
  {
    title: "Google Slides",
    path: "presentation",
    suffix: "export/pdf",
    binary: true,
    convert: slidesToText,
  },
  { title: "Google Sheets", path: "spreadsheets", suffix: "export?format=csv" },
]

const fetchSource = async ({ title, path, suffix, binary, convert }, id) => {
  try {
    const { data } = await axios.get(`https://docs.google.com/${path}/d/${id}/${suffix}`, {
      ...(binary && { responseType: "arraybuffer" }),
    })
    return convert ? await convert(data, id) : data
  } catch (error) {
    console.error(`${title} ${id} gagal diambil:`, error.message)
    return `Isi ${title} (ID: ${id}) tidak bisa diambil.`
  }
}

/** Mengembalikan isi tautan Google yang ada di teks, atau null kalau tidak ada. */
export const readGoogleLink = async (text) => {
  for (const source of SOURCES) {
    const id = text.match(new RegExp(`docs\\.google\\.com/${source.path}/d/([\\w-]+)`))?.[1]
    if (id) return `Isi ${source.title} (ID: ${id}):\n${await fetchSource(source, id)}`
  }
  return null
}
