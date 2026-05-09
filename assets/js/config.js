/**
 * AI客服 Web端应用配置文件
 */

const CONFIG = {
    // API服务器地址
    // 优先级：URL参数 backend > 同域（本地/Railway一体部署）
    API_BASE_URL: new URLSearchParams(window.location.search).get('backend') || '',

    // AI配置
    AI: {
        NAME: '小美',
        WELCOME: '您好，我是AI智能客服小美，很高兴为您服务！',
        AVATAR: '/assets/images/ai-avatar.svg'
    },

    // 快捷问题
    QUICK_QUESTIONS: [
        '查看订单状态',
        '有哪些优惠活动？',
        '如何申请退款？',
        '如何联系人工客服？'
    ],

    // 历史消息
    HISTORY: {
        PAGE_SIZE: 20
    },

    // 会话配置
    SESSION: {
        STORAGE_KEY: 'ai_chat_session_id',
        EXPIRY: 24 * 60 * 60 * 1000
    },

    // 调试模式
    DEBUG: location.hostname === 'localhost' || location.hostname === '127.0.0.1'
};

// URL参数解析
const URL_PARAMS = {
    get(name) {
        const reg = new RegExp('(^|&)' + name + '=([^&]*)(&|$)', 'i');
        const r = window.location.search.substr(1).match(reg);
        if (r != null) return decodeURIComponent(r[2]);
        return null;
    },
    getUserId() {
        return this.get('userId') || this.get('user_id') || 'guest_' + Date.now();
    },
    getMallId() {
        return this.get('mallId') || this.get('mall_id') || 'default';
    },
    getSource() {
        return this.get('source') || 'unknown';
    },
    getReturnUrl() {
        return this.get('returnUrl') || this.get('return_url') || '';
    },
    // 获取商城注入的 Token
    getToken() {
        return this.get('token') || '';
    },
    // 获取商城签名
    getMallSign() {
        return this.get('sign') || '';
    },
    // 获取商城API域名
    getApiDomain() {
        return this.get('apiDomain') || '';
    }
};

if (CONFIG.DEBUG) {
    console.log('AI客服配置已加载');
    console.log('API地址:', CONFIG.API_BASE_URL || '(相对路径)');
}
