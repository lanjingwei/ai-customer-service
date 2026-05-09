/**
 * AI客服 API 通信模块
 */

const API = {
    // 基础URL
    baseURL: CONFIG.API_BASE_URL,

    // 请求超时时间（毫秒）
    timeout: 30000,

    /**
     * 通用请求方法
     */
    async request(url, options = {}) {
        const fullUrl = url.startsWith('http') ? url : this.baseURL + url;
        
        const defaultHeaders = {
            'Content-Type': 'application/json'
        };

        // 如果有商城 Token，自动注入到请求头
        const token = URL_PARAMS.getToken();
        if (token) {
            defaultHeaders['x-access-token'] = token;
        }
        const sign = URL_PARAMS.getMallSign();
        if (sign) {
            defaultHeaders['x-mall-sign'] = sign;
        }

        const mergeOptions = {
            method: 'GET',
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers
            }
        };

        // 如果是POST/PUT请求且有data，添加到body
        if (['POST', 'PUT', 'PATCH'].includes(mergeOptions.method) && options.data) {
            mergeOptions.body = JSON.stringify(options.data);
        }

        try {
            const response = await fetch(fullUrl, mergeOptions);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('API请求失败:', error);
            throw error;
        }
    },

    /**
     * 获取AI客服配置
     */
    async getConfig() {
        try {
            const res = await this.request('/ai-chat/v1/config');
            if (res.code === 0) {
                return res.data;
            }
            throw new Error(res.msg || '获取配置失败');
        } catch (error) {
            console.error('获取配置失败:', error);
            // 返回默认配置
            return {
                welcomeMessage: CONFIG.AI.WELCOME,
                quickQuestions: CONFIG.QUICK_QUESTIONS,
                aiName: CONFIG.AI.NAME,
                aiAvatar: CONFIG.AI.AVATAR
            };
        }
    },

    /**
     * 发送消息给AI
     */
    async sendMessage(sessionId, message, userId) {
        try {
            const res = await this.request('/ai-chat/v1/chat', {
                method: 'POST',
                data: {
                    sessionId,
                    message,
                    userId
                }
            });

            if (res.code === 0) {
                return res.data;
            }
            throw new Error(res.msg || '发送消息失败');
        } catch (error) {
            console.error('发送消息失败:', error);
            throw error;
        }
    },

    /**
     * 创建新会话
     */
    async createSession(userId) {
        try {
            const res = await this.request('/ai-chat/v1/session', {
                method: 'POST',
                data: { userId }
            });

            if (res.code === 0) {
                return res.data;
            }
            throw new Error(res.msg || '创建会话失败');
        } catch (error) {
            console.error('创建会话失败:', error);
            throw error;
        }
    },

    /**
     * 获取历史消息
     */
    async getHistory(sessionId, page = 1, pageSize = CONFIG.HISTORY.PAGE_SIZE) {
        try {
            const res = await this.request(`/ai-chat/v1/history?sessionId=${sessionId}&page=${page}&pageSize=${pageSize}`);

            if (res.code === 0) {
                return res.data;
            }
            throw new Error(res.msg || '获取历史消息失败');
        } catch (error) {
            console.error('获取历史消息失败:', error);
            throw error;
        }
    },

    /**
     * 转人工客服
     */
    async transferToHuman(sessionId, reason) {
        try {
            const res = await this.request('/ai-chat/v1/transfer', {
                method: 'POST',
                data: { sessionId, reason }
            });

            if (res.code === 0) {
                return res.data;
            }
            throw new Error(res.msg || '转人工失败');
        } catch (error) {
            console.error('转人工失败:', error);
            throw error;
        }
    },

    /**
     * 上报用户行为
     */
    async reportAction(sessionId, action, data = {}) {
        try {
            await this.request('/ai-chat/v1/report', {
                method: 'POST',
                data: { sessionId, action, ...data }
            });
        } catch (error) {
            // 上报失败不影响主流程
            console.error('上报失败:', error);
        }
    }
};
