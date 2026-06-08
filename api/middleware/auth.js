/**
 * JWT 鉴权中间件模块
 * 提供 requireAuth (登录校验) 和 requireAdmin (管理员权限) 中间件
 */

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

/**
 * 登录鉴权中间件 — 验证 Bearer Token
 */
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ code: 401, msg: '未登录或 Token 无效' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (e) {
        return res.status(401).json({ code: 401, msg: 'Token 已过期，请重新登录' });
    }
}

/**
 * 管理员权限中间件 — 必须在 requireAuth 后使用
 */
function requireAdmin(req, res, next) {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'manager' || req.user.role === 'supervisor')) {
        next();
    } else {
        return res.status(403).json({ code: 403, msg: '权限不足，需要管理员或主管权限' });
    }
}

module.exports = { requireAuth, requireAdmin };
