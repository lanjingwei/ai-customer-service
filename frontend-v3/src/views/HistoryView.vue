<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useHistoryStore } from '../stores/historyStore'
import { useChatStore } from '../stores/chatStore'

const router = useRouter()
const historyStore = useHistoryStore()
const chatStore = useChatStore()

const searchQuery = ref('')
const dateFilter = ref('')

onMounted(() => {
  historyStore.loadSessions()
})

const filteredHistory = computed(() => {
  let result = historyStore.sessions
  if (searchQuery.value) {
    result = result.filter(s => s.title.includes(searchQuery.value) || s.preview.includes(searchQuery.value))
  }
  if (dateFilter.value) {
    // Basic date filtering
    const filterDate = new Date(dateFilter.value).toDateString()
    result = result.filter(s => new Date(s.timestamp).toDateString() === filterDate)
  }
  
  // Group by date
  const groups = {}
  result.forEach(session => {
    const dateStr = new Date(session.timestamp).toLocaleDateString()
    if (!groups[dateStr]) groups[dateStr] = { date: dateStr, sessions: [] }
    groups[dateStr].sessions.push(session)
  })
  
  return Object.values(groups)
})

const goBack = () => {
  router.push('/profile')
}

const openSession = (session) => {
  chatStore.sessionId = session.id
  router.push('/chat')
}

const formatDate = (timestamp) => {
  const d = new Date(timestamp)
  return `${d.getMonth()+1}-${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}
</script>

<template>
  <div class="hv-container">
    <!-- 顶部导航栏 -->
    <header class="hv-header">
        <div class="hv-header-back" @click="goBack">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </div>
        <div class="hv-header-title">历史记录</div>
        <div class="hv-header-right"></div>
    </header>

    <!-- 控制栏 -->
    <div class="hv-controls">
        <div class="hv-search-box">
            <svg class="hv-search-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <input type="text" v-model="searchQuery" placeholder="搜索历史记录..." class="hv-search-input">
            <div v-if="searchQuery" class="hv-clear-btn" @click="searchQuery = ''">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </div>
        </div>
        <div class="hv-date-picker-wrap">
            <input type="date" v-model="dateFilter" class="hv-date-picker">
        </div>
    </div>
    
    <!-- 列表区 -->
    <div class="hv-list">
        <!-- 空状态 -->
        <div v-if="filteredHistory.length === 0" class="hv-empty-state">
            <div class="hv-empty-icon">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
            </div>
            <p class="hv-empty-title">暂无聊天记录</p>
            <p class="hv-empty-desc">您的历史咨询记录将显示在这里</p>
        </div>
        
        <!-- 记录列表 -->
        <div v-for="group in filteredHistory" :key="group.date" class="hv-group">
            <div class="hv-group-date">{{ group.date }}</div>
            <div class="hv-card" v-for="session in group.sessions" :key="session.id" @click="openSession(session)">
                <div class="hv-card-header">
                    <div class="hv-card-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zM11 7h2v6l5.25 3.15-.75 1.23-6-3.75z"/></svg>
                    </div>
                    <span class="hv-card-title">{{ session.title }}</span>
                    <span class="hv-card-time">{{ formatDate(session.timestamp) }}</span>
                </div>
                <div class="hv-card-body">
                    {{ session.preview }}
                </div>
                <div class="hv-card-footer">
                    <span class="hv-card-count">共 {{ session.messageCount }} 条对话</span>
                    <span class="hv-card-action">查看详情 <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg></span>
                </div>
            </div>
        </div>
    </div>
  </div>
</template>

<style scoped>
.hv-container {
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    overflow: hidden;
}

.hv-header {
    background-color: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid #f1f5f9;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    z-index: 50;
    flex-shrink: 0;
}

.hv-header-back {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #334155;
    border-radius: 50%;
    margin-left: -8px;
    transition: background-color 0.2s;
}

.hv-header-back:hover {
    background-color: #f1f5f9;
}

.hv-header-back svg {
    width: 24px;
    height: 24px;
}

.hv-header-title {
    font-weight: 700;
    color: #1e293b;
    font-size: 17px;
}

.hv-header-right {
    width: 36px;
}

.hv-controls {
    padding: 12px 16px;
    background-color: #ffffff;
    display: flex;
    gap: 12px;
    border-bottom: 1px solid #f1f5f9;
    flex-shrink: 0;
}

.hv-search-box {
    flex: 1;
    display: flex;
    align-items: center;
    background-color: #f1f5f9;
    border-radius: 9999px;
    padding: 0 16px;
    height: 40px;
    border: 1px solid transparent;
    transition: all 0.2s;
}

.hv-search-box:focus-within {
    background-color: #ffffff;
    border-color: #cbd5e1;
    box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.05);
}

.hv-search-icon {
    width: 18px;
    height: 18px;
    color: #94a3b8;
    margin-right: 8px;
    flex-shrink: 0;
}

.hv-search-input {
    flex: 1;
    border: none;
    background: transparent;
    outline: none;
    font-size: 14px;
    color: #1e293b;
    height: 100%;
}

.hv-search-input::placeholder {
    color: #94a3b8;
}

.hv-clear-btn {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background-color: #cbd5e1;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    margin-left: 8px;
    flex-shrink: 0;
}

.hv-clear-btn svg {
    width: 14px;
    height: 14px;
}

.hv-date-picker-wrap {
    height: 40px;
    border-radius: 20px;
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    padding: 0 12px;
    display: flex;
    align-items: center;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
    flex-shrink: 0;
}

.hv-date-picker {
    border: none;
    outline: none;
    font-size: 13px;
    color: #475569;
    background: transparent;
}

.hv-list {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
}

.hv-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 60px;
}

.hv-empty-icon {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background-color: #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #cbd5e1;
    margin-bottom: 16px;
}

.hv-empty-icon svg {
    width: 40px;
    height: 40px;
}

.hv-empty-title {
    font-size: 16px;
    font-weight: 600;
    color: #475569;
    margin: 0 0 8px 0;
}

.hv-empty-desc {
    font-size: 13px;
    color: #94a3b8;
    margin: 0;
}

.hv-group {
    margin-bottom: 24px;
}

.hv-group-date {
    font-size: 13px;
    font-weight: 600;
    color: #64748b;
    margin-bottom: 12px;
    padding-left: 4px;
}

.hv-card {
    background-color: #ffffff;
    border-radius: 16px;
    padding: 16px;
    margin-bottom: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.02);
    border: 1px solid #f8fafc;
    cursor: pointer;
    transition: all 0.2s;
}

.hv-card:hover {
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05), 0 10px 15px rgba(0, 0, 0, 0.03);
    border-color: #f1f5f9;
    transform: translateY(-1px);
}

.hv-card:active {
    transform: translateY(0);
}

.hv-card-header {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
}

.hv-card-icon {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background-color: #eff6ff;
    color: #3b82f6;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 12px;
    flex-shrink: 0;
}

.hv-card-icon svg {
    width: 16px;
    height: 16px;
}

.hv-card-title {
    font-size: 15px;
    font-weight: 600;
    color: #1e293b;
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.hv-card-time {
    font-size: 12px;
    color: #94a3b8;
    margin-left: 12px;
    flex-shrink: 0;
}

.hv-card-body {
    font-size: 14px;
    color: #64748b;
    line-height: 1.5;
    margin-bottom: 12px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.hv-card-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #f1f5f9;
    padding-top: 12px;
}

.hv-card-count {
    font-size: 12px;
    color: #64748b;
    background-color: #f8fafc;
    padding: 2px 8px;
    border-radius: 6px;
    font-weight: 500;
}

.hv-card-action {
    display: flex;
    align-items: center;
    font-size: 12px;
    color: #3b82f6;
    font-weight: 500;
}

.hv-card-action svg {
    width: 16px;
    height: 16px;
    margin-left: 4px;
}
</style>
