/**
 * JSBridge - AI客服与APP商城原生能力桥接层
 * 
 * 支持环境：
 * - UniApp web-view（APP / 小程序）
 * - iframe 嵌入（H5）
 * - 独立浏览器访问（降级）
 * 
 * 通信协议：
 * Web → APP: uni.postMessage({ action, callbackId, data })
 * APP → Web: postMessage({ action: 'callback', callbackId, data })
 */

const AppBridge = {
    // ==================== 状态 ====================
    isInApp: false,         // 是否在 APP web-view 中
    isInMiniProgram: false, // 是否在小程序 web-view 中
    isInIframe: false,      // 是否在 iframe 中
    token: '',              // 商城用户 Token
    userId: '',             // 用户 ID
    mallSign: '',           // 商城签名
    apiDomain: '',          // 商城后端 API 域名
    _callbackMap: {},       // 回调函数映射
    _ready: false,          // 是否已初始化

    // ==================== 初始化 ====================
    init() {
        // 1. 从 URL 解析商城注入的参数
        this.token = URL_PARAMS.getToken();
        this.userId = URL_PARAMS.getUserId();
        this.mallSign = URL_PARAMS.getMallSign();
        this.apiDomain = URL_PARAMS.getApiDomain();

        // 2. 检测运行环境
        this._detectEnvironment();

        // 3. 监听来自 APP 的回调消息
        window.addEventListener('message', (event) => {
            this._handleCallback(event.data);
        });

        this._ready = true;
        console.log('[Bridge] 初始化完成', {
            isInApp: this.isInApp,
            isInMiniProgram: this.isInMiniProgram,
            isInIframe: this.isInIframe,
            hasToken: !!this.token,
            userId: this.userId
        });
    },

    // 检测运行环境
    _detectEnvironment() {
        const ua = navigator.userAgent.toLowerCase();
        
        // 检测 UniApp web-view
        if (window.uni && typeof window.uni.postMessage === 'function') {
            this.isInApp = true;
        }
        // 检测微信小程序 web-view
        if (ua.includes('miniprogram') || window.__wxjs_environment === 'miniprogram') {
            this.isInMiniProgram = true;
            this.isInApp = true;
        }
        // 检测 iframe
        if (window.self !== window.top) {
            this.isInIframe = true;
        }
    },

    // ==================== 核心通信方法 ====================

    /**
     * 向 APP 发送消息并等待回调
     * @param {string} action - 动作名称
     * @param {object} data - 传递数据
     * @param {number} timeout - 超时毫秒（默认 10 秒）
     * @returns {Promise<any>}
     */
    _postMessage(action, data = {}, timeout = 10000) {
        return new Promise((resolve, reject) => {
            const callbackId = 'cb_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);

            // 注册回调
            this._callbackMap[callbackId] = { resolve, reject };

            // 超时处理
            setTimeout(() => {
                if (this._callbackMap[callbackId]) {
                    delete this._callbackMap[callbackId];
                    reject(new Error(`[Bridge] ${action} 超时`));
                }
            }, timeout);

            const message = { action, callbackId, data };

            if (this.isInApp && window.uni) {
                // UniApp web-view 环境
                window.uni.postMessage({ data: message });
            } else if (this.isInIframe && window.parent) {
                // iframe 环境
                window.parent.postMessage(message, '*');
            } else {
                // 独立浏览器环境 - 直接回调降级处理
                delete this._callbackMap[callbackId];
                reject(new Error(`[Bridge] 非 APP 环境，${action} 不可用`));
            }
        });
    },

    /**
     * 处理 APP 返回的回调消息
     */
    _handleCallback(msg) {
        if (!msg || msg.action !== 'callback' || !msg.callbackId) return;

        const callback = this._callbackMap[msg.callbackId];
        if (callback) {
            delete this._callbackMap[msg.callbackId];
            if (msg.error) {
                callback.reject(new Error(msg.error));
            } else {
                callback.resolve(msg.data);
            }
        }
    },

    // ==================== 7 大原生能力 ====================

    /**
     * 1. 获取用户 Token
     * Token 通过 URL 参数注入，无需与 APP 通信
     * @returns {string}
     */
    getToken() {
        return this.token;
    },

    /**
     * 2. 获取订单列表
     * @param {object} params - { page, pageSize, status }
     * @returns {Promise<object>}
     */
    async getOrders(params = {}) {
        if (!this.isInApp && !this.isInIframe) {
            console.warn('[Bridge] 非 APP 环境，无法获取订单');
            return { orders: [], total: 0 };
        }
        try {
            return await this._postMessage('getOrders', params);
        } catch (e) {
            console.warn('[Bridge] 获取订单失败:', e.message);
            return { orders: [], total: 0 };
        }
    },

    /**
     * 3. 获取设备信息
     * @returns {Promise<object>}
     */
    async getDeviceInfo() {
        if (!this.isInApp && !this.isInIframe) {
            // 浏览器降级：返回 navigator 信息
            return {
                platform: navigator.platform,
                userAgent: navigator.userAgent,
                language: navigator.language,
                screenWidth: window.screen.width,
                screenHeight: window.screen.height
            };
        }
        try {
            return await this._postMessage('getDeviceInfo');
        } catch (e) {
            return {
                platform: navigator.platform,
                userAgent: navigator.userAgent,
                language: navigator.language,
                screenWidth: window.screen.width,
                screenHeight: window.screen.height
            };
        }
    },

    /**
     * 4. 打开支付
     * @param {object} data - { orderId, amount, orderNo }
     * @returns {Promise<object>} - { success, message }
     */
    async openPayment(data) {
        if (!this.isInApp && !this.isInIframe) {
            console.warn('[Bridge] 非 APP 环境，无法调起支付');
            return { success: false, message: '请在 APP 中使用支付功能' };
        }
        try {
            return await this._postMessage('openPayment', data, 60000); // 支付超时 60 秒
        } catch (e) {
            return { success: false, message: e.message };
        }
    },

    /**
     * 5. 上传图片（拍照/相册）
     * @param {object} options - { count, sizeType, sourceType }
     * @returns {Promise<object>} - { imageUrl, tempFilePath }
     */
    async uploadImage(options = {}) {
        if (!this.isInApp && !this.isInIframe) {
            // 浏览器降级：使用 input[type=file]
            return this._webUploadImage();
        }
        try {
            return await this._postMessage('uploadImage', options, 30000);
        } catch (e) {
            console.warn('[Bridge] APP 上传失败，降级到 Web 上传:', e.message);
            return this._webUploadImage();
        }
    },

    /**
     * Web 端降级图片上传
     */
    _webUploadImage() {
        return new Promise((resolve, reject) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) {
                    reject(new Error('未选择图片'));
                    return;
                }
                const reader = new FileReader();
                reader.onload = (ev) => {
                    resolve({
                        imageUrl: ev.target.result, // base64 预览
                        fileName: file.name,
                        fileSize: file.size,
                        file: file // 原始 File 对象
                    });
                };
                reader.readAsDataURL(file);
            };
            input.click();
        });
    },

    /**
     * 6. 获取商品信息
     * @param {string|number} goodsId
     * @returns {Promise<object>}
     */
    async getGoods(goodsId) {
        if (!this.isInApp && !this.isInIframe) {
            console.warn('[Bridge] 非 APP 环境，无法获取商品');
            return null;
        }
        try {
            return await this._postMessage('getGoods', { goodsId });
        } catch (e) {
            console.warn('[Bridge] 获取商品失败:', e.message);
            return null;
        }
    },

    /**
     * 7. 调起原生页面
     * @param {string} path - UniApp 页面路径，如 '/pages/order/detail?id=123'
     */
    navigateTo(path) {
        if (this.isInApp && window.uni) {
            window.uni.postMessage({
                data: { action: 'navigateTo', data: { path } }
            });
        } else if (this.isInIframe && window.parent) {
            window.parent.postMessage({ action: 'navigateTo', data: { path } }, '*');
        } else {
            console.warn('[Bridge] 非 APP 环境，无法跳转原生页面:', path);
        }
    },

    // ==================== 便捷方法 ====================

    /**
     * 跳转到商品详情
     */
    openGoodsDetail(goodsId) {
        this.navigateTo('/pages/goods/detail?id=' + goodsId);
    },

    /**
     * 跳转到订单详情
     */
    openOrderDetail(orderId) {
        this.navigateTo('/pages/order/detail?id=' + orderId);
    },

    /**
     * 关闭 AI 客服页面，返回 APP
     */
    close() {
        if (this.isInApp && window.uni) {
            window.uni.postMessage({
                data: { action: 'close' }
            });
        } else if (this.isInIframe && window.parent) {
            window.parent.postMessage({ action: 'close' }, '*');
        } else {
            window.history.back();
        }
    }
};
