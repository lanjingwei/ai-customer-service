const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

// 数据库文件路径
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'database.sqlite');
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}
const db = new sqlite3.Database(DB_PATH);

function initDB() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // 1. 创建 Users 表
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                name TEXT,
                role TEXT DEFAULT 'agent',
                status TEXT DEFAULT 'offline',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            // 2. 创建 Sessions 表
            db.run(`CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                visitor_id TEXT NOT NULL,
                agent_id INTEGER,
                status TEXT DEFAULT 'ai_serving',
                rating INTEGER,
                feedback TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(agent_id) REFERENCES users(id)
            )`);

            // Add columns to existing DB if it already exists (migration)
            db.run("ALTER TABLE sessions ADD COLUMN rating INTEGER", (err) => {});
            db.run("ALTER TABLE sessions ADD COLUMN feedback TEXT", (err) => {});

            // 3. 创建 Messages 表
            db.run(`CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                sender_type TEXT NOT NULL,
                sender_id TEXT,
                content TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(session_id) REFERENCES sessions(id)
            )`);

            // 4. 创建 KnowledgeBase 表
            db.run(`CREATE TABLE IF NOT EXISTS knowledge_base (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                question TEXT NOT NULL,
                keywords TEXT NOT NULL,
                tags TEXT DEFAULT '',
                answer TEXT NOT NULL
            )`);
            
            // 迁移：如果已存在的表没有 tags 列则添加
            db.run("ALTER TABLE knowledge_base ADD COLUMN tags TEXT DEFAULT ''", (err) => {});
            db.run("ALTER TABLE knowledge_base ADD COLUMN enabled INTEGER DEFAULT 1", (err) => {});
            db.run("ALTER TABLE knowledge_base ADD COLUMN category_id INTEGER", (err) => {});

            // 创建知识库分类表
            db.run(`CREATE TABLE IF NOT EXISTS knowledge_base_category (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                sort_order INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            // 如果分类表为空，插入默认分类
            db.get("SELECT COUNT(*) as count FROM knowledge_base_category", (err, row) => {
                if (!err && row && row.count === 0) {
                    const stmt = db.prepare("INSERT INTO knowledge_base_category (name, sort_order) VALUES (?, ?)");
                    stmt.run('商品咨询', 1);
                    stmt.run('订单问题', 2);
                    stmt.run('退款售后', 3);
                    stmt.run('会员权益', 4);
                    stmt.run('其他', 5);
                    stmt.finalize();
                }
            });

            // 5. 创建 QuickReplies 表 (快捷回复)
            db.run(`CREATE TABLE IF NOT EXISTS quick_replies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                category TEXT DEFAULT '通用',
                use_count INTEGER DEFAULT 0,
                sort_order INTEGER DEFAULT 0
            )`);
            
            // 迁移：已有表添加字段
            db.run("ALTER TABLE quick_replies ADD COLUMN category TEXT DEFAULT '通用'", (err) => {});
            db.run("ALTER TABLE quick_replies ADD COLUMN use_count INTEGER DEFAULT 0", (err) => {});
            db.run("ALTER TABLE quick_replies ADD COLUMN sort_order INTEGER DEFAULT 0", (err) => {});

            // 6. 创建 Settings 表 (系统设置，如System Prompt)
            db.run(`CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )`);

            // 7. 创建 AuditLogs 表 (操作审计日志)
            db.run(`CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                username TEXT,
                action TEXT NOT NULL,
                target TEXT,
                details TEXT,
                ip_address TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            // 初始化默认管理员账号
            try { require('dotenv').config({ path: path.join(__dirname, '..', '.env') }); } catch(e) {}
            db.get("SELECT id FROM users WHERE username = 'admin'", (err, row) => {
                if (!err && !row) {
                    const adminPass = process.env.AGENT_ADMIN_PASSWORD || '123456';
                    const hash = bcrypt.hashSync(adminPass, 10);
                    db.run("INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)",
                        ['admin', hash, '超级管理员', 'admin']);
                    
                    const kf001Pass = process.env.AGENT_KF001_PASSWORD || '123456';
                    db.run("INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)",
                        ['kf001', bcrypt.hashSync(kf001Pass, 10), '客服小美', 'agent']);

                    const kf002Pass = process.env.AGENT_KF002_PASSWORD || '123456';
                    db.run("INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)",
                        ['kf002', bcrypt.hashSync(kf002Pass, 10), '客服小丽', 'agent']);
                }
            });

            // 初始化知识库（如果为空）
            db.get("SELECT COUNT(*) as count FROM knowledge_base", (err, row) => {
                if (!err && row && row.count === 0) {
                    const stmt = db.prepare("INSERT INTO knowledge_base (question, keywords, answer) VALUES (?, ?, ?)");
                    stmt.run('订单查询', '订单,查询,物流,快递,发货', JSON.stringify({ contentType: 'order', content: '为您查询到最新订单：', order: { orderNo: 'DD20240801001', statusClass: 'shipping', statusText: '配送中', name: '皇家全价成猫粮 2kg', image: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?ixlib=rb-4.0.3&w=300&q=80', specs: '2kg/袋', price: '129.00', count: 1, logistics: '【杭州市】快件已发出' }, quickReplies: ['催发货', '联系人工'] }));
                    stmt.run('优惠活动', '优惠,活动,折扣,优惠券', '🎉 当前优惠：1.新用户首单减20元 2.满99包邮 3.会员8折优惠券');
                    stmt.run('退款退货', '退款,退货,换货', '📋 7天内可退货，15天内可换货。退款1-3个工作日到账。');
                    stmt.run('会员权益', '会员,积分,等级', '👑 消费1元=1积分，100积分抵1元。等级越高折扣越大。');
                    stmt.run('支付方式', '支付,付款,微信,支付宝', '💳 支持：微信支付、支付宝、银行卡、积分支付');
                    stmt.finalize();
                }
            });

            // 初始化快捷回复（如果为空）
            db.get("SELECT COUNT(*) as count FROM quick_replies", (err, row) => {
                if (!err && row && row.count === 0) {
                    const stmt = db.prepare("INSERT INTO quick_replies (title, content, category, sort_order) VALUES (?, ?, ?, ?)");
                    stmt.run('欢迎语', '您好！很高兴为您服务，请问有什么可以帮您的？🌸', '开场白', 1);
                    stmt.run('忙碌回复', '目前咨询人数较多，请您稍等片刻，我正在为您处理，非常感谢您的耐心等待与支持！⏳', '通用', 2);
                    stmt.run('核对地址', '请问您的收货地址是否需要修改？如需修改，请将新地址发送给我，只要尚未发货，我都会为您安排修改哦！📍', '订单话术', 3);
                    stmt.run('发货时间', '正常情况下，每日16:00前的订单会在当天发出，16:00后的订单会在次日发出。发货后会有短信及系统通知，您可以随时关注。🚚', '订单话术', 4);
                    stmt.run('已发货修改地址', '如果商品已经发货，修改地址需要我们帮您联系快递进行拦截转寄，这可能会导致物流更新延迟1-2天，且可能会产生转寄费用，请您知悉。🚚', '订单话术', 5);
                    stmt.run('退换货说明', '本店支持7天无理由退换货（特殊及已拆封商品除外）。请保持商品及包装完好、配件齐全、不影响二次销售。退货邮费由责任方承担。📦', '售后', 6);
                    stmt.run('退款时间', '您的退款申请已通过。款项一般会在1-3个工作日内原路退回到您的支付账户（微信/支付宝/银行卡），请注意查收。💳', '售后', 7);
                    stmt.run('正品保障', '您好，我们是官方授权店铺，店内所有宠物食品、药品及用品均来自正规渠道，100%正品保障，资质齐全。请您放心购买！🛡️', '通用', 8);
                    stmt.run('用药提示', '温馨提示：给宠物喂食药品前，请务必仔细阅读产品包装上的说明书，并严格按照宠物的实际体重进行剂量分配。用药期间多喝水，如有不良反应请立即停药并联系客服或兽医。🐶🐱', '通用', 9);
                    stmt.run('结束语', '非常高兴能为您解答。如果您对我的服务还满意，可以给个五星好评支持一下吗？祝您和您的爱宠健康快乐，生活愉快！🐾✨', '结束语', 10);
                    stmt.run('物流拦截', '您好，如需拦截快递，我们将竭尽全力联系快递公司。若拦截成功，商品返回后将为您全额退款；若拦截失败拒收，可能会产生往返邮费，具体请以实际产生的费用为准。🚚', '售后', 11);
                    stmt.run('缺货补偿', '您好，非常抱歉！由于近期订单量较大，您订购的商品暂时出现缺货情况。如果您急需，我们可以为您换成同等价值的其他商品，或者为您办理退款并补偿一张专属优惠券，给您带来不便敬请谅解。💔', '售后', 12);
                    stmt.run('换粮建议', '温馨提示：给宝贝换粮时，建议使用七天换粮法。第1-2天混合25%新粮，3-4天混合50%，5-6天混合75%，第7天完全过渡到新粮，以防止宝贝胃肠不适拉稀哦。🐾', '业务', 13);
                    stmt.run('驱虫药用法', '您好，体内外驱虫药建议每1-3个月使用一次。使用滴剂时请拨开宠物颈后的毛发，直接滴在皮肤上，滴完后2-3天内不要洗澡，并佩戴伊丽莎白圈防止宠物舔舐。🧴', '业务', 14);
                    stmt.run('破损处理', '您好，如收到包裹后发现破损、漏液或少件，请不要担心。请先拍照留存外包装及商品图片，并直接发给我们，我们将为您第一时间安排免费重发或退款处理！📸', '售后', 15);
                    stmt.run('开具发票', '您好，本店可以开具电子增值税普通发票。请您在对话框发送开票信息（包括抬头、税号及接收发票的电子邮箱），发票将在确认收货后的3-5个工作日内开具并发送到您的邮箱。🧾', '通用', 16);
                    stmt.run('催件服务', '您好，已为您加急催促快递公司！我们已联系该网点负责人协助跟进派送，会叮嘱快递员派件前先电话联系您，请您保持电话畅通，感谢您的派送配合！📞', '订单话术', 17);
                    stmt.run('退货地址', '您好，退货地址为：【浙江省杭州市余杭区天目山路58号 售后部，收件人：退货组，电话：13800000000】。寄回时请使用普通快递（请勿发到付或平邮），并在包裹内附言您的订单号及旺旺ID。📝', '售后', 18);
                    stmt.run('下班自动回复', '您好，当前已过客服在线工作时间（工作时间：每日09:00 - 22:00）。您可先留言您的问题，我们将在次日上班后第一时间为您处理，祝您和您的宝贝有个好梦！💤', '通用', 19);
                    stmt.run('活动提醒', '您好，本月店铺正在举行‘爱宠狂欢季’活动，部分爆款商品领券可享受立减，还可以参与满包邮和赠送精美宠物玩具的活动，您可以进入店铺主页了解详情哦！🎁', '开场白', 20);
                    stmt.finalize();
                }
            });
            
            // 初始化默认系统设置
            db.get("SELECT value FROM settings WHERE key = 'system_prompt'", (err, row) => {
                if (!err && !row) {
                    const defaultPrompt = `你是商城的AI智能客服助手"小美"。商城主营：宠物食品、宠物药品、宠物用品、及日常生活类医疗器械用品。\n1. 解答商品、订单、退款等问题\n2. 推荐合适商品（如猫粮、驱虫药、家用血压计等）\n3. 引导转人工（遇到无法解决的问题时）\n\n回复要求：语气友好、使用emoji、简洁明了`;
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('system_prompt', ?)", [defaultPrompt]);
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_name', '小美')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_welcome', '您好，我是AI智能客服小美，很高兴为您服务！')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('transfer_keywords', '人工客服,转人工,投诉,退款失败,解决不了,退货被拒,人工,客服')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('transfer_message', '正在为您转接人工客服，请稍候...')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_provider', 'deepseek')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_model', 'deepseek-chat')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_api_key', '')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_temperature', '1.0')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_kb_threshold', '0.7')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_fallback_strategy', 'knowledge_only')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_context_turns', '5')");
                }
            });
            
            resolve();
        });
    });
}

// 封装成 Promise 形式的方法以便使用
const dbHelper = {
    // 验证用户密码
    verifyUser: (username, password) => {
        return new Promise((resolve, reject) => {
            db.get("SELECT * FROM users WHERE username = ?", [username], (err, row) => {
                if (err) return reject(err);
                if (!row) return resolve(null);
                const isValid = bcrypt.compareSync(password, row.password_hash);
                resolve(isValid ? row : null);
            });
        });
    },

    // 查找用户
    getUser: (id) => {
        return new Promise((resolve, reject) => {
            db.get("SELECT id, username, name, role, status FROM users WHERE id = ?", [id], (err, row) => {
                if (err) reject(err); else resolve(row);
            });
        });
    },

    // 会话：获取或创建
    getOrCreateSession: (sessionId, visitorId) => {
        return new Promise((resolve, reject) => {
            db.run("INSERT OR IGNORE INTO sessions (id, visitor_id) VALUES (?, ?)", [sessionId, visitorId], function(err) {
                if (err) return reject(err);
                db.get("SELECT * FROM sessions WHERE id = ?", [sessionId], (err, row) => {
                    if (err) reject(err); else resolve(row);
                });
            });
        });
    },

    // 会话：更新状态
    updateSessionStatus: (sessionId, status, agentId = null) => {
        return new Promise((resolve, reject) => {
            db.run("UPDATE sessions SET status = ?, agent_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", 
                [status, agentId, sessionId], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 会话：保存评价
    saveRating: (sessionId, rating, feedback = '') => {
        return new Promise((resolve, reject) => {
            db.run("UPDATE sessions SET rating = ?, feedback = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", 
                [rating, feedback, sessionId], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 消息：添加一条记录
    addMessage: (sessionId, senderType, senderId, content) => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO messages (session_id, sender_type, sender_id, content) VALUES (?, ?, ?, ?)",
                [sessionId, senderType, senderId, content], function(err) {
                if (err) reject(err); else resolve(this.lastID);
            });
        });
    },

    // 消息：获取历史记录
    getSessionMessages: (sessionId) => {
        return new Promise((resolve, reject) => {
            db.all("SELECT sender_type as role, content, strftime('%s', created_at) * 1000 as timestamp FROM messages WHERE session_id = ? ORDER BY created_at ASC", 
                [sessionId], (err, rows) => {
                if (err) reject(err); else resolve(rows || []);
            });
        });
    },

    // 知识库搜索 (模糊匹配关键字)
    searchKnowledge: (text) => {
        return new Promise((resolve, reject) => {
            db.all("SELECT * FROM knowledge_base", [], (err, rows) => {
                if (err) return reject(err);
                for (let row of rows) {
                    const kws = row.keywords.split(',');
                    for (let kw of kws) {
                        if (text.includes(kw.trim())) {
                            return resolve(row);
                        }
                    }
                }
                resolve(null);
            });
        });
    },

    // 管理员：获取所有用户
    getAllUsers: () => {
        return new Promise((resolve, reject) => {
            db.all("SELECT id, username, name, role, status, datetime(created_at, 'localtime') as created_at FROM users", [], (err, rows) => {
                if (err) reject(err); else resolve(rows || []);
            });
        });
    },

    // 管理员：创建用户
    createUser: (username, password, name, role) => {
        return new Promise((resolve, reject) => {
            const hash = bcrypt.hashSync(password, 10);
            db.run("INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)",
                [username, hash, name, role], function(err) {
                if (err) reject(err); else resolve(this.lastID);
            });
        });
    },

    // 管理员：更新用户
    updateUser: (id, updates) => {
        return new Promise((resolve, reject) => {
            const keys = [];
            const values = [];
            if (updates.password) {
                keys.push("password_hash = ?");
                values.push(bcrypt.hashSync(updates.password, 10));
            }
            if (updates.name) { keys.push("name = ?"); values.push(updates.name); }
            if (updates.role) { keys.push("role = ?"); values.push(updates.role); }
            if (updates.status) { keys.push("status = ?"); values.push(updates.status); }
            
            if (keys.length === 0) return resolve();
            values.push(id);
            
            db.run(`UPDATE users SET ${keys.join(', ')} WHERE id = ?`, values, (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 管理员：删除用户
    deleteUser: (id) => {
        return new Promise((resolve, reject) => {
            db.run("DELETE FROM users WHERE id = ?", [id], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 管理员：获取所有会话列表
    getAllSessions: (page = 1, limit = 20) => {
        return new Promise((resolve, reject) => {
            const offset = (page - 1) * limit;
            db.all(`SELECT s.id, s.visitor_id, s.status, s.agent_id, u.name as agent_name, 
                    datetime(s.created_at, 'localtime') as created_at, datetime(s.updated_at, 'localtime') as updated_at,
                    (SELECT content FROM messages WHERE session_id = s.id ORDER BY created_at DESC LIMIT 1) as last_message
                    FROM sessions s 
                    LEFT JOIN users u ON s.agent_id = u.id
                    ORDER BY s.updated_at DESC LIMIT ? OFFSET ?`, [limit, offset], (err, rows) => {
                if (err) return reject(err);
                
                db.get("SELECT COUNT(*) as total FROM sessions", [], (err, countRow) => {
                    if (err) reject(err); 
                    else resolve({ sessions: rows || [], total: countRow.total });
                });
            });
        });
    },

    // 管理员：获取全部知识库
    getAllKnowledge: () => {
        return new Promise((resolve, reject) => {
            db.all("SELECT * FROM knowledge_base ORDER BY id DESC", [], (err, rows) => {
                if (err) reject(err); else resolve(rows || []);
            });
        });
    },

    // 管理员：创建知识库词条
    createKnowledge: (question, keywords, answer, tags = '') => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO knowledge_base (question, keywords, tags, answer) VALUES (?, ?, ?, ?)",
                [question, keywords, tags, answer], function(err) {
                if (err) reject(err); else resolve(this.lastID);
            });
        });
    },

    // 管理员：更新知识库词条
    updateKnowledge: (id, updates) => {
        return new Promise((resolve, reject) => {
            const keys = [];
            const values = [];
            if (updates.question) { keys.push("question = ?"); values.push(updates.question); }
            if (updates.keywords) { keys.push("keywords = ?"); values.push(updates.keywords); }
            if (updates.tags !== undefined) { keys.push("tags = ?"); values.push(updates.tags); }
            if (updates.answer) { keys.push("answer = ?"); values.push(updates.answer); }
            
            if (keys.length === 0) return resolve();
            values.push(id);
            
            db.run(`UPDATE knowledge_base SET ${keys.join(', ')} WHERE id = ?`, values, (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 管理员：删除知识库词条
    deleteKnowledge: (id) => {
        return new Promise((resolve, reject) => {
            db.run("DELETE FROM knowledge_base WHERE id = ?", [id], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 快捷回复：获取全部
    getAllQuickReplies: () => {
        return new Promise((resolve, reject) => {
            db.all("SELECT * FROM quick_replies ORDER BY sort_order ASC, id DESC", [], (err, rows) => {
                if (err) reject(err); else resolve(rows || []);
            });
        });
    },

    // 快捷回复：创建
    createQuickReply: (title, content, category = '通用', sortOrder = 0) => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO quick_replies (title, content, category, sort_order) VALUES (?, ?, ?, ?)",
                [title, content, category, sortOrder], function(err) {
                if (err) reject(err); else resolve(this.lastID);
            });
        });
    },

    // 快捷回复：更新
    updateQuickReply: (id, updates) => {
        return new Promise((resolve, reject) => {
            const keys = [];
            const values = [];
            if (updates.title) { keys.push("title = ?"); values.push(updates.title); }
            if (updates.content) { keys.push("content = ?"); values.push(updates.content); }
            if (updates.category) { keys.push("category = ?"); values.push(updates.category); }
            if (updates.sort_order !== undefined) { keys.push("sort_order = ?"); values.push(updates.sort_order); }
            if (updates.use_count !== undefined) { keys.push("use_count = ?"); values.push(updates.use_count); }
            if (keys.length === 0) return resolve();
            values.push(id);
            db.run(`UPDATE quick_replies SET ${keys.join(', ')} WHERE id = ?`, values, (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 快捷回复：增加使用次数
    incrementQuickReplyUseCount: (id) => {
        return new Promise((resolve, reject) => {
            db.run("UPDATE quick_replies SET use_count = use_count + 1 WHERE id = ?", [id], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 快捷回复：删除
    deleteQuickReply: (id) => {
        return new Promise((resolve, reject) => {
            db.run("DELETE FROM quick_replies WHERE id = ?", [id], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 设置：获取系统 Prompt
    getSystemPrompt: () => {
        return new Promise((resolve, reject) => {
            db.get("SELECT value FROM settings WHERE key = 'system_prompt'", [], (err, row) => {
                if (err) reject(err); else resolve(row ? row.value : '');
            });
        });
    },

    // 设置：更新系统 Prompt
    updateSystemPrompt: (value) => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO settings (key, value) VALUES ('system_prompt', ?) ON CONFLICT(key) DO UPDATE SET value = ?",
                [value, value], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 设置：获取所有配置
    getAllSettings: () => {
        return new Promise((resolve, reject) => {
            db.all("SELECT key, value FROM settings", [], (err, rows) => {
                if (err) return reject(err);
                const settings = {};
                (rows || []).forEach(r => { settings[r.key] = r.value; });
                resolve(settings);
            });
        });
    },

    // 设置：更新单个配置
    updateSetting: (key, value) => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?",
                [key, value, value], (err) => {
                if (err) reject(err); else resolve();
            });
        });
    },

    // 仪表盘统计数据
    getDashboardStats: (range = 'all') => {
        return new Promise((resolve, reject) => {
            // 时间范围SQL条件
            let dateFilter = '';
            if (range === 'today') {
                dateFilter = "WHERE date(created_at, 'localtime') = date('now', 'localtime')";
            } else if (range === 'week') {
                dateFilter = "WHERE date(created_at, 'localtime') >= date('now', '-7 days', 'localtime')";
            } else if (range === 'month') {
                dateFilter = "WHERE date(created_at, 'localtime') >= date('now', '-30 days', 'localtime')";
            }
            // 今日统计始终独立计算（用于显示"今日接待"）
            const queries = {
                totalSessions: range === 'all'
                    ? "SELECT COUNT(*) as count FROM sessions"
                    : `SELECT COUNT(*) as count FROM sessions ${dateFilter}`,
                todaySessions: "SELECT COUNT(*) as count FROM sessions WHERE date(created_at, 'localtime') = date('now', 'localtime')",
                humanSessions: range === 'all'
                    ? "SELECT COUNT(*) as count FROM sessions WHERE agent_id IS NOT NULL"
                    : `SELECT COUNT(*) as count FROM sessions ${dateFilter} AND agent_id IS NOT NULL`,
                avgRating: "SELECT AVG(rating) as avg FROM sessions WHERE rating IS NOT NULL",
                avgResponseTime: "SELECT AVG(response_time) as avg FROM sessions WHERE response_time IS NOT NULL"
            };

            const stats = {};
            let completed = 0;
            const keys = Object.keys(queries);

            keys.forEach(key => {
                db.get(queries[key], [], (err, row) => {
                    if (err) return reject(err);
                    stats[key] = row.count !== undefined ? row.count : (row.avg || 0);
                    completed++;
                    if (completed === keys.length) {
                        resolve(stats);
                    }
                });
            });
        });
    },

    // 仪表盘：每日会话趋势（近7天）
    getDailySessionTrend: () => {
        return new Promise((resolve, reject) => {
            db.all(`
                SELECT date(created_at, 'localtime') as date,
                       COUNT(*) as count,
                       SUM(CASE WHEN agent_id IS NOT NULL THEN 1 ELSE 0 END) as human_count
                FROM sessions
                WHERE created_at >= datetime('now', '-7 days', 'localtime')
                GROUP BY date(created_at, 'localtime')
                ORDER BY date ASC
            `, [], (err, rows) => {
                if (err) return reject(err);
                // 补全7天数据
                const result = [];
                for (let i = 6; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    const dateStr = d.toISOString().split('T')[0];
                    const found = (rows || []).find(r => r.date === dateStr);
                    result.push({
                        date: dateStr,
                        label: `${d.getMonth() + 1}/${d.getDate()}`,
                        total: found ? found.count : 0,
                        human: found ? found.human_count : 0,
                        ai: found ? (found.count - found.human_count) : 0
                    });
                }
                resolve(result);
            });
        });
    },

    // 审计：添加日志
    addAuditLog: (userId, username, action, target, details, ipAddress = '') => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO audit_logs (user_id, username, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
                [userId, username, action, target, JSON.stringify(details), ipAddress], function(err) {
                if (err) reject(err); else resolve(this.lastID);
            });
        });
    },

    // 审计：获取日志列表
    getAuditLogs: (page = 1, limit = 50) => {
        return new Promise((resolve, reject) => {
            const offset = (page - 1) * limit;
            db.all("SELECT *, datetime(created_at, 'localtime') as created_at FROM audit_logs ORDER BY id DESC LIMIT ? OFFSET ?", [limit, offset], (err, rows) => {
                if (err) return reject(err);
                db.get("SELECT COUNT(*) as total FROM audit_logs", [], (err, countRow) => {
                    if (err) reject(err);
                    else resolve({ logs: rows || [], total: countRow.total });
                });
            });
        });
    },

    // 客服工作统计
    getAgentStats: () => {
        return new Promise((resolve, reject) => {
            db.all(`
                SELECT u.id, u.username, u.name, u.role, u.status,
                       COUNT(DISTINCT s.id) as total_sessions,
                       SUM(CASE WHEN s.status = 'closed' THEN 1 ELSE 0 END) as closed_sessions,
                       ROUND(AVG(CASE WHEN s.rating IS NOT NULL THEN s.rating ELSE NULL END), 1) as avg_rating,
                       MAX(s.updated_at) as last_activity
                FROM users u
                LEFT JOIN sessions s ON u.id = s.agent_id
                GROUP BY u.id
                ORDER BY total_sessions DESC
            `, [], (err, rows) => {
                if (err) return reject(err);
                resolve(rows || []);
            });
        });
    },

    // 批量更新用户状态
    batchUpdateUserStatus: (ids, status) => {
        return new Promise((resolve, reject) => {
            const placeholders = ids.map(() => '?').join(',');
            db.run(`UPDATE users SET status = ? WHERE id IN (${placeholders})`, [status, ...ids], (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    },

    // 批量删除用户
    batchDeleteUsers: (ids) => {
        return new Promise((resolve, reject) => {
            const placeholders = ids.map(() => '?').join(',');
            db.run(`DELETE FROM users WHERE id IN (${placeholders})`, ids, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    },

    // 知识库分类管理
    getKnowledgeCategories: () => {
        return new Promise((resolve, reject) => {
            db.all("SELECT DISTINCT category FROM knowledge_base_category ORDER BY sort_order ASC", [], (err, rows) => {
                if (err) return reject(err);
                resolve(rows || []);
            });
        });
    },

    // 创建知识库分类
    createKnowledgeCategory: (name, sortOrder = 0) => {
        return new Promise((resolve, reject) => {
            db.run("INSERT INTO knowledge_base_category (name, sort_order) VALUES (?, ?)", [name, sortOrder], function(err) {
                if (err) return reject(err);
                resolve(this.lastID);
            });
        });
    },

    // 删除知识库分类
    deleteKnowledgeCategory: (id) => {
        return new Promise((resolve, reject) => {
            db.run("DELETE FROM knowledge_base_category WHERE id = ?", [id], (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    },

    // 批量更新知识库启用状态
    batchUpdateKnowledgeStatus: (ids, enabled) => {
        return new Promise((resolve, reject) => {
            const placeholders = ids.map(() => '?').join(',');
            db.run(`UPDATE knowledge_base SET enabled = ? WHERE id IN (${placeholders})`, [enabled ? 1 : 0, ...ids], (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    },

    // 批量删除知识库
    batchDeleteKnowledge: (ids) => {
        return new Promise((resolve, reject) => {
            const placeholders = ids.map(() => '?').join(',');
            db.run(`DELETE FROM knowledge_base WHERE id IN (${placeholders})`, ids, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    }
};

module.exports = { db, initDB, dbHelper };
