import axios from "axios"
import fs from "fs"
import msoffice2pdf from "msoffice2pdf"
import { getTextExtractor } from "office-text-extractor"
import path from "path"
import pdf from "pdf-parse"
import { pipeline } from "stream/promises"
import { fileURLToPath } from "url"
import WordExtractor from "word-extractor"
import xlsx from "xlsx"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const INBOX = path.join(ROOT, "download")

const PLAIN_EXTENSIONS = new Set(
  "html js css json xml csv py java sql log md txt".split(" ").map((ext) => `.${ext}`),
)

export const parsePdf = async (file) => (await pdf(fs.readFileSync(file))).text

const saveToInbox = async ({ url, name }) => {
  fs.mkdirSync(INBOX, { recursive: true })
  const file = path.join(INBOX, path.basename(name))
  const { data } = await axios.get(url, { responseType: "stream" })
  await pipeline(data, fs.createWriteStream(file))
  return file
}

const readers = {
  pdf: parsePdf,

  async word(file) {
    if (path.extname(file) === ".doc") return (await new WordExtractor().extract(file)).getBody()
    return getTextExtractor().extractText({ input: file, type: "file" })
  },

  excel(file) {
    const book = xlsx.readFile(file)
    return JSON.stringify(xlsx.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]))
  },

  text(file) {
    return fs.readFileSync(file, "utf-8") || "File teks kosong."
  },

  async slides(file) {
    const converted = path.join(ROOT, `temp_${Date.now()}.pdf`)
    try {
      await msoffice2pdf(file, converted)
      return await parsePdf(converted)
    } finally {
      fs.rmSync(converted, { force: true })
    }
  },
}

const OOXML = "application/vnd.openxmlformats-officedocument"

const KINDS = [
  { key: "pdf", title: "PDF", mimes: ["application/pdf"], exts: [".pdf"] },
  {
    key: "word",
    title: "dokumen Word",
    mimes: [`${OOXML}.wordprocessingml.document`],
    exts: [".docx", ".doc"],
  },
  {
    key: "excel",
    title: "file Excel",
    mimes: [`${OOXML}.spreadsheetml.sheet`, "application/vnd.ms-excel"],
    exts: [".xlsx", ".xls"],
  },
  { key: "text", title: "file teks", mimes: ["text/plain"], exts: [] },
  {
    key: "slides",
    title: "file PowerPoint",
    mimes: [`${OOXML}.presentationml.presentation`, "application/vnd.ms-powerpoint"],
    exts: [".pptx", ".ppt"],
  },
]

/** Teks dari lampiran dokumen atau kode; null kalau jenisnya tidak dikenali. */
export const extractAttachment = async (attachment) => {
  const mime = attachment.contentType ?? ""
  const ext = path.extname(attachment.name)
  const kind = KINDS.find((item) => item.mimes.includes(mime) || item.exts.includes(ext))

  if (kind) {
    const file = await saveToInbox(attachment)
    try {
      return `Berikut isi ${kind.title} yang dikirim:\n${await readers[kind.key](file)}`
    } finally {
      fs.rmSync(file, { force: true })
    }
  }

  if (!PLAIN_EXTENSIONS.has(ext)) return null

  const { data } = await axios.get(attachment.url, { responseType: "text" })
  return `Berikut isi file ${ext}:\n${data}`
}
