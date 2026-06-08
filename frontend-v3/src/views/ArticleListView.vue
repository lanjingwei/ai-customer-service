<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { articles } from '../data/articles.js'

const router = useRouter()

const goBack = () => {
  router.push('/')
}

const navigateTo = (path) => {
  router.push(path)
}

const activeDomain = ref('human')
const activeTab = ref('全部')

const humanCategories = ['全部', '慢病管理', '家庭急救', '营养保健']
const petCategories = ['全部', '日常护理', '疾病预防', '行为训练']

const currentCategories = computed(() => {
  return activeDomain.value === 'human' ? humanCategories : petCategories
})

watch(activeDomain, () => {
  activeTab.value = '全部'
})

const filteredArticles = computed(() => {
  let list = articles.filter(a => a.domain === activeDomain.value)
  if (activeTab.value !== '全部') {
    list = list.filter(a => a.category === activeTab.value)
  }
  return list
})
</script>

<template>
  <div class="page al-page flex flex-col h-full bg-slate-50">
    <!-- Header -->
    <header class="al-header">
      <div class="al-back" @click="goBack">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      </div>
      <div class="al-title">知识大厅</div>
    </header>

    <!-- Domain Segmented Control -->
    <div class="domain-switcher-wrapper">
      <div class="domain-switcher">
        <div 
          class="domain-btn" 
          :class="{ active: activeDomain === 'human' }"
          @click="activeDomain = 'human'"
        >
          👨‍👩‍👧 人类健康
        </div>
        <div 
          class="domain-btn" 
          :class="{ active: activeDomain === 'pet' }"
          @click="activeDomain = 'pet'"
        >
          🐾 宠物百科
        </div>
      </div>
    </div>

    <!-- Subcategory Pills -->
    <div class="al-tabs-wrapper">
      <div class="al-tabs">
        <div 
          v-for="cat in currentCategories" 
          :key="cat"
          class="al-tab-pill"
          :class="{ active: activeTab === cat }"
          @click="activeTab = cat"
        >
          {{ cat }}
        </div>
      </div>
    </div>

    <!-- Feed List -->
    <div class="al-feed-wrapper">
      <transition-group name="list" tag="div" class="al-feed">
        <div 
          v-for="(article, index) in filteredArticles" 
          :key="article.id" 
          class="al-card" 
          :class="{ 'hero-card': index === 0 }"
          @click="navigateTo('/article/' + article.id)"
        >
          <div class="al-card-img">
            <img :src="article.cover" :alt="article.title" @error="$event.target.src='https://placehold.co/600x400/e2e8f0/94a3b8?text=Image+Not+Found'">
            <span class="al-card-tag" :class="activeDomain">{{ article.category || article.tag }}</span>
          </div>
          <div class="al-card-content">
            <h3 class="al-card-title">{{ article.title }}</h3>
            <p class="al-card-desc">{{ article.desc || article.content.substring(0, 30).replace(/#/g, '') + '...' }}</p>
            <div class="al-card-footer">
              <span class="al-card-meta">{{ article.readTime }} · {{ article.views }} 阅读</span>
              <div v-if="article.recommendedProducts && article.recommendedProducts.length" class="al-badge">
                🛒 相关好物
              </div>
            </div>
          </div>
        </div>
      </transition-group>
      
      <!-- Empty state -->
      <div v-if="filteredArticles.length === 0" class="al-empty">
        <div class="empty-icon">📝</div>
        <p>该分类下暂无内容，编辑正在努力撰写中...</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.al-page {
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
.al-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  z-index: 10;
}
.al-back {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  cursor: pointer;
  margin-left: -8px;
}
.al-back svg { width: 24px; height: 24px; color: #334155; }
.al-title {
  flex: 1;
  text-align: center;
  font-size: 17px;
  font-weight: 700;
  color: #1e293b;
  margin-right: 24px;
}

/* Domain Switcher */
.domain-switcher-wrapper {
  background-color: white;
  padding: 8px 16px;
  z-index: 9;
}
.domain-switcher {
  display: flex;
  background-color: #f1f5f9;
  border-radius: 12px;
  padding: 4px;
}
.domain-btn {
  flex: 1;
  text-align: center;
  padding: 8px 0;
  font-size: 14px;
  font-weight: 600;
  color: #64748b;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.domain-btn.active {
  background-color: white;
  color: #0f172a;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

/* Subcategory Pills */
.al-tabs-wrapper {
  background-color: white;
  padding: 4px 0 12px;
  border-bottom: 1px solid #f1f5f9;
  z-index: 9;
}
.al-tabs {
  display: flex;
  overflow-x: auto;
  padding: 0 16px;
  scrollbar-width: none;
  gap: 12px;
}
.al-tabs::-webkit-scrollbar { display: none; }
.al-tab-pill {
  white-space: nowrap;
  padding: 6px 16px;
  font-size: 13px;
  font-weight: 500;
  color: #475569;
  background-color: #f8fafc;
  border-radius: 20px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s;
}
.al-tab-pill.active {
  color: #3b82f6;
  background-color: #eff6ff;
  border-color: #bfdbfe;
  font-weight: 600;
}

/* Feed */
.al-feed-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  padding-bottom: env(safe-area-inset-bottom, 32px);
}
.al-feed {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Base Card (Horizontal) */
.al-card {
  display: flex;
  background-color: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  border: 1px solid #f1f5f9;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}
.al-card:active { transform: scale(0.98); }
.al-card-img {
  width: 110px;
  height: 110px;
  flex-shrink: 0;
  position: relative;
}
.al-card-img img { width: 100%; height: 100%; object-fit: cover; }
.al-card-tag {
  position: absolute;
  top: 8px; left: 8px;
  color: white; font-size: 10px; font-weight: 600;
  padding: 2px 6px; border-radius: 4px;
}
.al-card-tag.human { background-color: rgba(59, 130, 246, 0.9); }
.al-card-tag.pet { background-color: rgba(245, 166, 35, 0.9); }

.al-card-content {
  padding: 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.al-card-title {
  font-size: 15px; font-weight: 700; color: #1e293b;
  margin: 0 0 4px 0; line-height: 1.4;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.al-card-desc {
  font-size: 12px; color: #64748b;
  margin: 0 0 8px 0; line-height: 1.4;
  display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;
}
.al-card-footer {
  display: flex; justify-content: space-between; align-items: center; margin-top: auto;
}
.al-card-meta { font-size: 11px; color: #94a3b8; }
.al-badge {
  color: #ef4444; font-size: 10px; font-weight: 600;
  padding: 2px 6px; border-radius: 4px; border: 1px solid #fecaca; background-color: #fef2f2;
}

/* Hero Card (Vertical, applies to first item) */
.al-card.hero-card {
  flex-direction: column;
}
.al-card.hero-card .al-card-img {
  width: 100%;
  height: 180px;
}
.al-card.hero-card .al-card-tag {
  top: 12px; left: 12px; font-size: 11px; padding: 4px 8px; border-radius: 6px;
}
.al-card.hero-card .al-card-content {
  padding: 16px;
}
.al-card.hero-card .al-card-title {
  font-size: 18px; margin-bottom: 6px;
}
.al-card.hero-card .al-card-desc {
  -webkit-line-clamp: 2; font-size: 13px; margin-bottom: 12px;
}
.al-card.hero-card .al-card-meta { font-size: 12px; }

/* Animations */
.list-enter-active, .list-leave-active { transition: all 0.3s ease; }
.list-enter-from, .list-leave-to { opacity: 0; transform: translateY(10px); }

.al-empty { text-align: center; padding: 64px 0; color: #94a3b8; }
.empty-icon { font-size: 48px; margin-bottom: 12px; opacity: 0.5; }
</style>