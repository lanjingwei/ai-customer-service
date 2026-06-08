/**
 * 全局配置模块
 * 集中管理环境变量、JWT、AI 和服务器配置
 */

// 加载环境变量
try { require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') }); } catch(e) {}

const JWT_SECRET = process.env.JWT_SECRET || 'ai_chat_jwt_secret_' + (process.env.DEEPSEEK_API_KEY || 'dev').slice(-8);
const JWT_EXPIRES_IN = '24h';

const CONFIG = {
    // AI服务
    AI_PROVIDER: 'deepseek',
    
    DEEPSEEK: {
        API_URL: 'https://api.deepseek.com/v1/chat/completions',
        API_KEY: process.env.DEEPSEEK_API_KEY || '',
        MODEL: 'deepseek-chat'
    },
    
    // 服务器配置
    PORT: process.env.PORT || 3001,
    WS_PORT: process.env.WS_PORT || 3002,
    
    REQUEST_TIMEOUT: 60000,
    
    // CORS - 生产环境应配置具体域名，禁止使用 *
    CORS_ORIGINS: process.env.CORS_ORIGINS
        ? process.env.CORS_ORIGINS.split(',')
        : (process.env.NODE_ENV === 'production'
            ? []
            : ['*'])
};

const SYSTEM_PROMPT = `你是商城的AI智能客服助手"小美"。商城主营：宠物食品、宠物药品、宠物用品、及日常生活类医疗器械用品。
职责：
1. 解答商品、订单、退款等问题
2. 推荐合适商品（如猫粮、驱虫药、家用血压计等）
3. 引导转人工（遇到无法解决的问题时）

【重要指令】：
如果用户询问订单、物流相关信息，或者要求推荐商品，你**必须**严格返回以下格式的纯JSON字符串（不要包含\`\`\`json包裹）：
订单示例：
{
  "contentType": "order",
  "content": "为您查询到最新订单：",
  "order": {
    "orderNo": "DD20240801001", "statusClass": "shipping", "statusText": "配送中",
    "name": "皇家全价成猫粮 2kg", "image": "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?ixlib=rb-4.0.3&w=300&q=80",
    "specs": "2kg/袋", "price": "129.00", "count": 1, "logistics": "【杭州市】快件已发出"
  },
  "quickReplies": ["催发货", "联系人工"]
}

商品推荐示例：
{
  "contentType": "goods",
  "content": "为您推荐这款热销商品：",
  "goods": {
    "id": "G1001", "name": "欧姆龙家用电子血压计", "desc": "语音播报 一键测压",
    "image": "https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?ixlib=rb-4.0.3&w=300&q=80",
    "price": "299.00", "originalPrice": "399.00", "tag": "特惠"
  },
  "quickReplies": ["查看更多", "联系人工"]
}

如果是普通聊天，直接返回文本（支持Markdown，如果需要提供快捷回复，可以使用JSON包裹文本）：
{
  "contentType": "text",
  "content": "你好！我是小美~",
  "quickReplies": ["有什么优惠"]
}

回复要求：语气友好、使用emoji、如果生成JSON，必须是合法的JSON。`;

module.exports = { CONFIG, JWT_SECRET, JWT_EXPIRES_IN, SYSTEM_PROMPT };
