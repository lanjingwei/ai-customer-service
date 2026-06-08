/**
 * 内存状态管理模块（单例）
 * 集中管理运行时的 sessions、队列、在线客服等状态
 */

// 客服账号映射（仅用于 getAgentName 反查，真正鉴权走 DB）
const AGENTS = new Map([
    ['admin', { id: 'agent_001', username: 'admin', name: '管理员', status: 'online' }],
    ['kf001', { id: 'agent_002', username: 'kf001', name: '客服小美', status: 'online' }],
    ['kf002', { id: 'agent_003', username: 'kf002', name: '客服小丽', status: 'online' }]
]);

// 在线客服 Map<userId, WebSocket>
const onlineAgents = new Map();

// 用户会话 Map<sessionId, sessionObj>
const sessions = new Map();

// 转接排队队列
const transferQueue = [];

// 客服正在服务的会话 Map<sessionId, agentId>
const agentSessions = new Map();

// 获取所有在线客服的ID列表
function getOnlineAgentIds() {
    return Array.from(onlineAgents.keys());
}

module.exports = { AGENTS, onlineAgents, sessions, transferQueue, agentSessions, getOnlineAgentIds };
