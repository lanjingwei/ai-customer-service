<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useChatStore } from '../stores/chatStore'
import { usePetStore } from '../stores/petStore'
import SkuModal from '../components/SkuModal.vue'
import { marked } from 'marked'
import hljs from 'highlight.js'
import 'highlight.js/styles/github.css'

const router = useRouter()
const route = useRoute()
const chatStore = useChatStore()
const petStore = usePetStore()

const inputText = ref('')
const messageListRef = ref(null)

// Configure marked with highlight.js
marked.setOptions({
  breaks: true,
  highlight: function(code, lang) {
    const language = hljs.getLanguage(lang) ? lang : 'plaintext'
    return hljs.highlight(code, { language }).value
  }
})

const formatMessage = (content) => {
  if (!content) return ''
  try {
    return marked.parse(content)
  } catch (e) {
    return content.replace(/\n/g, '<br>')
  }
}

// Chat role context (determined by entry point)
const chatRole = ref('default') // 'default' | 'pet' | 'health'
const roleConfig = {
  default: { title: 'AI智能客服', welcome: '您好，我是AI智能客服小美，很高兴为您服务！', name: '小美' },
  pet: { title: '🐾 AI宠物医生', welcome: '', name: '小美·宠物医生' },
  health: { title: '💊 AI健康顾问', welcome: '', name: '小美·健康顾问' }
}

// UI States
const showSkuModal = ref(false)
const currentGoods = ref(null)
const showEmoji = ref(false)
const emojiSearch = ref('')
const replyTo = ref(null)
const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐', '😕', '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖']

// SKU logic
const openSkuModal = (goods) => {
  currentGoods.value = goods
  showSkuModal.value = true
}

const handleSkuConfirm = (data) => {
  // Use timeout or store notification
  alert('已加入购物车')
  sendQuickReply(`我已经将 ${data.goods.name} 加入购物车了`)
}

const openOrder = (orderId) => {
  alert('跳转到订单详情页: ' + orderId)
}

const openGoods = (goodsId) => {
  alert('跳转到商品详情页: ' + goodsId)
}

// Emoji logic
const toggleEmoji = () => { showEmoji.value = !showEmoji.value }
const addEmoji = (e) => { inputText.value += e; showEmoji.value = false }
const filteredEmojis = () => {
  if (!emojiSearch.value) return emojis
  return emojis.filter(e => e.includes(emojiSearch.value)) // emojis are just symbols here, search isn't perfect
}

// Message Actions
const copyMessage = (text) => {
  navigator.clipboard.writeText(text).then(() => {
    alert('复制成功')
  })
}

const quoteMessage = (msg) => {
  replyTo.value = {
    id: msg.id,
    sender: msg.type === 'ai' ? (msg.contentType === 'agent' ? msg.agentName : '小美') : '我',
    content: msg.content.substring(0, 50) + (msg.content.length > 50 ? '...' : '')
  }
}

const clearReply = () => { replyTo.value = null }
const submitFeedback = (msg, type) => {
  msg.feedback = type
  alert(type === 'up' ? '感谢您的反馈' : '我们会继续改进')
}
const canRecallMsg = (msg) => msg.type === 'user' && msg.canRecall && !msg.recalled
const recallMessage = (msg) => {
  if (confirm('确定撤回这条消息吗？')) {
    msg.recalled = true
    msg.content = '您撤回了一条消息'
  }
}

const sendImage = () => {
  chatStore.messages.push({
    id: 'user_' + Date.now(),
    type: 'user',
    contentType: 'image',
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?ixlib=rb-4.0.3&w=300&q=80',
    createdAt: new Date().toISOString(),
    canRecall: true,
    recalled: false
  })
  scrollToBottom()
}

const goBack = () => {
  router.push('/')
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messageListRef.value) {
      messageListRef.value.scrollTop = messageListRef.value.scrollHeight
    }
  })
}

const sendMessage = () => {
  if (!inputText.value.trim() || chatStore.isThinking) return
  let text = inputText.value
  if (replyTo.value) {
    text = `> 引用 ${replyTo.value.sender}: ${replyTo.value.content}\n\n` + text
  }
  chatStore.sendMessage(text)
  inputText.value = ''
  clearReply()
  scrollToBottom()
  
  // Reset textarea height
  nextTick(() => {
    const ta = document.querySelector('.chat-input-textarea')
    if (ta) ta.style.height = 'auto'
  })
}

const sendQuickReply = (text) => {
  if (chatStore.isThinking) return
  chatStore.sendMessage(text)
  scrollToBottom()
}

const autoResize = (e) => {
  const target = e.target;
  target.style.height = 'auto';
  target.style.height = target.scrollHeight + 'px';
}

watch(() => chatStore.messages.length, () => {
  scrollToBottom()
})

// Deep watch on messages to scroll to bottom when typewriter types
watch(() => chatStore.messages, () => {
  scrollToBottom()
}, { deep: true })

onMounted(() => {
  if (!chatStore.wsConnected) {
    chatStore.connectWebSocket()
  }
  
  // Handle pre-filled question from query parameters
  const preQuestion = route.query.q
  if (preQuestion) {
    let text = ''
    if (preQuestion === 'health') {
      chatRole.value = 'health'
      text = '你好，我想咨询健康相关问题'
    } else if (preQuestion === 'pet') {
      chatRole.value = 'pet'
      const ctx = petStore.getPetContext()
      text = ctx ? ctx + '，请帮我解答宠物问题' : '你好，我想咨询宠物相关问题'
    } else if (preQuestion.includes('宠物') || preQuestion.includes('猫') || preQuestion.includes('狗')) {
      chatRole.value = 'pet'
      const ctx = petStore.getPetContext()
      text = ctx ? ctx + '。' + preQuestion : preQuestion
    } else {
      text = preQuestion
    }
    
    setTimeout(() => {
      chatStore.sendMessage(text)
    }, 500)
  }
})

onUnmounted(() => {
  // Option: disconnect WebSocket or keep alive globally? 
  // Let's keep it alive in the store
})
</script>

<template>
  <div class="page chat-page h-full flex flex-col relative bg-slate-50 overflow-hidden">
    <!-- 极简高奢顶部导航栏 -->
    <header class="chat-header-luxury">
        <div class="header-left">
            <button class="icon-btn-luxury" @click="goBack">
                <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
            </button>
        </div>
        <div class="header-center">
            <div class="luxury-title">{{ roleConfig[chatRole]?.title || 'AI智能客服' }}</div>
            <div class="luxury-status">
                <span class="luxury-dot" :class="chatStore.humanConnecting ? 'connecting' : 'online'"></span>
                <span>{{ chatStore.mode === 'ai' ? '服务在线' : (chatStore.humanConnecting ? '连接中...' : '人工服务') }}</span>
            </div>
        </div>
        <div class="header-right">
            <button class="icon-btn-luxury" @click="router.push('/profile')">
                <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"></circle><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path></svg>
            </button>
        </div>
    </header>

    <!-- 模式切换标签 -->
    <div class="mode-tabs z-40 bg-white">
        <div class="mode-tab" :class="{ active: chatStore.mode === 'ai' }" @click="chatStore.mode === 'human' && chatStore.switchMode()">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z"/></svg>
            AI助手
        </div>
        <div class="mode-tab" :class="{ active: chatStore.mode === 'human' }" @click="chatStore.mode === 'ai' && chatStore.switchMode()">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
            人工客服
        </div>
    </div>

    <!-- 排队进度卡片 -->
    <div v-if="chatStore.humanConnecting && chatStore.queueTotal > 0" class="queue-progress-card z-30" style="margin: 12px 16px 0;">
        <div class="queue-progress-header">
            <span class="queue-progress-title">排队等待中</span>
            <span class="queue-progress-position">前面还有 {{ chatStore.queuePosition }} 位</span>
        </div>
        <div class="queue-progress-bar">
            <div class="queue-progress-fill" :style="{ width: chatStore.queueTotal > 0 ? ((chatStore.queueTotal - chatStore.queuePosition) / chatStore.queueTotal * 100) + '%' : '0%' }"></div>
        </div>
        <div class="queue-progress-hint">客服正在处理中，请稍候...</div>
    </div>

    <!-- 消息列表 -->
    <div class="message-list flex-1 overflow-y-auto" ref="messageListRef">
        <div v-if="chatStore.messages.length === 0" class="welcome-section">
            <div class="message-item ai" style="margin-top: 20px;">
                <div class="avatar ai">
                    <svg viewBox="0 0 24 24" fill="#fff"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z"/></svg>
                </div>
                <div class="bubble-wrapper">
                    <div class="bubble ai">
                        <span>您好，我是AI智能客服小美，很高兴为您服务！请问有什么可以帮您？您可以直接输入问题，或选择下方的猜你想问：</span>
                    </div>
                </div>
            </div>
            <div class="guide-grid">
                <div class="guide-item" @click="sendQuickReply('帮我查询最新订单的物流状态')">
                    <span class="guide-icon">📦</span> 查物流
                </div>
                <div class="guide-item" @click="sendQuickReply('我想了解商品售后及退换货政策')">
                    <span class="guide-icon">🔄</span> 售后政策
                </div>
                <div class="guide-item" @click="sendQuickReply('我家猫咪最近食欲不好怎么办？')">
                    <span class="guide-icon">🐱</span> 宠物健康
                </div>
                <div class="guide-item" @click="sendQuickReply('推荐几款适合中老年人的保健品')">
                    <span class="guide-icon">💊</span> 保健推荐
                </div>
                <div class="guide-item" @click="sendQuickReply('如何正确使用电子血压计？')">
                    <span class="guide-icon">🩺</span> 器械使用
                </div>
                <div class="guide-item" @click="chatStore.requestHumanService()">
                    <span class="guide-icon">👩‍💻</span> 转人工
                </div>
            </div>
        </div>

        <div v-for="msg in chatStore.messages" :key="msg.id" class="message-item" :class="msg.type">
            <!-- 系统消息 -->
            <div v-if="msg.type === 'system'" class="system-message" v-show="chatStore.mode === 'human' || (!msg.content.includes('连接') && !msg.content.includes('人工'))">
                <div class="system-message-content">
                    <span v-if="msg.content.includes('连接') || msg.content.includes('接通')" class="connecting-spinner"></span>
                    <span>{{ msg.content }}</span>
                </div>
            </div>

            <!-- 普通消息 -->
            <template v-else>
                <div class="avatar" :class="msg.type === 'ai' && msg.contentType === 'agent' ? 'agent' : msg.type">
                    <svg v-if="msg.type === 'ai'" viewBox="0 0 24 24" fill="#fff"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z"/></svg>
                    <svg v-else viewBox="0 0 24 24" fill="#1a3a6b"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                </div>
                <div class="bubble-wrapper">
                    <!-- 图片消息 -->
                    <div v-if="msg.contentType === 'image'" class="bubble" :class="msg.type">
                        <img :src="msg.imageUrl" style="max-width:200px;border-radius:8px;cursor:pointer">
                    </div>

                    <!-- 订单卡片 -->
                    <div v-else-if="msg.contentType === 'order'" class="bubble-content-wrapper">
                        <div class="bubble ai" v-if="msg.content" style="margin-bottom: 8px">
                            <span v-html="formatMessage(msg.content)"></span>
                        </div>
                        <div class="order-card">
                            <div class="order-header">
                                <span class="order-no">订单号: {{ msg.order.orderNo }}</span>
                                <span class="order-status" :class="msg.order.statusClass">{{ msg.order.statusText }}</span>
                            </div>
                            <div class="order-goods">
                                <img :src="msg.order.image" :alt="msg.order.name">
                                <div class="order-info">
                                    <div class="goods-name">{{ msg.order.name }}</div>
                                    <div class="goods-specs">{{ msg.order.specs }}</div>
                                    <div class="goods-price">¥{{ msg.order.price }} <span class="count">x{{ msg.order.count }}</span></div>
                                </div>
                            </div>
                            <div class="order-actions">
                                <button class="order-btn" @click="openOrder(msg.order.id)">查看详情</button>
                                <button v-if="msg.order.status === 'shipping'" class="order-btn primary" @click="sendQuickReply('我要催发货')">催发货</button>
                            </div>
                        </div>
                    </div>

                    <!-- 商品卡片 -->
                    <div v-else-if="msg.contentType === 'goods'" class="bubble-content-wrapper">
                        <div class="bubble ai" v-if="msg.content" style="margin-bottom: 8px">
                            <span v-html="formatMessage(msg.content)"></span>
                        </div>
                        <div class="goods-card enhanced">
                            <div class="goods-img">
                                <img :src="msg.goods.image" :alt="msg.goods.name">
                                <span v-if="msg.goods.tag" class="goods-tag">{{ msg.goods.tag }}</span>
                            </div>
                            <div class="goods-info">
                                <div class="goods-name">{{ msg.goods.name }}</div>
                                <div class="goods-desc" v-if="msg.goods.desc">{{ msg.goods.desc }}</div>
                                <div class="goods-price-row">
                                    <div class="price-box">
                                        <span class="price">¥{{ msg.goods.price }}</span>
                                    </div>
                                    <div v-if="msg.goods.skuOptions" class="goods-btn-buy" @click="openSkuModal(msg.goods)">加入购物车</div>
                                    <div v-else class="goods-btn-buy" @click="openGoods(msg.goods.id)">去购买</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 普通文本消息 -->
                    <div v-else class="bubble-content-wrapper">
                        <div v-if="msg.recalled" class="bubble recalled">
                            {{ msg.content }}
                        </div>
                        <div v-else class="bubble" :class="[msg.type, msg.contentType === 'agent' ? 'ai-agent' : '']">
                            <span v-html="formatMessage(msg.content)"></span>
                            <span v-if="msg.type === 'user' || msg.contentType === 'agent'" class="bubble-copy" @click="copyMessage(msg.content)" title="复制">复制</span>
                        </div>
                        <!-- 操作栏 -->
                        <div v-if="msg.type === 'ai' && !msg.recalled" class="message-actions">
                            <span class="action-btn" @click="copyMessage(msg.content)" title="复制"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg></span>
                            <span class="action-btn" @click="quoteMessage(msg)" title="引用"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/></svg></span>
                            <span class="action-btn" :class="{active: msg.feedback === 'up'}" @click="submitFeedback(msg, 'up')" title="有用"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1.91l-.01-.01L23 10z"/></svg></span>
                        </div>
                        <!-- 用户撤回按钮 -->
                        <div v-if="canRecallMsg(msg)" class="message-actions">
                            <span class="action-btn recall-btn" @click="recallMessage(msg)" title="撤回"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"/></svg></span>
                        </div>
                    </div>

                    <!-- 快捷回复 -->
                    <div v-if="msg.quickReplies && msg.quickReplies.length" class="quick-replies">
                        <span v-for="(reply, i) in msg.quickReplies" :key="i" class="quick-reply-item" @click="sendQuickReply(reply)">
                            {{ reply }}
                        </span>
                    </div>
                </div>
            </template>
        </div>

        <!-- 思考中动画 -->
        <div v-if="chatStore.isThinking" class="message-item ai">
            <div class="avatar ai">
                <svg viewBox="0 0 24 24" fill="#fff"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z"/></svg>
            </div>
            <div class="bubble-wrapper">
                <div class="thinking-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        </div>
    </div>

    <!-- 输入区域 -->
    <div class="gpt-input-area">
        <!-- 引用回复指示器 -->
        <div v-if="replyTo" class="gpt-reply-indicator">
            <span class="reply-sender">{{ replyTo.sender }} 引用:</span>
            <span class="reply-text">{{ replyTo.content }}</span>
            <span class="reply-close" @click="clearReply">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </span>
        </div>
        
        <!-- 表情选择器 -->
        <div v-if="showEmoji" class="gpt-emoji-picker">
            <div class="emoji-grid">
                <span v-for="(emoji, i) in emojis" :key="i" class="emoji-item" @click="addEmoji(emoji)">{{ emoji }}</span>
            </div>
        </div>

        <div class="gpt-input-container">
            <button class="gpt-icon-btn" @click="chatStore.clearMessages()" title="新建会话">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
            <button class="gpt-icon-btn" @click="sendImage" title="发送图片">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </button>
            <textarea
                v-model="inputText"
                rows="1"
                class="gpt-textarea chat-input-textarea"
                :disabled="chatStore.mode === 'human' && chatStore.humanConnecting"
                :placeholder="chatStore.mode === 'ai' ? '发消息...' : (chatStore.humanConnecting ? '连接客服中...' : '发消息给客服...')"
                @input="autoResize"
                @keydown.enter.prevent="sendMessage"
            ></textarea>
            <div class="gpt-input-actions">
                <button class="gpt-icon-btn" @click="toggleEmoji" title="表情">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
                </button>
                <button 
                    class="gpt-send-btn"
                    :class="{ 'active': inputText.trim().length > 0 }"
                    @click="sendMessage"
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
                </button>
            </div>
        </div>
    </div>
    
    <SkuModal v-model:visible="showSkuModal" :goods="currentGoods" @confirm="handleSkuConfirm" />
  </div>
</template>

<style scoped>
/* Scoped styles can handle component-specific layout adjustments not covered by legacy.css or tailwind */

/* 极简高奢头部样式 */
.chat-header-luxury {
    position: relative;
    z-index: 50;
    background-color: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    height: 60px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.04);
}

.header-left, .header-right {
    width: 40px;
    display: flex;
    align-items: center;
}

.header-right {
    justify-content: flex-end;
}

.icon-btn-luxury {
    width: 36px;
    height: 36px;
    background: transparent;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 50%;
    transition: background-color 0.3s ease;
    padding: 0;
}
.icon-btn-luxury:active {
    background-color: rgba(0, 0, 0, 0.04);
}
.icon-btn-luxury svg {
    width: 22px;
    height: 22px;
}

.header-center {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}

.luxury-title {
    font-size: 15px;
    font-weight: 600;
    color: #000;
    letter-spacing: 0.5px;
    margin-bottom: 2px;
}

.luxury-status {
    display: flex;
    align-items: center;
    font-size: 10px;
    color: #8e8e93;
    font-weight: 500;
    letter-spacing: 0.5px;
}

.luxury-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    margin-right: 6px;
}
.luxury-dot.online {
    background-color: #34c759;
    box-shadow: 0 0 4px rgba(52, 199, 89, 0.4);
}
.luxury-dot.connecting {
    background-color: #ff9500;
    animation: luxury-pulse 2s infinite ease-in-out;
}
@keyframes luxury-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
}

/* 覆盖模式切换的样式使其更奢华 */
.mode-tabs {
    padding: 8px 16px;
    background: rgba(255, 255, 255, 0.98);
    border-bottom: 1px solid rgba(0, 0, 0, 0.04);
    backdrop-filter: blur(20px);
}
.mode-tab {
    border-radius: 8px !important;
    font-weight: 500 !important;
    font-size: 13px !important;
    padding: 6px 0 !important;
    transition: all 0.3s ease !important;
}
.mode-tab.active {
    background-color: #000 !important;
    color: #fff !important;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
}

/* 输入区样式 */
.gpt-input-area {
    padding: 12px 16px;
    background-color: #f8fafc;
    position: relative;
    z-index: 40;
    padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
}

.gpt-reply-indicator {
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    padding: 8px 12px;
    border-radius: 12px;
    font-size: 13px;
    color: #475569;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}
.reply-sender { font-weight: 700; margin-right: 8px; color: #334155; white-space: nowrap; }
.reply-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reply-close {
    cursor: pointer;
    padding: 4px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #94a3b8;
    margin-left: 8px;
}
.reply-close:hover { background-color: #f1f5f9; color: #475569; }
.reply-close svg { width: 14px; height: 14px; }

.gpt-emoji-picker {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 16px;
    right: 16px;
    background-color: #ffffff;
    box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1);
    border: 1px solid #f1f5f9;
    border-radius: 16px;
    padding: 12px;
    z-index: 50;
    max-height: 240px;
    overflow-y: auto;
}
.emoji-grid {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 8px;
}
.emoji-item {
    font-size: 24px;
    cursor: pointer;
    text-align: center;
    padding: 4px;
    border-radius: 8px;
}
.emoji-item:hover { background-color: #f1f5f9; }

.gpt-input-container {
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 24px;
    display: flex;
    align-items: flex-end;
    padding: 4px;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
    transition: all 0.2s;
}
.gpt-input-container:focus-within {
    border-color: #cbd5e1;
    box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.05);
}

.gpt-icon-btn {
    padding: 8px;
    color: #94a3b8;
    border-radius: 50%;
    background: transparent;
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.2s;
    margin: 0 2px;
    flex-shrink: 0;
}
.gpt-icon-btn:hover { color: #475569; }
.gpt-icon-btn svg { width: 22px; height: 22px; }

.gpt-textarea {
    flex: 1;
    background: transparent;
    border: none;
    resize: none;
    padding: 10px 4px;
    font-size: 15px;
    color: #1e293b;
    max-height: 120px;
    outline: none;
    line-height: 1.4;
    min-height: 42px;
}
.gpt-textarea::placeholder { color: #94a3b8; }

.gpt-input-actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
}

.gpt-send-btn {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    margin: 4px;
    transition: all 0.2s;
    background-color: #f1f5f9;
    color: #cbd5e1;
    pointer-events: none;
}
.gpt-send-btn svg { width: 16px; height: 16px; }

.gpt-send-btn.active {
    background-color: #0f172a;
    color: #ffffff;
    pointer-events: auto;
    cursor: pointer;
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
}
.gpt-send-btn.active:hover { background-color: #1e293b; }

/* 引导问题样式 */
.welcome-section {
    padding: 0 16px;
}
.guide-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    margin-top: 16px;
    padding-left: 44px; /* Align with chat bubble */
}
.guide-item {
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 10px 12px;
    font-size: 13px;
    color: #334155;
    cursor: pointer;
    display: flex;
    align-items: center;
    transition: all 0.2s;
    box-shadow: 0 1px 2px rgba(0,0,0,0.02);
}
.guide-item:hover {
    border-color: #94a3b8;
    background-color: #f8fafc;
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}
.guide-icon {
    font-size: 16px;
    margin-right: 6px;
}

</style>
