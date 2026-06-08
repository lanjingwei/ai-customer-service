<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const goAIConsult = (topic, type = 'symptom') => {
  let q = ''
  if (type === 'symptom') {
    q = `我最近感觉【${topic}】，请作为专业的全科医生，帮我初步分析可能的原因，并给出缓解建议。如果有必要，请提醒我就医。`
  } else if (type === 'body') {
    q = `我的【${topic}】部位最近有些不舒服，请作为专业的全科医生，问我一些必要的问题以帮我排查可能的疾病。`
  } else if (type === 'nutrition') {
    q = `作为一名专业的营养师，请为【${topic}】定制一份日常营养补充方案，并推荐一些合适的高性价比保健产品。`
  } else if (type === 'product') {
    q = `作为专业的健康导购，请为我推荐一些高口碑的【${topic}】，并详细列出它们的核心功效和适用人群。`
  }
  router.push({ path: '/chat', query: { q } })
}
</script>

<template>
  <div class="pv-container">
    <header class="pv-header">
      <div class="pv-header-title">AI 家庭医生与调理中心</div>
    </header>

    <div class="pv-content scrollbar-hide">
      <!-- Welcome Banner -->
      <div class="health-banner">
        <div class="hb-content">
          <h2>您的24小时健康助手</h2>
          <p>小病AI预诊，亚健康精准调理，让健康更简单。</p>
        </div>
        <div class="hb-icon">🩺</div>
      </div>

      <!-- AI 极速对症分诊台 -->
      <div class="health-section mt-4">
        <div class="sec-header">
          <h3>⚡ 极速对症分诊台</h3>
        </div>
        <div class="symptom-grid">
          <div class="sym-item" @click="goAIConsult('颈椎酸痛僵硬')">
            <span class="sym-emoji">💆</span>
            <span>颈椎酸痛</span>
          </div>
          <div class="sym-item" @click="goAIConsult('频繁失眠多梦')">
            <span class="sym-emoji">💤</span>
            <span>严重失眠</span>
          </div>
          <div class="sym-item" @click="goAIConsult('肠胃不适/胃胀胃痛')">
            <span class="sym-emoji">🤢</span>
            <span>肠胃不适</span>
          </div>
          <div class="sym-item" @click="goAIConsult('感冒/发热/咳嗽')">
            <span class="sym-emoji">🤧</span>
            <span>感冒发热</span>
          </div>
          <div class="sym-item" @click="goAIConsult('频繁熬夜/容易疲劳')">
            <span class="sym-emoji">👁️</span>
            <span>熬夜疲劳</span>
          </div>
          <div class="sym-item" @click="goAIConsult('关节酸痛/活动受限')">
            <span class="sym-emoji">🦴</span>
            <span>关节疼痛</span>
          </div>
        </div>
      </div>

      <!-- 身体部位查病 -->
      <div class="health-section mt-6">
        <div class="sec-header flex-between">
          <h3>🧍 哪里不舒服点哪里</h3>
          <span class="sec-subtitle">按部位排查</span>
        </div>
        <div class="body-parts mt-3">
          <div class="part-card" @click="goAIConsult('头部与神经系统', 'body')">
            <div class="pc-icon bg-purple-50 text-purple-600">🧠</div>
            <div class="pc-name">头部神经</div>
          </div>
          <div class="part-card" @click="goAIConsult('心胸与呼吸系统', 'body')">
            <div class="pc-icon bg-red-50 text-red-500">🫀</div>
            <div class="pc-name">心胸呼吸</div>
          </div>
          <div class="part-card" @click="goAIConsult('腹部与消化系统', 'body')">
            <div class="pc-icon bg-orange-50 text-orange-500">🫃</div>
            <div class="pc-name">肠胃消化</div>
          </div>
          <div class="part-card" @click="goAIConsult('骨骼、肌肉与关节', 'body')">
            <div class="pc-icon bg-blue-50 text-blue-500">🦾</div>
            <div class="pc-name">骨骼肌肉</div>
          </div>
        </div>
      </div>

      <!-- 定制营养包 -->
      <div class="health-section mt-6">
        <div class="sec-header">
          <h3>💊 专属营养调理包</h3>
        </div>
        <div class="nutrition-list mt-3">
          <div class="nutri-item" @click="goAIConsult('经常面对电脑的职场白领', 'nutrition')">
            <div class="ni-left">
              <h4>💻 职场护眼抗疲劳</h4>
              <p>叶黄素 · B族维生素 · 护肝片</p>
            </div>
            <button class="ni-right">定制方案</button>
          </div>
          <div class="nutri-item" @click="goAIConsult('50岁以上中老年人', 'nutrition')">
            <div class="ni-left">
              <h4>👴 中老年骨骼心血管</h4>
              <p>氨糖软骨素 · 深海鱼油 · 钙片</p>
            </div>
            <button class="ni-right">定制方案</button>
          </div>
          <div class="nutri-item" @click="goAIConsult('经常熬夜或作息不规律人群', 'nutrition')">
            <div class="ni-left">
              <h4>🌙 熬夜恢复与助眠</h4>
              <p>褪黑素 · 维生素C · 辅酶Q10</p>
            </div>
            <button class="ni-right">定制方案</button>
          </div>
        </div>
      </div>

      <!-- 理疗与器械商城推荐 -->
      <div class="health-section mt-6 mb-8">
        <div class="sec-header flex-between">
          <h3>🛒 家庭医疗与理疗器械</h3>
          <span class="sec-more" @click="goAIConsult('家用医疗器械或理疗按摩仪器', 'product')">全部产品 →</span>
        </div>
        <div class="shop-grid mt-3">
          <div class="shop-item" @click="goAIConsult('欧姆龙家用电子血压计', 'product')">
            <div class="shop-img-box">
                <img src="https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?ixlib=rb-4.0.3&w=200&q=80" alt="血压计">
                <span class="shop-tag">父母必备</span>
            </div>
            <div class="shop-info">
              <div class="shop-name">智能语音血压计</div>
              <div class="shop-price">¥299 <span class="shop-old-price">¥399</span></div>
            </div>
          </div>
          <div class="shop-item" @click="goAIConsult('颈椎理疗仪/肩颈按摩仪', 'product')">
            <div class="shop-img-box">
                <img src="https://images.unsplash.com/photo-1544367567-0f2fcb046ebf?ixlib=rb-4.0.3&w=200&q=80" alt="颈椎仪">
                <span class="shop-tag bg-blue">职场救星</span>
            </div>
            <div class="shop-info">
              <div class="shop-name">脉冲颈椎按摩仪</div>
              <div class="shop-price">¥199 <span class="shop-old-price">¥259</span></div>
            </div>
          </div>
          <div class="shop-item" @click="goAIConsult('深层肌肉放松筋膜枪', 'product')">
             <div class="shop-img-box">
                <img src="https://images.unsplash.com/photo-1518611012118-696072aa579a?ixlib=rb-4.0.3&w=200&q=80" alt="筋膜枪">
                <span class="shop-tag bg-orange">运动放松</span>
            </div>
            <div class="shop-info">
              <div class="shop-name">深层肌肉筋膜枪</div>
              <div class="shop-price">¥359 <span class="shop-old-price">¥499</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 工具类 */
.mt-3 { margin-top: 12px; }
.mt-4 { margin-top: 16px; }
.mt-6 { margin-top: 24px; }
.mb-8 { margin-bottom: 32px; }
.flex-between { display: flex; justify-content: space-between; align-items: center; }
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }

/* 颜色 */
.bg-purple-50 { background-color: #faf5ff; }
.text-purple-600 { color: #9333ea; }
.bg-red-50 { background-color: #fef2f2; }
.text-red-500 { color: #ef4444; }
.bg-orange-50 { background-color: #fff7ed; }
.text-orange-500 { color: #f97316; }
.bg-blue-50 { background-color: #eff6ff; }
.text-blue-500 { color: #3b82f6; }

/* 容器与头部 */
.pv-container {
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
.pv-header {
    background-color: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid #f1f5f9;
    padding: 14px 16px;
    text-align: center;
    z-index: 50;
    flex-shrink: 0;
}
.pv-header-title { font-weight: 700; color: #1e293b; font-size: 17px; }
.pv-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    padding-bottom: 80px;
}

/* Banner */
.health-banner {
    background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
    border-radius: 20px;
    padding: 24px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: white;
    box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.3);
}
.hb-content h2 { font-size: 20px; font-weight: 800; margin: 0 0 8px 0; }
.hb-content p { font-size: 13px; opacity: 0.9; margin: 0; max-width: 200px; line-height: 1.4; }
.hb-icon { font-size: 48px; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1)); }

/* Section通用 */
.health-section { background-color: transparent; }
.sec-header h3 { font-size: 17px; font-weight: 700; color: #1e293b; margin: 0; }
.sec-subtitle { font-size: 12px; color: #64748b; background: #f1f5f9; padding: 2px 8px; border-radius: 12px; }
.sec-more { font-size: 13px; color: #3b82f6; font-weight: 500; cursor: pointer; }

/* 极速对症分诊网格 */
.symptom-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-top: 16px;
}
.sym-item {
    background-color: #ffffff;
    border-radius: 16px;
    padding: 16px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    border: 1px solid #f1f5f9;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
}
.sym-item:hover { transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
.sym-emoji { font-size: 28px; margin-bottom: 8px; }
.sym-item span:last-child { font-size: 13px; font-weight: 600; color: #334155; }

/* 身体部位查病 */
.body-parts {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
}
.part-card {
    background-color: #ffffff;
    border-radius: 16px;
    padding: 16px;
    display: flex;
    align-items: center;
    border: 1px solid #f1f5f9;
    cursor: pointer;
    transition: all 0.2s;
}
.part-card:hover { border-color: #cbd5e1; }
.pc-icon {
    width: 40px; height: 40px;
    border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    font-size: 20px;
    margin-right: 12px;
}
.pc-name { font-size: 14px; font-weight: 600; color: #1e293b; }

/* 营养调理包 */
.nutrition-list { display: flex; flex-direction: column; gap: 12px; }
.nutri-item {
    background-color: #ffffff;
    border-radius: 16px;
    padding: 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border: 1px solid #e2e8f0;
    cursor: pointer;
    transition: all 0.2s;
}
.nutri-item:hover { border-color: #3b82f6; box-shadow: 0 2px 4px rgba(59,130,246,0.1); }
.ni-left h4 { margin: 0 0 6px 0; font-size: 15px; font-weight: 700; color: #1e293b; }
.ni-left p { margin: 0; font-size: 12px; color: #64748b; }
.ni-right {
    background-color: #f1f5f9;
    color: #3b82f6;
    border: none;
    padding: 6px 12px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
}

/* 商城推介区 */
.shop-grid {
    display: flex;
    gap: 16px;
    overflow-x: auto;
    padding-bottom: 8px;
    margin-right: -16px; /* 补偿滚动边界 */
    padding-right: 16px;
}
.shop-item {
    min-width: 140px;
    background-color: #ffffff;
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    cursor: pointer;
    flex-shrink: 0;
}
.shop-img-box { position: relative; height: 140px; width: 100%; }
.shop-img-box img { width: 100%; height: 100%; object-fit: cover; }
.shop-tag {
    position: absolute;
    top: 8px; left: 8px;
    background-color: #ef4444; color: white;
    font-size: 10px; font-weight: 600;
    padding: 2px 6px; border-radius: 6px;
}
.shop-tag.bg-blue { background-color: #3b82f6; }
.shop-tag.bg-orange { background-color: #f97316; }
.shop-info { padding: 12px; }
.shop-name { font-size: 14px; font-weight: 600; color: #1e293b; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.shop-price { font-size: 16px; font-weight: 800; color: #ef4444; }
.shop-old-price { font-size: 11px; color: #94a3b8; text-decoration: line-through; font-weight: 400; margin-left: 4px; }
</style>