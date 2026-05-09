/**
 * AI客服后端服务 (Node.js + Express + WebSocket)
 * 
 * 功能：
 * 1. 提供RESTful API接口
 * 2. WebSocket实时通信
 * 3. 调用AI模型进行智能对话
 * 4. 人工客服转接系统
 */

// 加载环境变量
try { require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') }); } catch(e) {}

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');

// ==================== 配置 ====================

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
    
    // CORS - 允许 Cloudflare Pages 前端跨域访问
    CORS_ORIGINS: process.env.CORS_ORIGINS 
        ? process.env.CORS_ORIGINS.split(',') 
        : ['*']
};

// ==================== 数据存储 ====================

// 客服账号 (生产环境请使用数据库)
const AGENTS = new Map([
    ['admin', { id: 'agent_001', username: 'admin', password: 'admin123', name: '管理员', status: 'online' }],
    ['kf001', { id: 'agent_002', username: 'kf001', password: '123456', name: '客服小美', status: 'online' }],
    ['kf002', { id: 'agent_003', username: 'kf002', password: '123456', name: '客服小丽', status: 'online' }]
]);

// 在线客服
const onlineAgents = new Map();

// 用户会话
const sessions = new Map();

// 转接中的会话
const transferQueue = [];

// 客服正在服务的会话
const agentSessions = new Map();

// WebSocket连接
let wss = null;

// ==================== 知识库 ====================

const KNOWLEDGE_BASE = [
    { question: '订单查询', keywords: ['订单', '查询', '物流', '快递', '发货'], answer: '您可以通过"我的订单"页面查看订单状态和物流信息。' },
    { question: '优惠活动', keywords: ['优惠', '活动', '折扣', '优惠券'], answer: '🎉 当前优惠：1.新用户首单减20元 2.满99包邮 3.会员8折优惠券' },
    { question: '退款退货', keywords: ['退款', '退货', '换货'], answer: '📋 7天内可退货，15天内可换货。退款1-3个工作日到账。' },
    { question: '会员权益', keywords: ['会员', '积分', '等级'], answer: '👑 消费1元=1积分，100积分抵1元。等级越高折扣越大。' },
    { question: '支付方式', keywords: ['支付', '付款', '微信', '支付宝'], answer: '💳 支持：微信支付、支付宝、银行卡、积分支付' }
];

// ==================== 系统提示词 ====================

const SYSTEM_PROMPT = `你是商城的AI智能客服助手"小美"。职责：
1. 解答商品、订单、退款等问题
2. 推荐合适商品
3. 引导转人工（遇到无法解决的问题时）

回复要求：语气友好、使用emoji、简洁明了`;

// ==================== Express应用 ====================

const app = express();
const server = http.createServer(app);

// WebSocket服务器
const { Server } = require('ws');
const wssNew = new WebSocket.Server({ server, path: '/ws' });

app.use(cors({ 
    origin: function(origin, callback) {
        // 允许无 origin 的请求（如移动端/Postman）
        if (!origin) return callback(null, true);
        if (CONFIG.CORS_ORIGINS.includes('*') || CONFIG.CORS_ORIGINS.includes(origin)) {
            return callback(null, true);
        }
        return callback(null, true); // 开发阶段允许所有
    },
    credentials: true 
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '..')));

// ==================== WebSocket处理 ====================

wssNew.on('connection', (ws, req) => {
    const clientId = uuidv4();
    ws.clientId = clientId;
    ws.isAlive = true;
    ws.userType = null; // 'agent' or 'user'
    ws.agentId = null;
    
    console.log(`[WS] 新连接: ${clientId}`);
    
    ws.on('pong', () => { ws.isAlive = true; });
    
    ws.on('message', (data) => {
        try {
            const msg = JSON.parse(data);
            console.log(`[WS] 收到消息: type=${msg.type}, sessionId=${msg.sessionId || 'N/A'}`);
            handleWebSocketMessage(ws, msg);
        } catch (e) {
            console.error('[WS] 消息解析错误:', e);
        }
    });
    
    ws.on('close', () => {
        handleDisconnect(ws);
        console.log(`[WS] 连接关闭: ${clientId}`);
    });
});

// WebSocket心跳
setInterval(() => {
    wssNew.clients.forEach((ws) => {
        if (!ws.isAlive) return ws.terminate();
        ws.isAlive = false;
        ws.ping();
    });
}, 30000);

function handleWebSocketMessage(ws, msg) {
    const { type, ...payload } = msg;
    
    switch (type) {
        case 'agent_login':
            handleAgentLogin(ws, payload);
            break;
        case 'user_connect':
            handleUserConnect(ws, payload);
            break;
        case 'user_message':
            handleUserMessage(ws, payload);
            break;
        case 'agent_message':
            handleAgentMessage(ws, payload);
            break;
        case 'transfer_request':
            handleTransferRequest(ws, payload);
            break;
        case 'accept_transfer':
            handleAcceptTransfer(ws, payload);
            break;
        case 'typing':
            handleTyping(ws, payload);
            break;
        case 'ping':
            ws.send(JSON.stringify({ type: 'pong' }));
            break;
    }
}

function handleUserConnect(ws, { sessionId, userId }) {
    ws.userType = 'user';
    ws.sessionId = sessionId;
    ws.userId = userId || 'user_' + Date.now();
    
    console.log(`[用户] ${ws.userId} 连接, sessionId: ${sessionId}`);
    
    ws.send(JSON.stringify({
        type: 'connected',
        sessionId,
        message: '连接成功'
    }));
}

function handleAgentLogin(ws, { username, password }) {
    const agent = AGENTS.get(username);
    if (!agent || agent.password !== password) {
        ws.send(JSON.stringify({ type: 'login_error', message: '用户名或密码错误' }));
        return;
    }
    
    ws.userType = 'agent';
    ws.agentId = agent.id;
    onlineAgents.set(agent.id, ws);
    
    ws.send(JSON.stringify({ 
        type: 'login_success', 
        agent: { id: agent.id, name: agent.name },
        queue: transferQueue,
        sessions: getAgentSessions(agent.id)
    }));
    
    console.log(`[客服] ${agent.name} 上线`);
    broadcastQueueUpdate();
}

function handleUserMessage(ws, { sessionId, message, userId }) {
    // 更新用户信息
    if (sessionId) ws.sessionId = sessionId;
    if (userId) ws.userId = userId;
    
    // 检查是否已分配客服
    const assignedAgent = getSessionAgent(sessionId);
    
    if (assignedAgent) {
        // 转发给客服
        const agentWs = onlineAgents.get(assignedAgent);
        if (agentWs) {
            agentWs.send(JSON.stringify({
                type: 'user_message',
                sessionId,
                userId: ws.userId,
                message,
                timestamp: Date.now()
            }));
        }
        return;
    }
    
    // AI处理
    processAIMessage(sessionId, ws.userId, message, ws);
}

async function processAIMessage(sessionId, userId, message, userWs) {
    let session = sessions.get(sessionId);
    if (!session) {
        session = {
            id: sessionId,
            userId: userId || 'anonymous',
            messages: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        sessions.set(sessionId, session);
    }
    
    session.messages.push({ role: 'user', content: message, timestamp: Date.now() });
    
    // 知识库匹配
    const knowledgeMatch = searchKnowledgeBase(message);
    let aiContent;
    
    if (knowledgeMatch) {
        aiContent = knowledgeMatch.answer;
    } else {
        try {
            aiContent = await callAI([
                { role: 'system', content: SYSTEM_PROMPT },
                ...session.messages.slice(-10)
            ]);
        } catch (e) {
            aiContent = '抱歉，服务繁忙，请稍后再试。';
        }
    }
    
    session.messages.push({ role: 'assistant', content: aiContent, timestamp: Date.now() });
    session.updatedAt = Date.now();
    
    // 发送AI回复
    userWs.send(JSON.stringify({
        type: 'ai_response',
        sessionId,
        message: aiContent,
        timestamp: Date.now()
    }));
}

async function callAI(messages) {
    const response = await axios.post(
        CONFIG.DEEPSEEK.API_URL,
        {
            model: CONFIG.DEEPSEEK.MODEL,
            messages: messages,
            stream: false,
            temperature: 0.7,
            max_tokens: 500
        },
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.DEEPSEEK.API_KEY}`
            },
            timeout: CONFIG.REQUEST_TIMEOUT
        }
    );
    return response.data.choices[0]?.message?.content || '抱歉，我现在无法回答。';
}

function handleAgentMessage(ws, { sessionId, message, clientTimestamp }) {
    const session = sessions.get(sessionId);
    if (!session) return;
    
    const timestamp = Date.now();
    
    // 存储客服消息
    session.messages.push({
        role: 'agent',
        content: message,
        agentId: ws.agentId,
        timestamp: timestamp,
        clientTimestamp: clientTimestamp
    });
    
    // 查找用户连接并发送
    const userWs = findUserBySession(sessionId);
    if (userWs) {
        userWs.send(JSON.stringify({
            type: 'agent_response',
            sessionId,
            message,
            agentName: getAgentName(ws.agentId),
            timestamp: timestamp
        }));
    }
}

function handleTransferRequest(ws, { sessionId, userId, reason }) {
    console.log(`[转接] 用户请求转人工: sessionId=${sessionId}, userId=${userId}`);
    
    // 保存用户WebSocket引用到队列中
    const queueItem = {
        sessionId,
        userId: userId || ws.userId,
        reason: reason || '用户请求人工服务',
        timestamp: Date.now(),
        status: 'waiting',
        userWs: ws // 保存WebSocket引用
    };
    
    // 避免重复加入队列
    const existingIndex = transferQueue.findIndex(item => item.sessionId === sessionId);
    if (existingIndex === -1) {
        transferQueue.push(queueItem);
    }
    
    broadcastQueueUpdate();
    
    ws.send(JSON.stringify({
        type: 'transfer_queued',
        sessionId,
        message: '已加入排队队列，请等待客服接入'
    }));
    
    console.log(`[转接] 用户已加入队列，当前队列长度: ${transferQueue.length}`);
}

function handleAcceptTransfer(ws, { sessionId }) {
    console.log(`[转接] 客服 ${getAgentName(ws.agentId)} 尝试接入会话: ${sessionId}`);
    
    // 从队列中找到该项
    const queueIndex = transferQueue.findIndex(item => item.sessionId === sessionId);
    let item = null;
    
    if (queueIndex !== -1) {
        item = transferQueue.splice(queueIndex, 1)[0];
    } else {
        // 尝试直接通过sessionId查找用户
        console.log(`[转接] 队列中未找到，尝试直接查找用户`);
    }
    
    // 分配会话给客服
    agentSessions.set(sessionId, ws.agentId);
    
    // 确保session存在
    if (!sessions.has(sessionId)) {
        sessions.set(sessionId, {
            sessionId,
            userId: item?.userId || 'user_' + sessionId.slice(-6),
            messages: [],
            createdAt: Date.now()
        });
    }
    sessions.get(sessionId).agentId = ws.agentId;
    
    // 找到用户WebSocket
    let userWs = null;
    if (item?.userWs) {
        userWs = item.userWs;
    } else {
        userWs = findUserBySession(sessionId);
    }
    
    if (userWs) {
        console.log(`[转接] 通知用户客服已接入`);
        userWs.send(JSON.stringify({
            type: 'agent_connected',
            sessionId,
            agentName: getAgentName(ws.agentId)
        }));
    } else {
        console.log(`[转接] 警告：找不到用户WebSocket`);
    }
    
    // 通知客服
    ws.send(JSON.stringify({
        type: 'transfer_accepted',
        sessionId,
        userId: item?.userId || sessions.get(sessionId)?.userId,
        history: sessions.get(sessionId)?.messages || []
    }));
    
    broadcastQueueUpdate();
    console.log(`[转接] 会话 ${sessionId} 由 ${getAgentName(ws.agentId)} 接管成功`);
}

function handleTyping(ws, { sessionId, isTyping }) {
    if (ws.userType === 'agent') {
        const userWs = findUserBySession(sessionId);
        if (userWs) {
            userWs.send(JSON.stringify({ type: 'typing', isTyping }));
        }
    } else {
        const agentId = getSessionAgent(sessionId);
        if (agentId) {
            const agentWs = onlineAgents.get(agentId);
            if (agentWs) {
                agentWs.send(JSON.stringify({ type: 'typing', isTyping }));
            }
        }
    }
}

function handleDisconnect(ws) {
    if (ws.userType === 'agent') {
        onlineAgents.delete(ws.agentId);
        // 释放该客服的所有会话
        for (const [sessionId, agentId] of agentSessions.entries()) {
            if (agentId === ws.agentId) {
                agentSessions.delete(sessionId);
                // 通知用户切换回AI
                const userWs = findUserBySession(sessionId);
                if (userWs) {
                    userWs.send(JSON.stringify({
                        type: 'agent_disconnected',
                        sessionId
                    }));
                }
            }
        }
        broadcastQueueUpdate();
        console.log(`[客服] ${getAgentName(ws.agentId)} 下线`);
    }
}

function findUserBySession(sessionId) {
    for (const client of wssNew.clients) {
        if (client.userType === 'user' && client.sessionId === sessionId) {
            return client;
        }
    }
    return null;
}

function getSessionAgent(sessionId) {
    return agentSessions.get(sessionId);
}

function getAgentName(agentId) {
    for (const agent of AGENTS.values()) {
        if (agent.id === agentId) return agent.name;
    }
    return '客服';
}

function getAgentSessions(agentId) {
    const result = [];
    for (const [sessionId, aId] of agentSessions.entries()) {
        if (aId === agentId) {
            const session = sessions.get(sessionId);
            if (session) {
                result.push({
                    sessionId,
                    userId: session.userId,
                    lastMessage: session.messages[session.messages.length - 1]?.content || '',
                    updatedAt: session.updatedAt
                });
            }
        }
    }
    return result;
}

function broadcastQueueUpdate() {
    const queueData = transferQueue.map(item => ({
        sessionId: item.sessionId,
        userId: item.userId,
        reason: item.reason,
        waitTime: Math.floor((Date.now() - item.timestamp) / 1000)
    }));
    
    for (const agent of onlineAgents.values()) {
        agent.send(JSON.stringify({ type: 'queue_update', queue: queueData }));
    }
}

function searchKnowledgeBase(query) {
    const lowerQuery = query.toLowerCase();
    for (const item of KNOWLEDGE_BASE) {
        for (const keyword of item.keywords) {
            if (lowerQuery.includes(keyword)) return item;
        }
    }
    return null;
}

// ==================== REST API ====================

// AI客服配置
app.get('/ai-chat/v1/config', (req, res) => {
    res.json({
        code: 0,
        data: {
            aiName: '小美',
            welcomeMessage: '您好，我是AI智能客服小美，很高兴为您服务！',
            quickQuestions: [
                '查看订单状态',
                '有哪些优惠活动？',
                '如何申请退款？',
                '如何联系人工客服？'
            ]
        }
    });
});

// 发送消息（HTTP降级方案，WebSocket不可用时使用）
app.post('/ai-chat/v1/chat', async (req, res) => {
    const { sessionId, message, userId } = req.body;
    if (!sessionId || !message) {
        return res.json({ code: 400, msg: '缺少必要参数' });
    }

    try {
        let session = sessions.get(sessionId);
        if (!session) {
            session = {
                id: sessionId,
                userId: userId || 'anonymous',
                messages: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            sessions.set(sessionId, session);
        }

        session.messages.push({ role: 'user', content: message, timestamp: Date.now() });

        // 知识库匹配
        const knowledgeMatch = searchKnowledgeBase(message);
        let aiContent;

        if (knowledgeMatch) {
            aiContent = knowledgeMatch.answer;
        } else {
            if (!CONFIG.DEEPSEEK.API_KEY) {
                aiContent = '抱歉，AI 服务尚未配置，请联系管理员。';
            } else {
                try {
                    aiContent = await callAI([
                        { role: 'system', content: SYSTEM_PROMPT },
                        ...session.messages.slice(-10)
                    ]);
                } catch (e) {
                    aiContent = '抱歉，服务繁忙，请稍后再试。';
                }
            }
        }

        session.messages.push({ role: 'assistant', content: aiContent, timestamp: Date.now() });
        session.updatedAt = Date.now();

        res.json({
            code: 0,
            data: {
                sessionId,
                message: aiContent,
                timestamp: Date.now()
            }
        });
    } catch (error) {
        console.error('发送消息失败:', error);
        res.json({ code: 500, msg: '服务内部错误' });
    }
});

// 创建会话
app.post('/ai-chat/v1/session', (req, res) => {
    const { userId } = req.body;
    const sessionId = 'session_' + uuidv4();

    sessions.set(sessionId, {
        id: sessionId,
        userId: userId || 'anonymous',
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
    });

    res.json({
        code: 0,
        data: {
            sessionId,
            createdAt: Date.now()
        }
    });
});

// 获取历史消息
app.get('/ai-chat/v1/history', (req, res) => {
    const { sessionId, page = 1, pageSize = 20 } = req.query;
    if (!sessionId) {
        return res.json({ code: 400, msg: '缺少 sessionId' });
    }

    const session = sessions.get(sessionId);
    if (!session) {
        return res.json({ code: 0, data: { messages: [], hasMore: false } });
    }

    const start = Math.max(0, session.messages.length - page * pageSize);
    const end = session.messages.length - (page - 1) * pageSize;
    const messages = session.messages.slice(Math.max(0, start), Math.max(0, end));

    res.json({
        code: 0,
        data: {
            messages,
            hasMore: start > 0,
            total: session.messages.length
        }
    });
});

// 转人工客服（HTTP降级）
app.post('/ai-chat/v1/transfer', (req, res) => {
    const { sessionId, reason } = req.body;
    // 将请求加入转接队列
    const existingIndex = transferQueue.findIndex(item => item.sessionId === sessionId);
    if (existingIndex === -1) {
        transferQueue.push({
            sessionId,
            userId: req.body.userId || 'anonymous',
            reason: reason || '用户请求人工服务',
            timestamp: Date.now(),
            status: 'waiting'
        });
    }
    broadcastQueueUpdate();
    res.json({ code: 0, data: { message: '已加入排队队列，请等待客服接入' } });
});

// 客服登录
app.post('/api/agent/login', (req, res) => {
    const { username, password } = req.body;
    const agent = AGENTS.get(username);
    
    if (!agent || agent.password !== password) {
        return res.json({ code: 401, msg: '用户名或密码错误' });
    }
    
    res.json({
        code: 0,
        data: {
            token: uuidv4(),
            agent: { id: agent.id, name: agent.name }
        }
    });
});

// 获取排队队列
app.get('/api/queue', (req, res) => {
    res.json({
        code: 0,
        data: transferQueue.map(item => ({
            sessionId: item.sessionId,
            userId: item.userId,
            reason: item.reason,
            waitTime: Math.floor((Date.now() - item.timestamp) / 1000)
        }))
    });
});

// 获取在线客服
app.get('/api/agents', (req, res) => {
    const agents = [];
    for (const [id, ws] of onlineAgents) {
        const agent = [...AGENTS.values()].find(a => a.id === id);
        if (agent) {
            agents.push({
                id: agent.id,
                name: agent.name,
                sessionCount: [...agentSessions.values()].filter(a => a === id).length
            });
        }
    }
    res.json({ code: 0, data: agents });
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        wsClients: wssNew.clients.size,
        onlineAgents: onlineAgents.size,
        queueLength: transferQueue.length
    });
});

// ==================== 启动 ====================

server.listen(CONFIG.PORT, () => {
    const keyStatus = CONFIG.DEEPSEEK.API_KEY ? '✅ 已配置' : '❌ 未配置（请设置环境变量 DEEPSEEK_API_KEY）';
    console.log(`
╔══════════════════════════════════════════════════════════╗
║           AI智能客服系统 v2.0 - 已启动                   ║
╠══════════════════════════════════════════════════════════╣
║  服务地址: http://localhost:${CONFIG.PORT}                        ║
║  WebSocket: ws://localhost:${CONFIG.PORT}/ws                   ║
║  AI Key: ${keyStatus}                          
║                                                           ║
║  客服账号:                                                ║
║    admin / admin123                                       ║
║    kf001 / 123456                                         ║
║    kf002 / 123456                                         ║
╚══════════════════════════════════════════════════════════╝
    `);
});
