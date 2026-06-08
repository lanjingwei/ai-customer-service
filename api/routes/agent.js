/**
 * 客服公开路由
 */
const express = require('express');
const jwt = require('jsonwebtoken');
const { dbHelper } = require('../db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { transferQueue, onlineAgents, agentSessions } = require('../state');

const router = express.Router();

// 客服登录 (HTTP, 返回 JWT Token)
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await dbHelper.verifyUser(username, password);
        
        if (!user) {
            return res.json({ code: 401, msg: '用户名或密码错误' });
        }
        
        // 生成 JWT Token
        const token = jwt.sign(
            { id: user.id, username: user.username, name: user.name, role: user.role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.json({
            code: 0,
            data: {
                token,
                agent: { id: user.id, name: user.name, role: user.role }
            }
        });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// 获取排队队列
router.get('/queue', (req, res) => {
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
router.get('/agents', async (req, res) => {
    try {
        const agents = [];
        const users = await dbHelper.getAllUsers();
        for (const [id, ws] of onlineAgents) {
            const agent = users.find(a => a.id === id);
            if (agent) {
                agents.push({
                    id: agent.id,
                    name: agent.name,
                    sessionCount: [...agentSessions.values()].filter(a => a === id).length
                });
            }
        }
        res.json({ code: 0, data: agents });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

module.exports = router;
