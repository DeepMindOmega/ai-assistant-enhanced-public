# 智能助理对话系统

一个功能丰富的智能助理对话系统，支持多种交互方式和记忆功能。

## 功能特性

### 对话功能
- **文本对话** - 支持自然语言对话
- **语音输入** - 语音识别和合成
- **图片处理** - 图片上传和分析
- **视频处理** - 视频上传和处理

### 集成功能
- **通用API** - 支持配置各种AI模型API
- **智谱MCP服务** - 集成智谱AI MCP服务
- **钉钉机器人** - 接入钉钉机器人

### 记忆系统
- **短期记忆** - 当前对话上下文
- **中期记忆** - 当天对话记录
- **长期记忆** - 重要信息存储
- **重要提醒** - 关键信息记录
- **红线记忆** - 安全准则和道德底线

## 系统架构

```
智能助理系统
├── frontend/           # 前端界面
│   ├── index.html      # 主页面
│   ├── styles.css      # 样式文件
│   └── script.js       # 前端脚本
├── backend/            # 后端服务
│   └── server.js       # 主服务器
├── memory/             # 记忆存储
│   ├── YYYY-MM-DD.json # 每日对话记录
│   └── long_term.json  # 长期记忆
├── config/             # 配置文件
├── uploads/            # 上传文件
├── package.json        # 项目配置
├── start.sh            # 启动脚本
└── README.md           # 说明文档
```

## 安装与启动

### 前提条件
- Node.js >= 14.0.0
- npm

### 安装步骤

1. **安装依赖**
   ```bash
   npm install
   ```

2. **启动服务**
   ```bash
   ./start.sh
   ```
   
   或者直接运行：
   ```bash
   node backend/server.js
   ```

### 访问系统
- 网页界面：[http://localhost:3000](http://localhost:3000)
- WebSocket服务：ws://localhost:8080

## 配置说明

### 通用API配置
在网页界面的侧边栏中配置：
- API密钥
- API端点
- 模型名称

### 智谱MCP服务
- 启用/禁用MCP服务
- 配置MCP端点（默认：http://localhost:8000）

### 钉钉机器人
- 启用/禁用钉钉集成
- 配置Webhook和密钥

## 记忆系统

### 数据存储
- 短期记忆：内存中（当前会话）
- 中期记忆：按日期存储在 `memory/YYYY-MM-DD.json`
- 长期记忆：重要信息存储在 `memory/long_term.json`
- 总结文件：`memory/summaries/`

### 记忆管理
- 自动记录所有对话
- 识别重要内容并存入长期记忆
- 提供每日对话总结功能

## 安全特性

- 敏感信息保护
- API密钥安全存储
- 文件上传验证
- 内容过滤机制

## API接口

### 配置接口
- `GET /api/config` - 获取配置
- `POST /api/config` - 更新配置

### 记忆接口
- `GET /api/memory/summary` - 获取记忆摘要
- `POST /api/memory/summarize` - 生成当日总结

### 历史接口
- `GET /api/history` - 获取历史对话

### 文件上传
- `POST /api/upload` - 上传文件

## WebSocket协议

使用WebSocket进行实时通信：
- 连接到 `ws://localhost:8080`
- 发送JSON格式消息
- 接收AI响应

## 开发说明

### 前端技术栈
- HTML5
- CSS3
- JavaScript (ES6+)
- WebSocket API

### 后端技术栈
- Node.js
- Express.js
- WebSocket
- Axios
- Multer

## 维护与监控

- 定期清理旧的记忆文件
- 监控服务器资源使用
- 检查API密钥有效性
- 审计安全日志

## 注意事项

- 保护API密钥安全
- 定期备份重要记忆数据
- 遵守AI使用道德准则
- 合理使用计算资源