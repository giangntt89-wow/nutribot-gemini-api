import { useEffect, useRef, useState } from 'react'
import './App.css'
import mascotImage from './assets/nutribot-mascot.png'

const welcomeMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Xin chào! Mình là NutriBot — chuyên gia tư vấn dinh dưỡng AI của bạn. 🌿\n\nBạn có thể hỏi mình về chế độ ăn, calo, vitamin, thực đơn lành mạnh hoặc mục tiêu cân nặng.',
}

const suggestions = [
  'Gợi ý bữa sáng giàu protein',
  'Tôi muốn giảm cân lành mạnh',
  'Lập thực đơn không có hải sản',
]

function createSessionId() {
  return crypto.randomUUID()
}

function App() {
  const [messages, setMessages] = useState([welcomeMessage])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionId, setSessionId] = useState(createSessionId)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  async function sendMessage(text = input) {
    const cleanMessage = text.trim()
    if (!cleanMessage || isLoading) return

    const userMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: cleanMessage,
    }

    setMessages((current) => [...current, userMessage])
    setInput('')
    setError('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, message: cleanMessage }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Không thể nhận phản hồi từ NutriBot.')
      }

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: data.answer,
        },
      ])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function resetConversation() {
    try {
      await fetch(`/api/chat/${sessionId}`, { method: 'DELETE' })
    } catch {
      // A new local session still resets the conversation for the user.
    }

    setSessionId(createSessionId())
    setMessages([welcomeMessage])
    setInput('')
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage()
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  return (
    <main className="app-shell">
      <section className="chat-panel">
        <header className="chat-header">
          <div className="brand">
            <div className="brand-mark">
              <img src={mascotImage} alt="" />
            </div>
            <div>
              <strong>NutriBot</strong>
              <span>Chuyên gia dinh dưỡng AI</span>
            </div>
          </div>
          <div className="header-actions">
            <div className="status">
              <span className="status-dot" />
              Đang trực tuyến
            </div>
            <button
              className="new-chat-button"
              type="button"
              onClick={resetConversation}
            >
              <PlusIcon />
              <span>Cuộc trò chuyện mới</span>
            </button>
          </div>
        </header>

        <div className="messages" aria-live="polite">
          <div className="day-label"><span>Hôm nay</span></div>

          {messages.map((message, index) => (
            <Message key={message.id} message={message} showSuggestions={index === 0} />
          ))}

          {messages.length === 1 && (
            <div className="suggestions" aria-label="Câu hỏi gợi ý">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                >
                  {suggestion}
                  <ArrowIcon />
                </button>
              ))}
            </div>
          )}

          {isLoading && (
            <div className="message-row assistant-row">
              <Avatar />
              <div className="typing-bubble" aria-label="NutriBot đang trả lời">
                <i />
                <i />
                <i />
              </div>
            </div>
          )}

          {error && (
            <div className="error-message" role="alert">
              <strong>Chưa gửi được tin nhắn.</strong>
              <span>{error}</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={handleSubmit}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={2000}
              rows={1}
              aria-label="Câu hỏi dành cho NutriBot"
              placeholder="Hỏi NutriBot về dinh dưỡng..."
              disabled={isLoading}
            />
            <button
              className="send-button"
              type="submit"
              aria-label="Gửi tin nhắn"
              disabled={!input.trim() || isLoading}
            >
              <SendIcon />
            </button>
          </form>
          <p className="composer-note">
            <ShieldIcon />
            Thông tin chỉ mang tính tham khảo, không thay thế tư vấn y khoa.
          </p>
        </div>
      </section>
    </main>
  )
}

function Message({ message }) {
  const isAssistant = message.role === 'assistant'
  return (
    <div className={`message-row ${isAssistant ? 'assistant-row' : 'user-row'}`}>
      {isAssistant && <Avatar />}
      <div className={`message-bubble ${isAssistant ? 'assistant-bubble' : 'user-bubble'}`}>
        {message.content.split('\n').map((line, index) => (
          line ? <p key={`${line}-${index}`}>{line}</p> : <br key={index} />
        ))}
      </div>
    </div>
  )
}

function Avatar() {
  return (
    <div className="avatar" aria-label="NutriBot">
      <img src={mascotImage} alt="" />
    </div>
  )
}

function PlusIcon() {
  return <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
}

function ShieldIcon() {
  return <svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.8 3 8.3 7 10 4-1.7 7-5.2 7-10V6l-7-3Z" /><path d="m9.2 12 1.8 1.8 3.8-4" /></svg>
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg>
}

function SendIcon() {
  return <svg viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4 20-7Z" /><path d="M22 2 11 13" /></svg>
}

export default App
