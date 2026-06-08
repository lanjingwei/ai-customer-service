# AI智能客服 Web端应用

## 项目简介

完整的 AI 智能客服系统，包含用户端和客服工作台。采用 Vue.js 构建前端界面，Node.js/Express + WebSocket 构建后端服务，集成 DeepSeek AI 进行智能对话。

## 功能特性

### 用户端 (index.html)
- 深蓝色主题 UI 设计，现代美观
- 首页功能导航（AI健康助手、AI宠物管家、AI导购、人工客服）
- AI助手 / 人工客服双模式切换
- 快捷问题快速提问
- 表情选择器
- 图片消息发送
- WebSocket 实时通信（断线自动重连 + 指数退避）
- 响应式设计
- JSBridge 支持 APP/小程序/iframe 嵌入

### 客服工作台 (admin.html)
- 客服登录认证
- 实时接收用户消息
- 转接队列管理
- 多会话同时处理
- 快捷回复
- 实时状态显示

### 后端服务 (api/server.js)
- RESTful API + WebSocket 双通道
- DeepSeek AI 智能回复
- 知识库关键词匹配
- 人工客服转接队列
- WebSocket 心跳保活
- CORS 安全控制
- 环境变量密码管理

## 系统架构

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   用户端        │     │   后端服务       │     │   客服工作台    │
│  (index.html)   │◄──►│   (Express)      │◄──►│  (admin.html)   │
│                 │     │   + WebSocket    │     │                 │
│   Vue.js SPA    │     │                  │     │   原生JS        │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌──────────────────┐
                        │   DeepSeek API   │
                        │   AI智能回复     │
                        └──────────────────┘
```

## 快速开始

### 1. 安装依赖

```bash
cd api
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY 和客服密码
```

### 3. 启动服务

```bash
npm start
```

服务启动后访问：
- **用户端**: http://localhost:3001/
- **客服工作台**: http://localhost:3001/admin.html

### 4. 客服账号

开发环境统一密码：`dev_password`

生产环境需在 `.env` 中配置：

| 环境变量 | 用户名 | 角色 |
|---------|--------|------|
| `AGENT_ADMIN_PASSWORD` | admin | 管理员 |
| `AGENT_KF001_PASSWORD` | kf001 | 客服小美 |
| `AGENT_KF002_PASSWORD` | kf002 | 客服小丽 |

## API 接口

### REST API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/ai-chat/v1/config` | 获取AI客服配置 |
| POST | `/ai-chat/v1/session` | 创建新会话 |
| POST | `/ai-chat/v1/chat` | 发送消息给AI（HTTP降级） |
| GET | `/ai-chat/v1/history` | 获取历史消息 |
| POST | `/ai-chat/v1/transfer` | 请求转人工（HTTP降级） |
| GET | `/ai-chat/v1/status` | 获取客服在线状态 |
| POST | `/ai-chat/v1/rate` | 提交会话评价 |
| POST | `/ai-chat/v1/report` | 上报用户行为 |
| POST | `/api/agent/login` | 客服登录 |
| GET | `/api/queue` | 获取排队队列 |
| GET | `/api/agents` | 获取在线客服 |
| GET | `/health` | 健康检查 |

### WebSocket (`ws://host:port/ws`)

| 消息类型 | 方向 | 说明 |
|----------|------|------|
| `user_connect` | 用户→服务端 | 用户建立连接 |
| `user_message` | 用户→服务端 | 用户发送消息 |
| `agent_login` | 客服→服务端 | 客服WS登录 |
| `agent_message` | 客服→服务端 | 客服发送消息 |
| `transfer_request` | 用户→服务端 | 请求转人工 |
| `accept_transfer` | 客服→服务端 | 客服接入会话 |
| `ai_response` | 服务端→用户 | AI回复 |
| `agent_response` | 服务端→用户 | 客服回复 |
| `agent_connected` | 服务端→用户 | 客服已接入通知 |
| `queue_update` | 服务端→客服 | 排队队列更新 |

## 接入商城 APP

### iframe 嵌入

```html
<iframe
    src="https://your-domain.com/?userId=USER_ID&mallId=MALL_ID&token=TOKEN"
    width="100%"
    height="100%"
    frameborder="0"
></iframe>
```

### URL 参数

| 参数 | 说明 | 示例 |
|------|------|------|
| `userId` | 用户ID | `userId=123456` |
| `mallId` | 商城标识 | `mallId=shop_001` |
| `token` | 用户认证Token | `token=xxx` |
| `source` | 来源 | `source=goods_detail` |
| `question` | 预设问题 | `question=如何退款` |
| `backend` | 跨域后端地址 | `backend=https://api.example.com` |

## 目录结构

```
Web端应用/
├── index.html              # 用户端页面
├── admin.html              # 客服工作台
├── .env.example            # 环境变量示例
├── .gitignore              # Git忽略规则
├── Procfile                # 部署启动脚本
├── railway.json            # Railway部署配置
├── assets/
│   ├── css/
│   │   └── style.css       # 用户端样式
│   ├── js/
│   │   ├── config.js       # 前端配置
│   │   ├── api.js          # API通信模块
│   │   ├── bridge.js       # APP桥接层（JSBridge）
│   │   └── app.js          # 用户端主逻辑
│   └── images/
│       └── ai-avatar.svg   # AI头像
└── api/
    ├── server.js            # 后端服务
    └── package.json         # Node.js依赖
```

## 部署

### PM2 守护进程

```bash
cd api
npm install -g pm2
pm2 start server.js --name ai-chat
pm2 save
pm2 startup
```

### Railway 一键部署

项目已包含 `railway.json`，关联仓库后自动部署。需在控制台设置环境变量。

### Nginx 反向代理

```nginx
server {
    listen 80;
    server_name ai-chat.your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
    }

    location /ws {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 86400;
    }
}
```

## License

MIT
