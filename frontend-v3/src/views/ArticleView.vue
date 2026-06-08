<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { articles, getArticleById } from '../data/articles.js'
import { marked } from 'marked'

const router = useRouter()
const route = useRoute()

const articleId = computed(() => route.params.id)
const article = computed(() => getArticleById(articleId.value))

// 渲染 Markdown
const renderedContent = computed(() => {
  if (!article.value) return ''
  try {
    return marked.parse(article.value.content)
  } catch (e) {
    return article.value.content.replace(/\n/g, '<br>')
  }
})

const goBack = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}

// 分享/咨询AI
const askAI = () => {
  if (article.value) {
    router.push({ path: '/chat', query: { q: article.value.title } })
  }
}

const askAIForProduct = (productName) => {
  router.push({ path: '/chat', query: { q: `您好，我看了文章推荐，想详细了解一下这款【${productName}】，请帮我介绍一下。` } })
}
</script>

<template>
  <div class="page article-page">
    <!-- 文章不存在 -->
    <div v-if="!article" class="article-404">
      <div class="a404-icon">📄</div>
      <div class="a404-title">文章不存在</div>
      <button class="a404-btn" @click="router.push('/')">返回首页</button>
    </div>

    <!-- 文章内容 -->
    <template v-else>
      <!-- 顶部导航 -->
      <header class="article-header">
        <div class="ah-back" @click="goBack">
          <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </div>
        <div class="ah-title">{{ article.tag }}</div>
        <div class="ah-action" @click="askAI">
          <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>
          <span>问AI</span>
        </div>
      </header>

      <!-- 文章主体 -->
      <div class="article-body">
        <!-- 封面图 -->
        <div class="article-cover">
          <img :src="article.cover" :alt="article.title" loading="lazy" @error="$event.target.src='https://placehold.co/600x400/e2e8f0/94a3b8?text=Image+Not+Found'">
          <div class="article-cover-overlay"></div>
          <div class="article-cover-tag" :style="{ background: article.color }">{{ article.tag }}</div>
        </div>

        <!-- 标题 -->
        <h1 class="article-title">{{ article.title }}</h1>

        <!-- 作者信息 -->
        <div class="article-meta">
          <div class="am-author">
            <span class="am-avatar">{{ article.icon }}</span>
            <span class="am-name">{{ article.author }}</span>
          </div>
          <div class="am-stats">
            <span>{{ article.date }}</span>
            <span>·</span>
            <span>{{ article.readTime }}阅读</span>
            <span>·</span>
            <span>{{ article.views }}次浏览</span>
          </div>
        </div>

        <!-- Markdown内容 -->
        <div class="article-content markdown-body" v-html="renderedContent"></div>

        <!-- 好物推荐专区 -->
        <div v-if="article.recommendedProducts && article.recommendedProducts.length > 0" class="recommend-section">
          <div class="recommend-divider">
            <span class="rd-line"></span>
            <span class="rd-text">🔥 相关好物推荐</span>
            <span class="rd-line"></span>
          </div>
          <div class="recommend-list">
            <div v-for="product in article.recommendedProducts" :key="product.id" class="recommend-card">
              <img :src="product.image" :alt="product.name" class="rc-img" @error="$event.target.src='https://placehold.co/300x300/e2e8f0/94a3b8?text=Image+Not+Found'">
              <div class="rc-info">
                <div class="rc-name">{{ product.name }}</div>
                <div class="rc-tag-wrap"><span class="rc-tag">{{ product.tag }}</span></div>
                <div class="rc-bottom">
                  <div class="rc-price">¥{{ product.price }} <span class="rc-old-price">¥{{ product.originalPrice }}</span></div>
                  <button class="rc-btn" @click="askAIForProduct(product.name)">立即购买</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部行动栏 -->
        <div class="article-footer">
          <div class="af-tip">
            <span class="af-tip-icon">💡</span>
            <span>有疑问？让AI帮你解读这篇文章</span>
          </div>
          <button class="af-ask-btn" @click="askAI">
            <svg viewBox="0 0 24 24" fill="#fff" width="16" height="16"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>
            咨询AI「{{ article.title }}」
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.recommend-section {
  margin-top: 32px;
  padding: 0 16px 24px;
}
.recommend-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}
.rd-line {
  flex: 1;
  height: 1px;
  background-color: #e2e8f0;
}
.rd-text {
  padding: 0 16px;
  font-size: 15px;
  font-weight: 700;
  color: #ef4444;
}
.recommend-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.recommend-card {
  display: flex;
  background-color: #fff;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  border: 1px solid #f8fafc;
}
.rc-img {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
  margin-right: 12px;
}
.rc-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.rc-name {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}
.rc-tag-wrap {
  margin-bottom: 8px;
}
.rc-tag {
  font-size: 10px;
  color: #ea580c;
  background-color: #ffedd5;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
}
.rc-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.rc-price {
  font-size: 16px;
  font-weight: 800;
  color: #ef4444;
}
.rc-old-price {
  font-size: 12px;
  color: #94a3b8;
  text-decoration: line-through;
  font-weight: 400;
  margin-left: 4px;
}
.rc-btn {
  background-color: #ef4444;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.2);
}
.rc-btn:active {
  transform: scale(0.95);
}
</style>
