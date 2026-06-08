/**
 * 管理后台路由
 * 所有路由受 JWT 鉴权保护
 */
const express = require('express');
const { dbHelper } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const logger = require('../utils/logger');
const { Parser } = require('json2csv');

const router = express.Router();

// 应用全局鉴权中间件
router.use(requireAuth);

// ==================== 仪表盘 (Dashboard) ====================

router.get('/dashboard', async (req, res) => {
    try {
        const range = req.query.range || 'all';
        const stats = await dbHelper.getDashboardStats(range);
        res.json({ code: 0, data: stats });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.get('/dashboard/trend', async (req, res) => {
    try {
        const trend = await dbHelper.getDailySessionTrend();
        res.json({ code: 0, data: trend });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 账号管理 (需管理员) ====================

router.get('/users', requireAdmin, async (req, res) => {
    try {
        const users = await dbHelper.getAllUsers();
        // 附加在线状态
        const onlineIds = require('../state').getOnlineAgentIds();
        const usersWithStatus = users.map(u => ({
            ...u,
            isOnline: onlineIds.includes(u.id)
        }));
        res.json({ code: 0, data: usersWithStatus });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/users', requireAdmin, async (req, res) => {
    try {
        const { username, password, name, role } = req.body;
        if (!username || !password) return res.json({ code: 400, msg: '缺少必填字段' });
        await dbHelper.createUser(username, password, name || username, role || 'agent');
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'CREATE_USER', username, { role }, req.ip);
        res.json({ code: 0, msg: '添加成功' });
    } catch (e) {
        logger.error(e.message);
        res.json({ code: 500, msg: e.message });
    }
});

router.put('/users/:id', requireAdmin, async (req, res) => {
    try {
        await dbHelper.updateUser(req.params.id, req.body);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'UPDATE_USER', req.params.id, req.body, req.ip);
        res.json({ code: 0, msg: '更新成功' });
    } catch (e) {
        logger.error(e.message);
        res.json({ code: 500, msg: e.message });
    }
});

router.delete('/users/:id', requireAdmin, async (req, res) => {
    try {
        await dbHelper.deleteUser(req.params.id);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'DELETE_USER', req.params.id, {}, req.ip);
        res.json({ code: 0, msg: '删除成功' });
    } catch (e) {
        logger.error(e.message);
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 历史会话查询 ====================

router.get('/sessions', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const data = await dbHelper.getAllSessions(page, limit);
        res.json({ code: 0, data });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.get('/sessions/:id/messages', async (req, res) => {
    try {
        const messages = await dbHelper.getSessionMessages(req.params.id);
        res.json({ code: 0, data: messages });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 知识库管理 ====================

router.get('/knowledge', async (req, res) => {
    try {
        const data = await dbHelper.getAllKnowledge();
        res.json({ code: 0, data });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/knowledge', async (req, res) => {
    try {
        const { question, keywords, tags, answer } = req.body;
        if (!question || !keywords || !answer) return res.json({ code: 400, msg: '缺少必填字段' });
        await dbHelper.createKnowledge(question, keywords, answer, tags || '');
        res.json({ code: 0, msg: '添加成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.put('/knowledge/:id', async (req, res) => {
    try {
        await dbHelper.updateKnowledge(req.params.id, req.body);
        res.json({ code: 0, msg: '更新成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.delete('/knowledge/:id', async (req, res) => {
    try {
        await dbHelper.deleteKnowledge(req.params.id);
        res.json({ code: 0, msg: '删除成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 快捷回复管理 ====================

router.get('/quick-replies', async (req, res) => {
    try {
        const data = await dbHelper.getAllQuickReplies();
        res.json({ code: 0, data });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/quick-replies', async (req, res) => {
    try {
        const { title, content, category } = req.body;
        if (!title || !content) return res.json({ code: 400, msg: '缺少必填字段' });
        await dbHelper.createQuickReply(title, content, category || '通用');
        res.json({ code: 0, msg: '添加成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.put('/quick-replies/:id', async (req, res) => {
    try {
        await dbHelper.updateQuickReply(req.params.id, req.body);
        res.json({ code: 0, msg: '更新成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.delete('/quick-replies/:id', async (req, res) => {
    try {
        await dbHelper.deleteQuickReply(req.params.id);
        res.json({ code: 0, msg: '删除成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/quick-replies/:id/use', async (req, res) => {
    try {
        await dbHelper.incrementQuickReplyUseCount(req.params.id);
        res.json({ code: 0, msg: '使用次数增加成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 系统设置管理 ====================

router.get('/settings/system-prompt', async (req, res) => {
    try {
        const prompt = await dbHelper.getSystemPrompt();
        res.json({ code: 0, data: prompt });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.put('/settings/system-prompt', requireAdmin, async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) return res.json({ code: 400, msg: 'Prompt不能为空' });
        await dbHelper.updateSystemPrompt(prompt);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'UPDATE_PROMPT', 'system_prompt', {}, req.ip);
        res.json({ code: 0, msg: '更新成功' });
    } catch (e) {
        logger.error(e.message);
        res.json({ code: 500, msg: e.message });
    }
});

router.get('/settings', async (req, res) => {
    try {
        const settings = await dbHelper.getAllSettings();
        res.json({ code: 0, data: settings });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.put('/settings/:key', requireAdmin, async (req, res) => {
    try {
        const { key } = req.params;
        const { value } = req.body;
        if (value === undefined) return res.json({ code: 400, msg: '缺少 value 参数' });
        await dbHelper.updateSetting(key, value);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'UPDATE_SETTING', key, { value }, req.ip);
        res.json({ code: 0, msg: '更新成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/settings/batch', requireAdmin, async (req, res) => {
    try {
        const settings = req.body;
        if (!settings || typeof settings !== 'object') return res.json({ code: 400, msg: '缺少参数' });
        for (const [key, value] of Object.entries(settings)) {
            await dbHelper.updateSetting(key, String(value));
        }
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'BATCH_UPDATE_SETTINGS', 'multi', settings, req.ip);
        res.json({ code: 0, msg: '批量更新成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 审计日志查询 ====================
router.get('/audit-logs', requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const data = await dbHelper.getAuditLogs(page, limit);
        res.json({ code: 0, data });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 批量操作 ====================

// 批量更新用户状态
router.post('/users/batch-status', requireAdmin, async (req, res) => {
    try {
        const { ids, status } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) return res.json({ code: 400, msg: '请选择要操作的用户' });
        if (!['online', 'offline'].includes(status)) return res.json({ code: 400, msg: '状态值无效' });
        await dbHelper.batchUpdateUserStatus(ids, status);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'BATCH_UPDATE_USER_STATUS', `ids:${ids.join(',')}`, { ids, status }, req.ip);
        res.json({ code: 0, msg: '批量更新成功' });
    } catch (e) {
        logger.error(e.message);
        res.json({ code: 500, msg: e.message });
    }
});

// 批量删除用户
router.post('/users/batch-delete', requireAdmin, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) return res.json({ code: 400, msg: '请选择要删除的用户' });
        // 防止删除自己
        if (ids.includes(req.user.id)) return res.json({ code: 400, msg: '不能删除当前登录账号' });
        await dbHelper.batchDeleteUsers(ids);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'BATCH_DELETE_USER', `ids:${ids.join(',')}`, { ids }, req.ip);
        res.json({ code: 0, msg: '批量删除成功' });
    } catch (e) {
        logger.error(e.message);
        res.json({ code: 500, msg: e.message });
    }
});

// 客服工作统计
router.get('/agent-stats', requireAdmin, async (req, res) => {
    try {
        const stats = await dbHelper.getAgentStats();
        res.json({ code: 0, data: stats });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// 知识库分类管理
router.get('/knowledge-categories', requireAdmin, async (req, res) => {
    try {
        const cats = await dbHelper.getKnowledgeCategories();
        res.json({ code: 0, data: cats });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/knowledge-categories', requireAdmin, async (req, res) => {
    try {
        const { name, sort_order } = req.body;
        if (!name) return res.json({ code: 400, msg: '分类名称不能为空' });
        const id = await dbHelper.createKnowledgeCategory(name, sort_order || 0);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'CREATE_KB_CATEGORY', name, {}, req.ip);
        res.json({ code: 0, msg: '添加成功', data: { id } });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.delete('/knowledge-categories/:id', requireAdmin, async (req, res) => {
    try {
        await dbHelper.deleteKnowledgeCategory(req.params.id);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'DELETE_KB_CATEGORY', req.params.id, {}, req.ip);
        res.json({ code: 0, msg: '删除成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// 批量知识库操作
router.post('/knowledge/batch-enable', requireAdmin, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) return res.json({ code: 400, msg: '请选择要启用的词条' });
        await dbHelper.batchUpdateKnowledgeStatus(ids, true);
        res.json({ code: 0, msg: '批量启用成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/knowledge/batch-disable', requireAdmin, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) return res.json({ code: 400, msg: '请选择要禁用的词条' });
        await dbHelper.batchUpdateKnowledgeStatus(ids, false);
        res.json({ code: 0, msg: '批量禁用成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

router.post('/knowledge/batch-delete', requireAdmin, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) return res.json({ code: 400, msg: '请选择要删除的词条' });
        await dbHelper.batchDeleteKnowledge(ids);
        await dbHelper.addAuditLog(req.user.id, req.user.username, 'BATCH_DELETE_KB', `ids:${ids.join(',')}`, { ids }, req.ip);
        res.json({ code: 0, msg: '批量删除成功' });
    } catch (e) {
        res.json({ code: 500, msg: e.message });
    }
});

// ==================== 数据导出报表 ====================
router.get('/export/sessions', requireAdmin, async (req, res) => {
    try {
        const data = await dbHelper.getAllSessions(1, 10000); // 导出最近1万条
        const sessions = data.sessions || [];
        const fields = ['id', 'visitor_id', 'status', 'agent_name', 'last_message', 'created_at', 'updated_at'];
        const json2csvParser = new Parser({ fields });
        const csv = json2csvParser.parse(sessions);
        res.header('Content-Type', 'text/csv');
        res.attachment('sessions.csv');
        return res.send(csv);
    } catch (e) {
        logger.error('Export error: ' + e.message);
        res.status(500).send('导出失败');
    }
});

module.exports = router;
