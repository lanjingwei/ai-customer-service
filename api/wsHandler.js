/**
 * WebSocket 处理模块
 * 包含所有 WS 消息处理器和辅助函数
 */

const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { dbHelper } = require('./db');
const { CONFIG, JWT_SECRET, JWT_EXPIRES_IN, SYSTEM_PROMPT } = require('./config');
const { AGENTS, onlineAgents, sessions, transferQueue, agentSessions } = require('./state');

// WebSocket 服务器引用，由 server.js 注入
let wssRef = null;

function setWss(wss) {
    wssRef = wss;
}

// ==================== 消息路由 ====================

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
        case 'end_session':
            handleEndSession(ws, payload);
            break;
        case 'ping':
            ws.send(JSON.stringify({ type: 'pong' }));
            break;
    }
}

// ==================== 用户连接 ====================

async function handleUserConnect(ws, { sessionId, userId }) {
    ws.userType = 'user';
    ws.sessionId = sessionId;
    ws.userId = userId || 'user_' + Date.now();
    
    console.log(`[用户] ${ws.userId} 连接, sessionId: ${sessionId}`);
    
    try {
        const sessionInfo = await dbHelper.getOrCreateSession(sessionId, ws.userId);
        const history = await dbHelper.getSessionMessages(sessionId);
        
        let session = sessions.get(sessionId);
        if (!session) {
            session = {
                id: sessionId,
                userId: ws.userId,
                messages: history.map(m => ({ role: m.role, content: m.content, timestamp: m.timestamp })),
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            sessions.set(sessionId, session);
        } else {
            session.messages = history.map(m => ({ role: m.role, content: m.content, timestamp: m.timestamp }));
        }

        ws.send(JSON.stringify({
            type: 'connected',
            sessionId,
            message: '连接成功',
            history: history
        }));
    } catch (e) {
        console.error('[DB] 加载用户会话错误:', e);
    }
}

// ==================== 客服登录 ====================

async function handleAgentLogin(ws, { username, password, token }) {
    try {
        let user = null;

        if (token) {
            try {
                const decoded = jwt.verify(token, JWT_SECRET);
                user = await dbHelper.getUser(decoded.id);
                if (user) {
                    user.role = decoded.role;
                }
            } catch (e) {
                ws.send(JSON.stringify({ type: 'login_error', message: 'Token 已过期，请重新登录' }));
                return;
            }
        } else if (username && password) {
            user = await dbHelper.verifyUser(username, password);
        }

        if (!user) {
            ws.send(JSON.stringify({ type: 'login_error', message: '用户名或密码错误' }));
            return;
        }

        ws.userType = 'agent';
        ws.agentId = user.id;
        ws.agentName = user.name;
        ws.isAuthenticated = true;
        onlineAgents.set(user.id, ws);
        
        const wsToken = jwt.sign(
            { id: user.id, username: user.username, name: user.name, role: user.role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        ws.send(JSON.stringify({ 
            type: 'login_success', 
            agent: { id: user.id, name: user.name, role: user.role },
            token: wsToken,
            queue: transferQueue,
            sessions: getAgentSessions(user.id)
        }));
        
        console.log(`[客服] ${user.name} 上线`);
        broadcastQueueUpdate();
    } catch (e) {
        console.error('[DB] 登录异常:', e);
        ws.send(JSON.stringify({ type: 'login_error', message: '服务器内部错误' }));
    }
}

// ==================== 用户消息 ====================

async function handleUserMessage(ws, { sessionId, message, userId }) {
    if (sessionId) ws.sessionId = sessionId;
    if (userId) ws.userId = userId;
    
    try {
        await dbHelper.getOrCreateSession(sessionId, ws.userId || 'anonymous');
        await dbHelper.addMessage(sessionId, 'visitor', ws.userId, message);
        await dbHelper.updateSessionStatus(sessionId, 'ai_serving');
        
        let session = sessions.get(sessionId);
        if (!session) {
            session = {
                id: sessionId,
                userId: ws.userId || 'anonymous',
                messages: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            sessions.set(sessionId, session);
        }
        session.messages.push({ role: 'user', content: message, timestamp: Date.now() });
        session.updatedAt = Date.now();
        
        const assignedAgent = getSessionAgent(sessionId);
        
        if (assignedAgent) {
            await dbHelper.updateSessionStatus(sessionId, 'agent_serving', assignedAgent);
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
        
        await processAIMessage(sessionId, ws.userId, message, ws);
    } catch (e) {
        console.error('[DB] 处理用户消息失败:', e);
    }
}

// ==================== AI 处理 ====================

async function processAIMessage(sessionId, userId, message, userWs) {
    let session = sessions.get(sessionId);
    if (!session) return;
    
    const knowledgeMatch = await dbHelper.searchKnowledge(message);
    let aiContent;
    
    if (knowledgeMatch) {
        aiContent = knowledgeMatch.answer;
    } else {
        try {
            const systemPrompt = await dbHelper.getSystemPrompt() || SYSTEM_PROMPT;
            aiContent = await callAI([
                { role: 'system', content: systemPrompt },
                ...session.messages.slice(-10).map(m => ({ 
                    role: m.role === 'agent' ? 'assistant' : m.role, 
                    content: String(m.content) 
                }))
            ]);
        } catch (e) {
            console.error('[AI] DeepSeek API Error:', e.message || e);
            aiContent = '抱歉，服务繁忙，请稍后再试。';
        }
    }
    
    session.messages.push({ role: 'assistant', content: aiContent, timestamp: Date.now() });
    session.updatedAt = Date.now();
    
    try {
        await dbHelper.addMessage(sessionId, 'ai', 'ai_assistant', aiContent);
    } catch (e) {
        console.error('[DB] 保存AI回复失败:', e);
    }
    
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
            max_tokens: 800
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

// ==================== 客服消息 ====================

async function handleAgentMessage(ws, { sessionId, message, clientTimestamp }) {
    if (!ws.isAuthenticated || ws.userType !== 'agent') {
        ws.send(JSON.stringify({ type: 'error', message: '未认证，请先登录' }));
        return;
    }
    
    let session = sessions.get(sessionId);
    if (!session) {
        session = {
            id: sessionId,
            userId: 'user_' + sessionId.slice(-6),
            messages: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        sessions.set(sessionId, session);
    }
    
    const timestamp = Date.now();
    
    session.messages.push({
        role: 'agent',
        content: message,
        agentId: ws.agentId,
        timestamp: timestamp,
        clientTimestamp: clientTimestamp
    });

    try {
        await dbHelper.addMessage(sessionId, 'agent', ws.agentId, message);
    } catch (e) {
        console.error('[DB] 保存客服消息失败:', e);
    }
    
    const userWs = findUserBySession(sessionId);
    if (userWs) {
        userWs.send(JSON.stringify({
            type: 'agent_response',
            sessionId,
            message,
            agentName: ws.agentName || '客服',
            timestamp: timestamp
        }));
    }
}

// ==================== 转接系统 ====================

function handleTransferRequest(ws, { sessionId, userId, reason }) {
    console.log(`[转接] 用户请求转人工: sessionId=${sessionId}, userId=${userId}`);
    
    const queueItem = {
        sessionId,
        userId: userId || ws.userId,
        reason: reason || '用户请求人工服务',
        timestamp: Date.now(),
        status: 'waiting',
        userWs: ws
    };
    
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
    
    const queueIndex = transferQueue.findIndex(item => item.sessionId === sessionId);
    let item = null;
    
    if (queueIndex !== -1) {
        item = transferQueue.splice(queueIndex, 1)[0];
    } else {
        console.log(`[转接] 队列中未找到，尝试直接查找用户`);
    }
    
    agentSessions.set(sessionId, ws.agentId);
    
    if (!sessions.has(sessionId)) {
        sessions.set(sessionId, {
            sessionId,
            userId: item?.userId || 'user_' + sessionId.slice(-6),
            messages: [],
            createdAt: Date.now()
        });
    }
    sessions.get(sessionId).agentId = ws.agentId;
    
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
    
    ws.send(JSON.stringify({
        type: 'transfer_accepted',
        sessionId,
        userId: item?.userId || sessions.get(sessionId)?.userId,
        history: sessions.get(sessionId)?.messages || []
    }));
    
    broadcastQueueUpdate();
    console.log(`[转接] 会话 ${sessionId} 由 ${getAgentName(ws.agentId)} 接管成功`);
}

function handleEndSession(ws, { sessionId }) {
    console.log(`[转接] 用户主动结束人工服务/取消排队: sessionId=${sessionId}`);
    
    const queueIndex = transferQueue.findIndex(item => item.sessionId === sessionId);
    if (queueIndex !== -1) {
        transferQueue.splice(queueIndex, 1);
        broadcastQueueUpdate();
    }
    
    const agentId = agentSessions.get(sessionId);
    if (agentId) {
        agentSessions.delete(sessionId);
        const agentWs = onlineAgents.get(agentId);
        if (agentWs) {
            agentWs.send(JSON.stringify({
                type: 'session_ended',
                sessionId,
                message: '用户已切换回AI助手'
            }));
        }
    }

    dbHelper.updateSessionStatus(sessionId, 'closed', null).catch(e => {
        console.error('[DB] 更新会话状态失败:', e);
    });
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
        for (const [sessionId, agentId] of agentSessions.entries()) {
            if (agentId === ws.agentId) {
                agentSessions.delete(sessionId);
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

// ==================== 辅助函数 ====================

function findUserBySession(sessionId) {
    if (!wssRef) return null;
    for (const client of wssRef.clients) {
        if (client.userType === 'user' && client.sessionId === sessionId) {
            return client;
        }
    }
    for (const client of wssRef.clients) {
        if (client.sessionId === sessionId) {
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

module.exports = {
    setWss,
    handleWebSocketMessage,
    handleDisconnect,
    broadcastQueueUpdate
};
