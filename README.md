# AI智能客服 Web端应用

## 项目简介

这是一个完整的 AI 智能客服系统，包含用户端和客服工作台。采用 Vue.js 构建前端界面，Node.js/Express + WebSocket 构建后端服务。

## 功能特性

### 用户端 (index.html)
- 深蓝色主题 UI 设计，现代美观
- AI助手 / 人工客服双模式切换
- 快捷问题快速提问
- 表情选择器
- WebSocket 实时通信
- 响应式设计
- 暗色模式支持

### 客服工作台 (admin.html)
- 客服登录认证
- 实时接收用户消息
- 转接队列管理
- 多会话同时处理
- 快捷回复
- 实时状态显示

## 系统架构

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   用户端        │     │   后端服务       │     │   客服工作台    │
│  (index.html)   │◄──►│   (Express)      │◄──►│  (admin.html)   │
│                 │     │   + WebSocket    │     │                 │
│   Web端应用      │     │                  │     │   客服人员使用   │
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
cd AI客服/Web端应用/api
npm install
```

### 2. 启动服务

```bash
npm start
```

服务启动后访问：
- **用户端**: http://localhost:3001/
- **客服工作台**: http://localhost:3001/admin.html

### 3. 客服登录

```
用户名: admin
密码:   admin123

或

用户名: kf001
密码:   123456
```

## 客服账号

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | admin123 | 管理员 |
| kf001 | 123456 | 客服 |
| kf002 | 123456 | 客服 |

## API 接口

### REST API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/agent/login | 客服登录 |
| GET | /api/queue | 获取排队队列 |
| GET | /api/agents | 获取在线客服 |
| GET | /health | 健康检查 |

### WebSocket

| 消息类型 | 方向 | 说明 |
|----------|------|------|
| agent_login | 客服→服务端 | 客服登录 |
| user_message | 用户→服务端 | 用户发送消息 |
| agent_message | 客服→服务端 | 客服发送消息 |
| transfer_request | 用户→服务端 | 请求转人工 |
| accept_transfer | 客服→服务端 | 客服接入会话 |
| user_message | 服务端→客服 | 转发用户消息 |
| agent_response | 服务端→用户 | 客服回复用户 |

## 接入商城 APP

### iframe 嵌入

```html
<iframe
    src="https://your-domain.com/ai-chat/?userId=USER_ID&mallId=MALL_ID"
    width="100%"
    height="100%"
    frameborder="0"
></iframe>
```

### 新窗口打开

```javascript
window.open(
    'https://your-domain.com/ai-chat/?userId=' + userId,
    'ai-chat',
    'width=430,height=100%'
);
```

## URL 参数

| 参数 | 说明 | 示例 |
|------|------|------|
| userId | 用户ID | `userId=123456` |
| mallId | 商城标识 | `mallId=shop_001` |
| source | 来源 | `source=goods_detail` |
| question | 预设问题 | `question=如何退款` |

## 目录结构

```
Web端应用/
├── index.html              # 用户端页面
├── admin.html              # 客服工作台
├── assets/
│   ├── css/
│   │   └── style.css      # 样式文件
│   ├── js/
│   │   ├── config.js      # 配置文件
│   │   ├── api.js         # API模块
│   │   └── app.js         # 用户端逻辑
│   └── images/
│       └── ai-avatar.svg  # AI头像
└── api/
    ├── server.js           # 后端服务
    └── package.json        # 依赖配置
```

## 部署

### 后端部署

```bash
cd api
npm install --production
node server.js
```

### PM2 守护进程

```bash
npm install -g pm2
pm2 start server.js --name ai-chat
pm2 save
pm2 startup
```

### Nginx 配置

```nginx
server {
    listen 80;
    server_name ai-chat.your-domain.com;

    location / {
        root /path/to/Web端应用;
        index index.html admin.html;
    }

    location /api {
        proxy_pass http://localhost:3001;
    }

    location /ws {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## 工作流程

### 用户发起会话
1. 用户打开客服窗口
2. WebSocket 连接建立
3. 用户发送消息
4. AI 自动回复

### 转接人工客服
1. 用户点击"人工客服"
2. 消息进入转接队列
3. 客服工作台收到通知
4. 客服点击"接入"
5. 用户收到"客服已接入"提示
6. 双方开始实时对话

## License

MIT
