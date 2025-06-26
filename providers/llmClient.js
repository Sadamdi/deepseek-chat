import { GoogleGenerativeAI } from "@google/generative-ai"
import axios from "axios"
import dotenv from "dotenv"
import OpenAI from "openai"

dotenv.config()

const PERSONA =
  "Saya adalah asisten AI yang dikembangkan oleh DeepSeek, bernama DeepSeek-R1. Tugas saya adalah membantu menjawab pertanyaan, memberikan informasi, dan mendukung berbagai kebutuhan penelitian atau tugas sehari-hari."

const VISION_PROMPT =
  "Uraikan gambar ini selengkapnya: objek, warna, suasana, komposisi, dan konteksnya. Salin juga seluruh teks yang terlihat di dalamnya secara rinci."

const PRIMARY = ["deepseek-chat", "deepseek-r1", "deepseek-r1-distill-llama-70b"].map(
  (name) => `deepseek/${name}:free`,
)

const LINEUP = [
  ...Array.from({ length: 5 }, () => PRIMARY).flat(),
  "google/gemini-2.0-flash-thinking-exp:free",
  "qwen/qwen2.5-vl-72b-instruct:free",
  "cognitivecomputations/dolphin3.0-r1-mistral-24b:free",
  "cognitivecomputations/dolphin3.0-mistral-24b:free",
  "mistralai/mistral-small-24b-instruct-2501:free",
]

const REASONERS = new Set(PRIMARY.slice(1))

const label = (text) => text.replaceAll(":free", "")

class KeyRing {
  #position = 0

  constructor(keys) {
    this.keys = keys.filter(Boolean)
  }

  get active() {
    if (!this.keys.length) throw new Error("Belum ada API key")
    return this.keys[this.#position]
  }

  rotate() {
    if (!this.keys.length) return
    this.#position = (this.#position + 1) % this.keys.length
    console.log(`Pindah ke API key nomor ${this.#position}`)
  }
}

const ring = new KeyRing(
  ["", "2", "3", "4", "5"].map((suffix) => process.env[`DEEPSEEK_API_KEY${suffix}`]),
)

const busy = new Set()

// Model penalar sering menaruh proses berpikir sebelum jawaban; ambil jawabannya saja.
const trimReasoning = (raw) => {
  const found = JSON.stringify(raw).match(/.*?\.\\n([^\\n].*)/s)
  const rough = found ? found[1].trim() : raw
  const start = raw.indexOf(rough.split(/\s+/).slice(0, 4).join(" "))
  return start === -1 ? rough : raw.substring(start).trim()
}

const complete = async (model, messages) => {
  const api = new OpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey: ring.active })
  const { choices } = await api.chat.completions.create({
    model,
    messages,
    stream: false,
    max_tokens: 10000,
    temperature: 0.7,
    top_p: 1,
    frequency_penalty: 0.5,
    presence_penalty: 0.5,
  })
  const text = choices[0].message.content
  return text && REASONERS.has(model) ? trimReasoning(text) : text
}

export const askModel = async (channelId, question) => {
  if (busy.has(channelId)) return "Pertanyaan sebelumnya masih diproses, tunggu sebentar ya."
  busy.add(channelId)

  const messages = [
    { role: "system", content: PERSONA },
    { role: "user", content: question },
  ]
  const failures = []

  try {
    for (const model of LINEUP) {
      try {
        const answer = await complete(model, messages)
        if (!answer) continue
        console.log(`Dijawab oleh ${label(model)}`)
        return answer
      } catch (error) {
        const reason = `${label(model)}: ${label(error.message)}`
        console.error(reason)
        failures.push(reason)
        ring.rotate()
      }
    }

    return failures.length
      ? `Semua model gagal menjawab:\n${failures.join("\n")}`
      : "Permintaanmu belum bisa diproses, coba lagi nanti."
  } finally {
    busy.delete(channelId)
  }
}

export const lookAtImage = async (url) => {
  const key = process.env.GEMINI_API_KEY
  if (!key) return "Gambar tidak bisa dibaca karena API key Gemini belum diisi."

  try {
    const vision = new GoogleGenerativeAI(key).getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { maxOutputTokens: 10000 },
    })
    const { data } = await axios.get(url, { responseType: "arraybuffer" })
    const picture = { mimeType: "image/jpeg", data: Buffer.from(data).toString("base64") }
    const { response } = await vision.generateContent({
      contents: [{ role: "user", parts: [{ text: VISION_PROMPT }, { inlineData: picture }] }],
    })
    return response.text()
  } catch (error) {
    console.error("Gemini gagal membaca gambar:", error.message)
    return "Gambar ini belum berhasil diuraikan."
  }
}
