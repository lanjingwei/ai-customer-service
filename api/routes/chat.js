/**
 * 用户聊天及配置路由
 */
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbHelper } = require('../db');
const { CONFIG, SYSTEM_PROMPT } = require('../config');
const { sessions, transferQueue, onlineAgents } = require('../state');
const { broadcastQueueUpdate } = require('../wsHandler');
const axios = require('axios');

const router = express.Router();

// AI客服配置
router.get('/config', (req, res) => {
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
router.post('/chat', async (req, res) => {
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

        const knowledgeMatch = await dbHelper.searchKnowledge(message);
        let aiContent;

        if (knowledgeMatch) {
            aiContent = knowledgeMatch.answer;
        } else {
            if (!CONFIG.DEEPSEEK.API_KEY) {
                aiContent = '抱歉，AI 服务尚未配置，请联系管理员。';
            } else {
                try {
                    const systemPrompt = await dbHelper.getSystemPrompt() || SYSTEM_PROMPT;
                    const response = await axios.post(
                        CONFIG.DEEPSEEK.API_URL,
                        {
                            model: CONFIG.DEEPSEEK.MODEL,
                            messages: [
                                { role: 'system', content: systemPrompt },
                                ...session.messages.slice(-10)
                            ],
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
                    aiContent = response.data.choices[0]?.message?.content || '抱歉，我现在无法回答。';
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
router.post('/session', (req, res) => {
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
router.get('/history', (req, res) => {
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
router.post('/transfer', (req, res) => {
    const { sessionId, reason } = req.body;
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

// 上报用户行为（用于数据统计和监控）
router.post('/report', (req, res) => {
    const { sessionId, action, ...extra } = req.body;
    console.log(`[上报] sessionId=${sessionId}, action=${action}`, extra);
    res.json({ code: 0, data: { received: true } });
});

// 获取客服状态
router.get('/status', (req, res) => {
    res.json({
        code: 0,
        data: {
            ai: 'online',
            human: onlineAgents.size > 0 ? 'online' : 'offline',
            onlineAgentCount: onlineAgents.size,
            queueLength: transferQueue.length
        }
    });
});

// 评价接口
router.post('/rate', async (req, res) => {
    try {
        const { sessionId, rating, comment } = req.body;
        if (!sessionId || !rating) {
            return res.json({ code: 400, msg: '缺少必要参数' });
        }
        await dbHelper.saveRating(sessionId, rating, comment || '');
        res.json({ code: 0, data: { received: true } });
    } catch (e) {
        console.error('[评价失败]', e);
        res.json({ code: 500, msg: '服务内部错误' });
    }
});

module.exports = router;
