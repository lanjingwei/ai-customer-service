/**
 * AI客服 Web端应用
 * Vue.js 实现 - 增强版 (支持WebSocket)
 */

new Vue({
    el: '#app',
    data() {
        return {
            // 当前页面：home-首页，chat-聊天页
            currentPage: 'home',
            
            // 模式：ai-ai助手，human-人工客服
            mode: 'ai',
            
            // AI配置
            aiName: '小美',
            welcomeMessage: '您好，我是AI智能客服小美，很高兴为您服务！',
            quickQuestions: [
                '查看订单状态',
                '有哪些优惠活动？',
                '如何申请退款？',
                '如何联系人工客服？'
            ],
            
            // 消息相关
            messages: [],
            isThinking: false,
            sessionId: null,
            
            // WebSocket
            ws: null,
            wsConnected: false,
            
            // 输入相关
            inputText: '',
            canSend: false,
            
            // 表情选择器
            showEmoji: false,
            emojiSearch: '',
            emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐', '😕', '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖'],
            
            // UI状态
            toast: {
                show: false,
                message: ''
            },
            
            // 用户信息
            userInfo: {
                userId: '',
                mallId: '',
                source: '',
                returnUrl: ''
            },

            // 人工客服状态
            humanConnecting: false,  // 是否正在连接人工客服
            humanConnected: false    // 人工客服是否已接通
        };
    },
    
    watch: {
        inputText(val) {
            this.canSend = val.trim().length > 0;
        }
    },
    
    computed: {
        filteredEmojis() {
            if (!this.emojiSearch) return this.emojis;
            return this.emojis;
        }
    },
    
    mounted() {
        this.init();
    },
    
    beforeDestroy() {
        if (this.ws) {
            this.ws.close();
        }
    },
    
    methods: {
        // 初始化
        async init() {
            // 初始化 JSBridge
            AppBridge.init();

            // 获取URL参数（优先使用 Bridge 解析的值）
            this.userInfo = {
                userId: AppBridge.userId || URL_PARAMS.getUserId(),
                mallId: URL_PARAMS.getMallId(),
                source: URL_PARAMS.getSource(),
                returnUrl: URL_PARAMS.getReturnUrl(),
                token: AppBridge.getToken()
            };
            
            // 获取服务器配置
            await this.fetchConfig();
            
            // 连接WebSocket
            this.connectWebSocket();
            
            // 检查是否有预设问题
            const preQuestion = URL_PARAMS.get('question') || URL_PARAMS.get('q');
            if (preQuestion) {
                this.currentPage = 'chat';
                this.$nextTick(() => {
                    this.inputText = preQuestion;
                    this.sendMessage();
                });
            }
            
            // 点击其他地方关闭表情选择器
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.emoji-picker') && !e.target.closest('.input-btn')) {
                    this.showEmoji = false;
                }
            });
        },
        
        // 连接WebSocket
        connectWebSocket() {
            let wsUrl;
            if (CONFIG.API_BASE_URL) {
                // 跨域部署（如 Cloudflare Pages → Railway）
                const apiUrl = new URL(CONFIG.API_BASE_URL);
                const wsProtocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:';
                wsUrl = wsProtocol + '//' + apiUrl.host + '/ws';
            } else {
                // 同域部署
                const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
                wsUrl = wsProtocol + '//' + location.host + '/ws';
            }
            
            try {
                this.ws = new WebSocket(wsUrl);
                
                this.ws.onopen = () => {
                    console.log('WebSocket已连接');
                    this.wsConnected = true;
                    this.sessionId = 'session_' + Date.now();
                    this.ws.send(JSON.stringify({
                        type: 'user_connect',
                        sessionId: this.sessionId,
                        userId: this.userInfo.userId
                    }));
                };
                
                this.ws.onmessage = (event) => {
                    const msg = JSON.parse(event.data);
                    this.handleWSMessage(msg);
                };
                
                this.ws.onclose = () => {
                    console.log('WebSocket已断开');
                    this.wsConnected = false;
                    // 3秒后重连
                    setTimeout(() => this.connectWebSocket(), 3000);
                };
                
                this.ws.onerror = (error) => {
                    console.error('WebSocket错误:', error);
                };
            } catch (e) {
                console.error('WebSocket连接失败:', e);
            }
        },
        
        // 处理WebSocket消息
        handleWSMessage(msg) {
            switch (msg.type) {
                case 'ai_response':
                    // 如果正在等待人工客服，忽略AI回复
                    if (this.humanConnecting) {
                        this.isThinking = false;
                        return;
                    }
                    this.isThinking = false;
                    const aiMsg = {
                        id: 'ai_' + Date.now(),
                        type: 'ai',
                        contentType: 'text',
                        content: msg.message,
                        createdAt: new Date(msg.timestamp).toISOString()
                    };
                    this.messages.push(aiMsg);
                    this.scrollToBottom();
                    break;
                    
                case 'agent_response':
                    this.isThinking = false;
                    this.mode = 'human';
                    this.humanConnecting = false;
                    this.humanConnected = true;
                    const agentMsg = {
                        id: 'agent_' + Date.now(),
                        type: 'ai',
                        contentType: 'text',
                        content: msg.message,
                        agentName: msg.agentName,
                        createdAt: new Date(msg.timestamp).toISOString()
                    };
                    this.messages.push(agentMsg);
                    this.scrollToBottom();
                    break;
                    
                case 'agent_connected':
                    this.mode = 'human';
                    this.humanConnecting = false;
                    this.humanConnected = true;
                    this.showToast('人工客服已接入');
                    // 更新系统消息为已接通
                    this.updateSystemMessage('人工客服已接入，请开始对话');
                    break;
                    
                case 'agent_disconnected':
                    this.mode = 'ai';
                    this.humanConnecting = false;
                    this.humanConnected = false;
                    this.showToast('人工客服已断开，已切换回AI助手');
                    break;
                    
                case 'typing':
                    // 可以显示对方正在输入
                    break;
                    
                case 'transfer_queued':
                    this.showToast(msg.message || '已加入排队队列');
                    break;
            }
        },
        
        // 获取服务器配置
        async fetchConfig() {
            try {
                const res = await fetch('/ai-chat/v1/config');
                const data = await res.json();
                if (data.code === 0 && data.data) {
                    this.aiName = data.data.aiName || this.aiName;
                    this.welcomeMessage = data.data.welcomeMessage || this.welcomeMessage;
                    if (data.data.quickQuestions && data.data.quickQuestions.length > 0) {
                        this.quickQuestions = data.data.quickQuestions;
                    }
                }
            } catch (error) {
                console.log('使用默认配置');
            }
        },
        
        // 跳转到聊天页
        goToChat() {
            this.currentPage = 'chat';
            this.$nextTick(() => {
                this.scrollToBottom();
            });
        },
        
        // 跳转到聊天页并携带问题
        goToChatWithQuestion(question) {
            this.currentPage = 'chat';
            this.$nextTick(() => {
                this.inputText = question;
                this.sendMessage();
            });
        },
        
        // 返回
        goBack() {
            if (this.messages.length > 0) {
                if (confirm('确定要离开聊天吗？')) {
                    this.messages = [];
                    this.currentPage = 'home';
                }
            } else {
                this.currentPage = 'home';
            }
        },
        
        // 切换客服模式
        switchMode() {
            console.log('[DEBUG] switchMode called, mode:', this.mode, 'wsConnected:', this.wsConnected);
            if (this.mode === 'ai') {
                this.mode = 'human';
                this.humanConnecting = true;
                this.showToast('正在连接人工客服...');

                // 显示系统消息：正在连接人工客服
                const sysMsg = {
                    id: 'sys_' + Date.now(),
                    type: 'system',
                    contentType: 'text',
                    content: '正在连接人工客服，请稍候...',
                    createdAt: new Date().toISOString()
                };
                this.messages.push(sysMsg);
                this.scrollToBottom();

                // 通过WebSocket发送转人工请求
                if (this.ws && this.wsConnected) {
                    console.log('[DEBUG] Sending transfer_request');
                    this.ws.send(JSON.stringify({
                        type: 'transfer_request',
                        sessionId: this.sessionId,
                        userId: this.userInfo.userId,
                        reason: '用户主动请求人工服务'
                    }));
                } else {
                    console.log('[DEBUG] WebSocket not ready:', { ws: !!this.ws, wsConnected: this.wsConnected });
                }
            } else {
                this.mode = 'ai';
                this.humanConnecting = false;
                this.humanConnected = false;
                this.showToast('已切换到AI助手');
            }
        },
        
        // 发送消息
        async sendMessage() {
            const text = this.inputText.trim();
            if (!text || this.isThinking) return;
            
            this.inputText = '';
            this.canSend = false;
            
            // 添加用户消息
            const userMsg = {
                id: 'user_' + Date.now(),
                type: 'user',
                contentType: 'text',
                content: text,
                createdAt: new Date().toISOString()
            };
            this.messages.push(userMsg);
            this.scrollToBottom();
            
            // 添加AI思考动画
            this.isThinking = true;
            this.scrollToBottom();
            
            // 通过WebSocket发送
            if (this.ws && this.wsConnected) {
                this.ws.send(JSON.stringify({
                    type: 'user_message',
                    sessionId: this.sessionId,
                    userId: this.userInfo.userId,
                    message: text
                }));
                
                // 设置超时
                setTimeout(() => {
                    if (this.isThinking) {
                        this.isThinking = false;
                        const errorMsg = {
                            id: 'ai_' + Date.now(),
                            type: 'ai',
                            contentType: 'text',
                            content: '抱歉，服务响应超时，请稍后再试。',
                            createdAt: new Date().toISOString()
                        };
                        this.messages.push(errorMsg);
                        this.scrollToBottom();
                    }
                }, 30000);
            } else {
                // WebSocket未连接
                // 如果正在等待人工客服，不使用本地AI回复
                if (this.mode === 'human' && this.humanConnecting) {
                    this.isThinking = false;
                    return;
                }
                // 正常降级到本地回复
                this.handleLocalResponse(text);
            }
        },
        
        // 处理本地回复（降级方案）
        handleLocalResponse(question) {
            const response = this.generateLocalResponse(question);
            this.isThinking = false;
            
            const aiMsg = {
                id: 'ai_' + Date.now(),
                type: 'ai',
                contentType: 'text',
                content: response.content,
                quickReplies: response.quickReplies,
                createdAt: new Date().toISOString()
            };
            
            this.messages.push(aiMsg);
            this.scrollToBottom();
        },
        
        // 本地生成回复
        generateLocalResponse(question) {
            const q = question.toLowerCase();
            
            if (q.includes('订单') || q.includes('查询') || q.includes('物流')) {
                return {
                    content: '好的，我来帮您查询订单。请稍等...\n\n📦 为您找到最近一笔订单：\n订单号：DD202406080001\n状态：配送中\n快递：顺丰速运\n\n如有其他问题，请随时告诉我！',
                    quickReplies: ['查看订单详情', '取消订单', '退款申请']
                };
            }
            
            if (q.includes('优惠') || q.includes('活动') || q.includes('折扣')) {
                return {
                    content: '🎉 当前优惠活动：\n\n1️⃣ 新用户首单立减20元\n2️⃣ 满99元包邮\n3️⃣ 会员专享8折优惠券\n\n点击领取优惠券，开始购物吧！',
                    quickReplies: ['查看更多优惠', '领取优惠券', '查看我的优惠券']
                };
            }
            
            if (q.includes('退款') || q.includes('退货')) {
                return {
                    content: '📋 退款退货说明：\n\n• 收到商品7天内可申请退货\n• 15天内可申请换货\n• 退款1-3个工作日到账\n\n申请路径：我的订单 → 申请退款',
                    quickReplies: ['联系人工客服', '查看退款进度']
                };
            }
            
            if (q.includes('人工') || q.includes('客服')) {
                return {
                    content: '🧑‍💻 正在为您连接人工客服，请稍候...\n\n为提高服务效率，请描述您的问题。',
                    quickReplies: ['订单问题', '商品咨询', '投诉建议']
                };
            }
            
            if (q.includes('商品') || q.includes('推荐')) {
                return {
                    content: '🛍️ 为您推荐热门商品：\n\n✨ 2024新款简约时尚双肩包\n   现价¥89（原价¥199）\n\n是否需要了解更多商品？',
                    quickReplies: ['查看更多商品', '联系人工客服']
                };
            }
            
            if (q.includes('会员') || q.includes('积分')) {
                return {
                    content: '👑 会员权益说明：\n\n• 消费1元 = 1积分\n• 100积分可抵扣1元\n• 会员等级越高折扣越大\n\n您当前是银卡会员！',
                    quickReplies: ['查看会员等级', '积分兑换']
                };
            }
            
            return {
                content: '感谢您的提问！😊\n\n我是您的智能客服助手，可以帮您：\n\n📦 查询订单状态\n💰 了解优惠活动\n🔄 申请退款退货\n\n请告诉我您想了解什么？',
                quickReplies: ['查看我的订单', '优惠活动', '联系人工客服']
            };
        },
        
        // 发送快捷回复
        sendQuickReply(text) {
            this.inputText = text;
            this.sendMessage();
        },
        
        // 打开商品详情
        openGoods(goodsId) {
            if (AppBridge.isInApp || AppBridge.isInIframe) {
                AppBridge.openGoodsDetail(goodsId);
            } else {
                this.showToast('商品ID: ' + goodsId);
            }
        },

        // 打开订单详情
        openOrder(orderId) {
            if (AppBridge.isInApp || AppBridge.isInIframe) {
                AppBridge.openOrderDetail(orderId);
            } else {
                this.showToast('订单ID: ' + orderId);
            }
        },

        // 上传图片并发送
        async sendImage() {
            try {
                const result = await AppBridge.uploadImage();
                if (result && result.imageUrl) {
                    // 添加图片消息到聊天
                    const imgMsg = {
                        id: 'user_img_' + Date.now(),
                        type: 'user',
                        contentType: 'image',
                        content: '[图片]',
                        imageUrl: result.imageUrl,
                        createdAt: new Date().toISOString()
                    };
                    this.messages.push(imgMsg);
                    this.scrollToBottom();
                    this.showToast('图片已发送');
                }
            } catch (e) {
                this.showToast('图片上传失败');
            }
        },
        
        // 格式化消息
        formatMessage(content) {
            if (!content) return '';
            return content
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\n/g, '<br>');
        },
        
        // 滚动到底部
        scrollToBottom() {
            this.$nextTick(() => {
                const anchor = this.$refs.bottomAnchor;
                if (anchor) {
                    anchor.scrollIntoView({ behavior: 'smooth' });
                }
            });
        },
        
        // 切换表情选择器
        toggleEmoji(e) {
            e.stopPropagation();
            this.showEmoji = !this.showEmoji;
        },
        
        // 添加表情
        addEmoji(emoji) {
            this.inputText += emoji;
            this.showEmoji = false;
            this.$refs.inputField && this.$refs.inputField.focus();
        },
        
        // 显示提示
        showToast(message) {
            this.toast.message = message;
            this.toast.show = true;
            setTimeout(() => {
                this.toast.show = false;
            }, 2000);
        },

        // 更新系统消息
        updateSystemMessage(content) {
            for (let i = this.messages.length - 1; i >= 0; i--) {
                if (this.messages[i].type === 'system') {
                    this.messages[i].content = content;
                    this.$set(this.messages, i, this.messages[i]);
                    break;
                }
            }
        }
    }
});

// 监听来自商城的消息（兼容 iframe 模式）
window.addEventListener('message', function(event) {
    const data = event.data;
    if (!data || !data.type) return;

    // Bridge 回调消息由 AppBridge._handleCallback 处理
    if (data.action === 'callback') return;

    switch (data.type) {
        case 'updateUserInfo':
            console.log('收到用户信息更新:', data);
            break;
        case 'closeChat':
            AppBridge.close();
            break;
        case 'sendMessage':
            const app = document.querySelector('#app').__vue__;
            if (app && data.message) {
                app.currentPage = 'chat';
                app.$nextTick(() => {
                    app.inputText = data.message;
                    app.sendMessage();
                });
            }
            break;
    }
});
