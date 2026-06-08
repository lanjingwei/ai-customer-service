import { defineStore } from 'pinia'

export const useHistoryStore = defineStore('history', {
  state: () => ({
    sessions: []
  }),
  actions: {
    loadSessions() {
      const data = localStorage.getItem('ai_chat_history')
      if (data) {
        try {
          this.sessions = JSON.parse(data)
        } catch (e) {
          this.sessions = []
        }
      }
    },
    saveSession(sessionId, title, messages) {
      this.loadSessions()
      const existingIdx = this.sessions.findIndex(s => s.id === sessionId)
      
      const sessionData = {
        id: sessionId,
        title: title || '日常对话',
        timestamp: Date.now(),
        messageCount: messages.length,
        preview: messages[messages.length - 1]?.content || ''
      }
      
      if (existingIdx >= 0) {
        this.sessions[existingIdx] = sessionData
      } else {
        this.sessions.unshift(sessionData)
      }
      
      // Keep only last 50 sessions
      if (this.sessions.length > 50) {
        this.sessions = this.sessions.slice(0, 50)
      }
      
      localStorage.setItem('ai_chat_history', JSON.stringify(this.sessions))
    },
    clearHistory() {
      this.sessions = []
      localStorage.removeItem('ai_chat_history')
    }
  }
})
