/**
 * AI客服后端服务 (Node.js + Express + WebSocket)
 * 
 * 重构版：按职责拆分为多个模块
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

const { CONFIG } = require('./config');
const { initDB } = require('./db');
const { setWss, handleWebSocketMessage, handleDisconnect } = require('./wsHandler');
const logger = require('./utils/logger');

// 导入路由
const adminRoutes = require('./routes/admin');
const chatRoutes = require('./routes/chat');
const agentRoutes = require('./routes/agent');

const app = express();
app.set('trust proxy', 1); // Trust the first proxy (Railway load balancer)
const server = http.createServer(app);

// WebSocket服务器
const wssNew = new WebSocket.Server({ server, path: '/ws' });
setWss(wssNew);

app.use(cors({
    origin: function(origin, callback) {
        if (!origin) return callback(null, true);
        if (process.env.NODE_ENV !== 'production') return callback(null, true);
        if (CONFIG.CORS_ORIGINS.length > 0) {
            if (CONFIG.CORS_ORIGINS.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error('CORS: 不允许的来源 ' + origin));
        }
        callback(null, true);
    },
    credentials: true
}));
app.use(express.json());

// 请求日志
const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat, {
    stream: {
        write: (message) => logger.info(message.trim())
    }
}));

// 速率限制: 防御 CC 攻击和滥用
const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1分钟
    max: 100, // 每IP每分钟最多100个请求
    message: { code: 429, msg: '请求频率过高，请稍后再试' }
});
app.use('/api/', apiLimiter);
app.use('/ai-chat/', apiLimiter);

// 静态文件服务 - 新版前端 (frontend-v3 构建产物)
const frontendDist = path.join(__dirname, '..', 'frontend-v3', 'dist');
app.use(express.static(frontendDist));

// 客服工作台 (admin.html) 仍从项目根目录提供
app.get('/admin.html', (req, res) => {
    const adminPath = path.join(__dirname, '..', 'admin.html');
    res.sendFile(adminPath);
});

// ==================== WebSocket处理 ====================
const { v4: uuidv4 } = require('uuid');

wssNew.on('connection', (ws, req) => {
    const clientId = uuidv4();
    ws.clientId = clientId;
    ws.isAlive = true;
    ws.userType = null;
    ws.agentId = null;
    ws.isAuthenticated = false;
    
    logger.info(`[WS] 新连接: ${clientId}`);
    
    ws.on('pong', () => { ws.isAlive = true; });
    
    ws.on('message', (data) => {
        try {
            const msg = JSON.parse(data);
            logger.info(`[WS] 收到消息: type=${msg.type}, sessionId=${msg.sessionId || 'N/A'}`);
            handleWebSocketMessage(ws, msg);
        } catch (e) {
            logger.error('[WS] 消息解析错误:', e);
        }
    });
    
    ws.on('close', () => {
        handleDisconnect(ws);
        logger.info(`[WS] 连接关闭: ${clientId}`);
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

// ==================== 注册 REST API 路由 ====================
app.use('/ai-chat/v1', chatRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/admin', adminRoutes);

// 健康检查
app.get('/health', (req, res) => {
    const { onlineAgents, transferQueue } = require('./state');
    res.json({
        status: 'ok',
        wsClients: wssNew.clients.size,
        onlineAgents: onlineAgents.size,
        queueLength: transferQueue.length
    });
});

// SPA Fallback - Vue Router history 模式支持
// 所有未匹配的 GET 请求返回 index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
});

// ==================== 启动 ====================
initDB().then(() => {
    server.listen(CONFIG.PORT, () => {
        const keyStatus = CONFIG.DEEPSEEK.API_KEY ? '✅ 已配置' : '❌ 未配置（请设置环境变量 DEEPSEEK_API_KEY）';
        logger.info(`
╔══════════════════════════════════════════════════════════╗
║           AI智能客服系统 v2.0 - 已启动                   ║
╠══════════════════════════════════════════════════════════╣
║  服务地址: http://localhost:${CONFIG.PORT}                        ║
║  WebSocket: ws://localhost:${CONFIG.PORT}/ws                   ║
║  AI Key: ${keyStatus}
║  客服账号: 请查看 .env 或数据库 users 表配置             ║
╚══════════════════════════════════════════════════════════╝
        `);
    });
}).catch(err => {
    logger.error('数据库初始化失败:', err);
});
