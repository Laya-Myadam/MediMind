import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, Loader, Bot, User, Trash2, Lightbulb } from 'lucide-react'
import api from '../../utils/api'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'What are the common signs of sepsis?',
  'Explain the ESI triage levels',
  'What drugs interact with Warfarin?',
  'How do I interpret an elevated troponin?',
  'What is the NEWS2 scoring system?',
  'Summarize treatment for community-acquired pneumonia',
]

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello! I'm MediMind AI, your clinical assistant. Ask me anything about diagnoses, medications, lab results, treatments, or hospital operations. How can I help you today?",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send(text?: string) {
    const content = text ?? input.trim()
    if (!content || loading) return
    setInput('')

    const updated: Message[] = [...messages, { role: 'user', content }]
    setMessages(updated)
    setLoading(true)

    try {
      const res = await api.post('/api/chatbot/chat', {
        messages: updated.map((m) => ({ role: m.role, content: m.content })),
      })
      setMessages([...updated, { role: 'assistant', content: res.data.reply }])
    } catch (e: any) {
      setMessages([...updated, { role: 'assistant', content: `Error: ${e.message}` }])
    }
    setLoading(false)
  }

  function clear() {
    setMessages([{
      role: 'assistant',
      content: "Hello! I'm MediMind AI, your clinical assistant. Ask me anything about diagnoses, medications, lab results, treatments, or hospital operations. How can I help you today?",
    }])
  }

  return (
    <div className="flex flex-col h-[calc(100vh-0px)] p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-cyan-400" />
            MediMind AI Chatbot
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Groq-powered clinical assistant — ask anything about medicine, patients, or protocols</p>
        </div>
        <button onClick={clear} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors">
          <Trash2 className="h-4 w-4" />
          Clear chat
        </button>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Chat area */}
        <div className="flex-1 flex flex-col card min-h-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${m.role === 'assistant' ? 'bg-cyan-500/20' : 'bg-slate-700'}`}>
                  {m.role === 'assistant'
                    ? <Bot className="h-4 w-4 text-cyan-400" />
                    : <User className="h-4 w-4 text-slate-300" />}
                </div>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'assistant'
                    ? 'bg-slate-800 text-slate-200 rounded-tl-sm'
                    : 'bg-cyan-500/20 text-slate-100 rounded-tr-sm border border-cyan-500/20'
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-cyan-400" />
                </div>
                <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                  <Loader className="h-4 w-4 animate-spin text-cyan-400" />
                  <span className="text-sm text-slate-400">MediMind is thinking…</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-slate-700 p-4 flex-shrink-0">
            <div className="flex gap-2">
              <input
                className="input flex-1"
                placeholder="Ask a clinical question…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
                disabled={loading}
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading}
                className="btn-primary px-4 disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Suggestions panel */}
        <div className="w-64 flex-shrink-0 space-y-3">
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="h-4 w-4 text-amber-400" />
              <h4 className="text-sm font-semibold text-slate-200">Suggested Questions</h4>
            </div>
            <div className="space-y-2">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  disabled={loading}
                  className="w-full text-left text-xs text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50 px-3 py-2 rounded-lg transition-colors border border-slate-700/50 hover:border-cyan-500/20 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Capabilities</h4>
            <ul className="space-y-1.5 text-xs text-slate-500">
              <li className="flex items-start gap-1.5"><span className="text-cyan-400 mt-0.5">•</span>Differential diagnosis</li>
              <li className="flex items-start gap-1.5"><span className="text-cyan-400 mt-0.5">•</span>Drug interactions & dosing</li>
              <li className="flex items-start gap-1.5"><span className="text-cyan-400 mt-0.5">•</span>Lab result interpretation</li>
              <li className="flex items-start gap-1.5"><span className="text-cyan-400 mt-0.5">•</span>Clinical guidelines</li>
              <li className="flex items-start gap-1.5"><span className="text-cyan-400 mt-0.5">•</span>ICD-10 coding help</li>
              <li className="flex items-start gap-1.5"><span className="text-cyan-400 mt-0.5">•</span>Treatment protocols</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
