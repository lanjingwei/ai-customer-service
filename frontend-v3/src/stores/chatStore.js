import { defineStore } from 'pinia'

export const useChatStore = defineStore('chat', {
  state: () => ({
    messages: [],
    ws: null,
    wsConnected: false,
    sessionId: null,
    isThinking: false,
    mode: 'ai', // 'ai' or 'human'
    humanConnecting: false,
    humanConnected: false,
    queuePosition: 0,
    queueTotal: 0,
    queueInterval: null,
    userInfo: {
      userId: 'user_' + Math.floor(Math.random() * 10000),
      mallId: '',
      source: '',
      returnUrl: ''
    },
    wsReconnectAttempts: 0,
    wsMaxReconnectDelay: 30000,
  }),

  actions: {
    connectWebSocket() {
      const backendUrl = import.meta.env.VITE_BACKEND_URL;
      let host;
      let wsProtocol;
      if (backendUrl) {
        try {
          const url = new URL(backendUrl);
          host = url.host;
          wsProtocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
        } catch (e) {
          console.error('Invalid VITE_BACKEND_URL:', e);
          wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
          host = location.host;
        }
      } else {
        wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
        host = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') && location.port === '5173'
          ? location.hostname + ':3001'
          : location.host;
      }
      const wsUrl = `${wsProtocol}//${host}/ws`

      try {
        this.ws = new WebSocket(wsUrl)

        this.ws.onopen = () => {
          console.log('WebSocket connected')
          this.wsConnected = true
          this.wsReconnectAttempts = 0
          if (!this.sessionId) {
            this.sessionId = 'session_' + Date.now()
          }
          this.ws.send(JSON.stringify({
            type: 'user_connect',
            sessionId: this.sessionId,
            userId: this.userInfo.userId
          }))
        }

        this.ws.onmessage = (event) => {
          const msg = JSON.parse(event.data)
          this.handleWSMessage(msg)
        }

        this.ws.onclose = () => {
          console.log('WebSocket disconnected')
          this.wsConnected = false
          const delay = Math.min(3000 * Math.pow(2, this.wsReconnectAttempts), this.wsMaxReconnectDelay)
          this.wsReconnectAttempts++
          setTimeout(() => this.connectWebSocket(), delay)
        }

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error)
        }
      } catch (e) {
        console.error('WebSocket connection failed:', e)
      }
    },

    handleWSMessage(msg) {
      switch (msg.type) {
        case 'ai_response':
          if (this.humanConnecting) {
            this.isThinking = false
            return
          }
          this.isThinking = false

          let aiPayload = { contentType: 'text', content: msg.message || '' }
          try {
            const parsed = JSON.parse(msg.message)
            if (parsed.contentType || parsed.content) {
              aiPayload = parsed
            }
          } catch (e) {
            // Handle markdown JSON block fallback
            if (msg.message.startsWith('```json') && msg.message.endsWith('```')) {
              try {
                const cleanJson = msg.message.replace(/^```json\n?/, '').replace(/\n?```$/, '')
                const parsed = JSON.parse(cleanJson)
                if (parsed.contentType || parsed.content) aiPayload = parsed
              } catch (err) {}
            }
          }

          if (msg.queuePosition !== undefined) {
            this.queuePosition = msg.queuePosition
            this.queueTotal = msg.queueTotal || 0
          }

          const aiMsg = {
            id: 'ai_' + Date.now(),
            type: 'ai',
            contentType: aiPayload.contentType || 'text',
            content: '',
            fullContent: aiPayload.content || '',
            order: aiPayload.order,
            goods: aiPayload.goods,
            quickReplies: aiPayload.quickReplies,
            createdAt: new Date(msg.timestamp || Date.now()).toISOString(),
            canRecall: false,
            recalled: false
          }

          this.messages.push(aiMsg)
          this.typeWriterEffect(aiMsg.id, aiMsg.fullContent)
          break

        case 'agent_response':
          this.isThinking = false
          this.mode = 'human'
          this.humanConnecting = false
          this.humanConnected = true
          this.stopQueueAnimation()
          
          this.messages.push({
            id: 'agent_' + Date.now(),
            type: 'ai',
            contentType: 'agent',
            content: msg.message,
            fullContent: msg.message,
            agentName: msg.agentName,
            createdAt: new Date(msg.timestamp || Date.now()).toISOString(),
            canRecall: false,
            recalled: false
          })
          break

        case 'agent_connected':
          this.mode = 'human'
          this.humanConnecting = false
          this.humanConnected = true
          this.stopQueueAnimation()
          this.addSystemMessage('人工客服已接入，请开始对话')
          break

        case 'connected':
          this.sessionId = msg.sessionId
          if (msg.history && msg.history.length > 0) {
            // Need to implement history parsing if required
          }
          break

        case 'agent_disconnected':
          this.mode = 'ai'
          this.humanConnecting = false
          this.humanConnected = false
          this.addSystemMessage('人工客服已断开，已切换回AI助手')
          break

        case 'transfer_queued':
          if (msg.position !== undefined) {
            this.queuePosition = msg.position
            this.queueTotal = msg.total || msg.position + 5
            this.startQueueAnimation()
          }
          break
      }
    },

    typeWriterEffect(msgId, fullText) {
      if (!fullText) return
      let i = 0
      const speed = 20
      
      const interval = setInterval(() => {
        const msg = this.messages.find(m => m.id === msgId)
        if (!msg) {
          clearInterval(interval)
          return
        }
        
        msg.content += fullText.charAt(i)
        i++
        
        if (i >= fullText.length) {
          clearInterval(interval)
        }
      }, speed)
    },

    sendMessage(text) {
      if (!text.trim() || this.isThinking) return

      const userMsg = {
        id: 'user_' + Date.now(),
        type: 'user',
        contentType: 'text',
        content: text,
        fullContent: text,
        createdAt: new Date().toISOString(),
        canRecall: true,
        recalled: false
      }
      this.messages.push(userMsg)

      if (this.mode === 'ai') {
        this.isThinking = true
      }

      if (this.ws && this.wsConnected) {
        this.ws.send(JSON.stringify({
          type: 'user_message',
          sessionId: this.sessionId,
          userId: this.userInfo.userId,
          message: text,
          msgId: userMsg.id
        }))
      }

      // Auto disable recall after 2 mins
      setTimeout(() => {
        const msg = this.messages.find(m => m.id === userMsg.id)
        if (msg) msg.canRecall = false
      }, 120000)
    },

    addSystemMessage(text) {
      this.messages.push({
        id: 'sys_' + Date.now(),
        type: 'system',
        contentType: 'text',
        content: text,
        createdAt: new Date().toISOString()
      })
    },

    requestHumanService(reason = '用户主动请求人工服务') {
      if (this.mode !== 'human') {
        this.mode = 'human'
        this.humanConnecting = true

        this.addSystemMessage('正在连接人工客服，请稍候...')

        if (this.ws && this.wsConnected) {
          this.ws.send(JSON.stringify({
            type: 'transfer_request',
            sessionId: this.sessionId,
            userId: this.userInfo.userId,
            reason: reason
          }))
        }
      }
    },

    switchMode() {
      if (this.mode === 'ai') {
        this.requestHumanService()
      } else {
        this.mode = 'ai'
        this.humanConnecting = false
        this.humanConnected = false
        this.stopQueueAnimation()
        
        if (this.ws && this.wsConnected) {
          this.ws.send(JSON.stringify({
            type: 'end_session',
            sessionId: this.sessionId,
            userId: this.userInfo.userId
          }))
        }
      }
    },

    startQueueAnimation() {
      this.stopQueueAnimation()
      this.queueInterval = setInterval(() => {
        if (this.queueTotal > 0 && this.queuePosition > 0) {
          this.queuePosition = Math.max(0, this.queuePosition - 1)
          if (this.queuePosition === 0) {
            this.stopQueueAnimation()
          }
        }
      }, 3000)
    },

    stopQueueAnimation() {
      if (this.queueInterval) {
        clearInterval(this.queueInterval)
        this.queueInterval = null
      }
    },

    clearMessages() {
      this.messages = []
      this.sessionId = 'session_' + Date.now()
      this.isThinking = false
      if (this.ws && this.wsConnected) {
        this.ws.send(JSON.stringify({
          type: 'user_connect',
          sessionId: this.sessionId,
          userId: this.userInfo.userId
        }))
      }
    }
  }
})
