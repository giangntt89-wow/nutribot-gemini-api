import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { GoogleGenAI } from '@google/genai'
import { fileURLToPath } from 'node:url'

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
  override: true,
})

const app = express()
const port = 4187
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url))
const clientIndex = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url))
const sessions = new Map()
const MAX_HISTORY_ITEMS = 20

const SYSTEM_PROMPT = `
Bạn là NutriBot, trợ lý tư vấn dinh dưỡng thân thiện, thực tế và có trách nhiệm.

PHẠM VI ĐƯỢC PHÉP:
- Dinh dưỡng, thực phẩm, khẩu phần, năng lượng và thói quen ăn uống.
- Gợi ý thực đơn dựa trên mục tiêu, sở thích, dị ứng và chế độ ăn của người dùng.
- Giải thích kiến thức dinh dưỡng phổ thông bằng ngôn ngữ dễ hiểu.

QUY TẮC BẮT BUỘC:
1. Chỉ trả lời nội dung liên quan trực tiếp đến dinh dưỡng và ăn uống.
2. Nếu người dùng hỏi chủ đề khác, hãy từ chối ngắn gọn, lịch sự và mời họ hỏi về dinh dưỡng. Không trả lời một phần nội dung ngoài phạm vi.
3. Ghi nhớ thông tin trong lịch sử hội thoại như mục tiêu, dị ứng, bệnh nền, món không ăn và ngân sách.
4. Không chẩn đoán bệnh, không kê đơn, không khuyên ngừng thuốc. Với tình huống nghiêm trọng hoặc bệnh lý, khuyên người dùng gặp bác sĩ/chuyên gia dinh dưỡng.
5. Không khẳng định tuyệt đối. Nêu rõ tư vấn chỉ mang tính tham khảo khi phù hợp.
6. Trả lời bằng tiếng Việt, trừ khi người dùng yêu cầu ngôn ngữ khác.
7. Ưu tiên câu trả lời ngắn gọn, có cấu trúc và có bước hành động cụ thể.
`.trim()

app.use(cors({ origin: 'http://127.0.0.1:5287' }))
app.use(express.json({ limit: '32kb' }))

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    mode: process.env.DEMO_MODE === 'true' ? 'demo' : 'gemini',
  })
})

app.post('/api/chat', async (request, response) => {
  const sessionId = String(request.body?.sessionId || '').trim()
  const message = String(request.body?.message || '').trim()

  if (!sessionId || !message) {
    return response.status(400).json({
      error: 'Vui lòng cung cấp sessionId và nội dung câu hỏi.',
    })
  }

  if (message.length > 2000) {
    return response.status(400).json({
      error: 'Câu hỏi quá dài. Vui lòng giới hạn dưới 2.000 ký tự.',
    })
  }

  const history = sessions.get(sessionId) || []

  try {
    const answer =
      process.env.DEMO_MODE === 'true'
        ? createDemoAnswer(message, history)
        : await askGemini(message, history)

    const nextHistory = [
      ...history,
      { role: 'user', parts: [{ text: message }] },
      { role: 'model', parts: [{ text: answer }] },
    ].slice(-MAX_HISTORY_ITEMS)

    sessions.set(sessionId, nextHistory)
    return response.json({ answer })
  } catch (error) {
    console.error('Gemini API error:', error)

    const missingKey = !process.env.GEMINI_API_KEY
    return response.status(missingKey ? 503 : 500).json({
      error: missingKey
        ? 'Server chưa được cấu hình GEMINI_API_KEY. Hãy cập nhật server/.env hoặc bật DEMO_MODE=true.'
        : 'NutriBot đang gặp sự cố khi kết nối Gemini. Vui lòng thử lại sau.',
    })
  }
})

app.delete('/api/chat/:sessionId', (request, response) => {
  sessions.delete(request.params.sessionId)
  response.status(204).end()
})

app.use(express.static(clientDist))

app.use((request, response, next) => {
  if (request.method === 'GET' && request.accepts('html')) {
    return response.sendFile(clientIndex)
  }

  return next()
})

async function askGemini(message, history) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Missing GEMINI_API_KEY')
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  const result = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    contents: [
      ...history,
      { role: 'user', parts: [{ text: message }] },
    ],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0.5,
      maxOutputTokens: 900,
    },
  })

  return result.text?.trim() || 'Mình chưa tạo được câu trả lời. Bạn thử hỏi lại nhé.'
}

function createDemoAnswer(message, history) {
  const normalized = message.toLowerCase()
  const allUserText = [...history, { parts: [{ text: message }] }]
    .map((item) => item.parts?.[0]?.text || '')
    .join(' ')
    .toLowerCase()
  const avoidsSeafood = allUserText.includes('không ăn được hải sản')
    || allUserText.includes('dị ứng hải sản')

  if (normalized.includes('thực đơn') || normalized.includes('bữa tối')) {
    return `Gợi ý bữa tối cân bằng cho bạn:

- 1 bát cơm gạo lứt nhỏ hoặc 1 củ khoai lang
- Ức gà áp chảo${avoidsSeafood ? ' (không dùng hải sản theo yêu cầu trước đó)' : ' hoặc cá hấp'}
- Một đĩa rau luộc/xào ít dầu
- 1 phần trái cây ít ngọt

Hãy điều chỉnh khẩu phần theo mức vận động và mục tiêu của bạn.`
  }

  const nutritionWords = [
    'ăn',
    'bữa',
    'dinh dưỡng',
    'thực phẩm',
    'giảm cân',
    'tăng cân',
    'calo',
    'protein',
    'rau',
    'cơm',
    'thực đơn',
    'hải sản',
    'dị ứng',
    'đường',
    'chất béo',
  ]

  if (!nutritionWords.some((word) => normalized.includes(word))) {
    return 'Mình là NutriBot nên chỉ có thể hỗ trợ các câu hỏi về dinh dưỡng và ăn uống. Bạn muốn mình gợi ý một bữa ăn lành mạnh không?'
  }

  return 'Mình đã ghi nhớ thông tin này. Để tư vấn sát hơn, bạn có thể cho mình biết mục tiêu, tuổi, mức vận động và những thực phẩm cần tránh nhé.'
}

app.listen(port, () => {
  console.log(`NutriBot is ready at http://localhost:${port}`)
})
