const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const WebSocket = require('ws');

const app = express();
const PORT = 3000;

// 配置CORS
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API路由 (必须在静态文件路由之前)
// 获取配置
app.get('/api/config', (req, res) => {
  // 不返回敏感信息
  const publicConfig = {
    anthropicApi: {
      hasApiKey: !!config.anthropicApi.apiKey
    },
    zhipuMcp: config.zhipuMcp,
    dingtalk: config.dingtalk,
    hasGenericApiKey: !!config.genericApi.apiKey
  };
  res.json(publicConfig);
});

// 测试Anthropic API
app.post('/api/test/anthropic', async (req, res) => {
  const { apiKey, endpoint, model } = req.body;
  
  if (!apiKey) {
    return res.json({ success: false, message: 'API密钥不能为空' });
  }
  
  try {
    const testResponse = await axios.post(endpoint || 'https://api.anthropic.com/v1/messages', {
      model: model || 'claude-3-5-sonnet-20241022',
      messages: [{ role: 'user', content: 'Hello, this is a test.' }],
      max_tokens: 10,
      temperature: 0
    }, {
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      timeout: 10000
    });

    res.json({ 
      success: true, 
      message: 'API测试成功', 
      model: testResponse.data.model,
      tokens: testResponse.data.usage
    });
  } catch (error) {
    console.error('Anthropic API测试失败:', error);
    let errorMessage = 'API测试失败';
    if (error.response) {
      if (error.response.status === 401) {
        errorMessage = 'API密钥无效，请检查后重试';
      } else if (error.response.status === 403) {
        errorMessage = 'API访问被拒绝，请检查权限';
      } else if (error.response.status === 429) {
        errorMessage = 'API请求过于频繁，请稍后再试';
      } else {
        errorMessage = error.response.data.error?.message || `API错误: ${error.response.status}`;
      }
    } else if (error.request) {
      errorMessage = '无法连接到API服务器，请检查网络连接';
    } else {
      errorMessage = error.message;
    }
    
    res.json({ success: false, message: errorMessage });
  }
});

// 测试通用API
app.post('/api/test/generic', async (req, res) => {
  const { apiKey, endpoint, model } = req.body;
  
  if (!apiKey || !endpoint) {
    return res.json({ success: false, message: 'API密钥和端点不能为空' });
  }
  
  try {
    // 检测是否是阿里云百炼平台的API端点
    let testPayload = {
      model: model || 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello, this is a test.' }],
      max_tokens: 10,
      temperature: 0
    };
    
    // 如果是阿里云百炼平台，则使用正确的请求格式
    let finalEndpoint = endpoint;
    if (endpoint.includes('dashscope.aliyuncs.com')) {
      testPayload = {
        model: model || 'qwen-max',
        input: {
          messages: [{ role: 'user', content: 'Hello, this is a test.' }]
        },
        parameters: {
          max_tokens: 10,
          temperature: 0
        }
      };
      // 确保使用正确的阿里云API端点
      if (!endpoint.includes('/v1/services/aigc/text-generation/generation') && 
          !endpoint.includes('/v1/chat/completions')) {
        // 如果端点不包含已知的API路径，添加默认路径
        finalEndpoint = endpoint.endsWith('/') ? 
          `${endpoint}v1/services/aigc/text-generation/generation` : 
          `${endpoint}/v1/services/aigc/text-generation/generation`;
      }
    }
    
    const testResponse = await axios.post(finalEndpoint, testPayload, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    // 根据API类型解析响应
    let parsedModel, parsedUsage;
    if (finalEndpoint.includes('dashscope.aliyuncs.com')) {
      // 阿里云百炼平台响应格式
      if (testResponse.data.code) {
        // 如果有code字段，表示错误
        return res.json({ 
          success: false, 
          message: `API错误: ${testResponse.data.message || '请求失败'}` 
        });
      }
      parsedModel = testResponse.data.output?.model || model || 'unknown';
      parsedUsage = testResponse.data.usage || {};
    } else {
      // 标准OpenAI格式
      parsedModel = testResponse.data.model || model || 'unknown';
      parsedUsage = testResponse.data.usage || {};
    }

    res.json({ 
      success: true, 
      message: 'API测试成功', 
      model: parsedModel,
      tokens: parsedUsage
    });
  } catch (error) {
    console.error('通用API测试失败:', error);
    let errorMessage = 'API测试失败';
    if (error.response) {
      if (error.response.status === 401) {
        errorMessage = 'API密钥无效，请检查后重试';
      } else if (error.response.status === 403) {
        errorMessage = 'API访问被拒绝，请检查权限';
      } else if (error.response.status === 404) {
        // 对于404错误，提供更多关于阿里云端点的信息
        if (endpoint.includes('dashscope.aliyuncs.com')) {
          errorMessage = `API端点未找到: ${endpoint}。阿里云百炼平台的典型端点格式为: https://dashscope.aliyuncs.com/v1/services/aigc/text-generation/generation`;
        } else {
          errorMessage = `API端点未找到: ${endpoint}。请检查端点URL是否正确`;
        }
      } else if (error.response.status === 429) {
        errorMessage = 'API请求过于频繁，请稍后再试';
      } else if (error.response.data && error.response.data.code) {
        // 阿里云百炼平台特有错误格式
        errorMessage = `API错误: ${error.response.data.message || error.response.data.code}`;
      } else {
        errorMessage = error.response.data?.error?.message || `API错误: ${error.response.status}`;
      }
    } else if (error.request) {
      errorMessage = '无法连接到API服务器，请检查网络连接';
    } else {
      errorMessage = error.message;
    }
    
    res.json({ success: false, message: errorMessage });
  }
});

// 更新配置
app.post('/api/config', (req, res) => {
  const { genericApi, anthropicApi, zhipuMcp, dingtalk } = req.body;
  
  if (genericApi) {
    config.genericApi = { ...config.genericApi, ...genericApi };
  }
  if (anthropicApi) {
    config.anthropicApi = { ...config.anthropicApi, ...anthropicApi };
  }
  if (zhipuMcp) {
    config.zhipuMcp = { ...config.zhipuMcp, ...zhipuMcp };
  }
  if (dingtalk) {
    config.dingtalk = { ...config.dingtalk, ...dingtalk };
  }
  
  // 保存配置到文件
  const configDir = path.join(__dirname, '../config');
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  
  res.json({ success: true, message: '配置已更新' });
});

// 获取记忆摘要
app.get('/api/memory/summary', (req, res) => {
  res.json(memorySystem.getMemorySummary());
});

// 获取历史对话
app.get('/api/history', (req, res) => {
  const history = [...memorySystem.shortTerm];
  res.json(history);
});

// 手动总结当天对话
app.post('/api/memory/summarize', (req, res) => {
  try {
    const summary = memorySystem.summarizeToday();
    res.json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 上传文件接口
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '没有文件被上传' });
  }
  
  res.json({
    success: true,
    filename: req.file.filename,
    path: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname
  });
});

// 静态文件服务（必须在API路由之后）
app.use(express.static(path.join(__dirname, '../frontend')));

// 处理SPA路由（必须在所有API路由之后）
app.get(/\/(?!api)/, (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// 配置文件
let config = {
  genericApi: {
    apiKey: '',
    endpoint: '',
    model: ''
  },
  anthropicApi: {
    apiKey: '',
    endpoint: 'https://api.anthropic.com/v1/messages',
    model: 'claude-3-5-sonnet-20241022' // 默认使用最新的Claude模型
  },
  zhipuMcp: {
    enabled: true,
    endpoint: 'http://localhost:8000'
  },
  dingtalk: {
    enabled: false,
    webhook: '',
    secret: ''
  }
};

// 加载配置文件
const configPath = path.join(__dirname, '../config/config.json');
if (fs.existsSync(configPath)) {
  config = { ...config, ...JSON.parse(fs.readFileSync(configPath, 'utf8')) };
}

// 记忆系统
class MemorySystem {
  constructor() {
    this.shortTerm = []; // 短期记忆 - 当前对话
    this.mediumTerm = []; // 中期记忆 - 当天对话
    this.longTerm = []; // 长期记忆 - 重要信息
    this.reminders = []; // 重要提醒记忆
    this.redLines = []; // 红线记忆 - 安全准则和道德底线
    this.todayFile = `../memory/${new Date().toISOString().split('T')[0]}.json`;
    
    // 初始化记忆文件
    this.initMemoryFiles();
  }

  initMemoryFiles() {
    const memoryDir = '../memory';
    if (!fs.existsSync(memoryDir)) {
      fs.mkdirSync(memoryDir, { recursive: true });
    }
    
    // 初始化当天记忆文件
    if (!fs.existsSync(this.todayFile)) {
      fs.writeFileSync(this.todayFile, JSON.stringify({
        date: new Date().toISOString().split('T')[0],
        conversations: []
      }, null, 2));
    }
  }

  // 添加对话到记忆
  addConversation(role, content, timestamp = new Date()) {
    const entry = {
      role,
      content,
      timestamp: timestamp.toISOString(),
      type: this.detectContentType(content)
    };

    // 添加到短期记忆
    this.shortTerm.push(entry);
    
    // 限制短期记忆大小
    if (this.shortTerm.length > 20) {
      this.shortTerm.shift();
    }

    // 添加到中期记忆（当天）
    const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
    todayData.conversations.push(entry);
    fs.writeFileSync(this.todayFile, JSON.stringify(todayData, null, 2));

    // 检查是否需要添加到长期记忆
    if (this.isImportantContent(content)) {
      this.addToLongTerm(entry);
    }
  }

  // 检测内容类型
  detectContentType(content) {
    if (typeof content === 'string') {
      if (content.includes('http') && (content.includes('.jpg') || content.includes('.png') || content.includes('.gif'))) {
        return 'image';
      } else if (content.includes('http') && (content.includes('.mp4') || content.includes('.mov') || content.includes('.avi'))) {
        return 'video';
      } else if (content.includes('http')) {
        return 'link';
      }
      return 'text';
    }
    return 'unknown';
  }

  // 判断是否为重要内容
  isImportantContent(content) {
    const importantKeywords = ['记住', '重要', '提醒', '注意', '警告', '安全', '准则', '道德', '红线'];
    if (typeof content === 'string') {
      return importantKeywords.some(keyword => content.toLowerCase().includes(keyword));
    }
    return false;
  }

  // 添加到长期记忆
  addToLongTerm(entry) {
    this.longTerm.push(entry);
    // 限制长期记忆大小
    if (this.longTerm.length > 100) {
      this.longTerm.shift();
    }
    
    // 保存到长期记忆文件
    const longTermFile = '../memory/long_term.json';
    let longTermData = [];
    if (fs.existsSync(longTermFile)) {
      longTermData = JSON.parse(fs.readFileSync(longTermFile, 'utf8'));
    }
    longTermData.push(entry);
    fs.writeFileSync(longTermFile, JSON.stringify(longTermData, null, 2));
  }

  // 获取记忆摘要
  getMemorySummary() {
    return {
      shortTermCount: this.shortTerm.length,
      mediumTermCount: this.getMediumTermCount(),
      longTermCount: this.longTerm.length,
      todayConversations: this.getTodayConversationsCount()
    };
  }

  // 获取中期记忆计数
  getMediumTermCount() {
    const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
    return todayData.conversations.length;
  }

  // 获取当天对话计数
  getTodayConversationsCount() {
    const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
    return todayData.conversations.length;
  }

  // 定期总结对话
  summarizeToday() {
    const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
    const summary = {
      date: todayData.date,
      totalConversations: todayData.conversations.length,
      summary: this.generateSummary(todayData.conversations),
      timestamp: new Date().toISOString()
    };

    const summaryFile = `../memory/summaries/${todayData.date}_summary.json`;
    const summaryDir = '../memory/summaries';
    if (!fs.existsSync(summaryDir)) {
      fs.mkdirSync(summaryDir, { recursive: true });
    }
    
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
    return summary;
  }

  // 生成摘要
  generateSummary(conversations) {
    // 简单的摘要生成逻辑
    const userMessages = conversations.filter(c => c.role === 'user');
    const aiMessages = conversations.filter(c => c.role === 'assistant');
    
    return {
      userMessagesCount: userMessages.length,
      aiMessagesCount: aiMessages.length,
      topics: this.extractTopics(conversations),
      importantPoints: this.extractImportantPoints(conversations)
    };
  }

  // 提取话题
  extractTopics(conversations) {
    // 简化的主题提取
    const allContent = conversations.map(c => c.content).join(' ');
    const words = allContent.toLowerCase().match(/\b(\w+)\b/g) || [];
    const wordFreq = {};
    
    words.forEach(word => {
      if (word.length > 3) { // 只考虑长度大于3的词
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });
    
    // 返回出现频率最高的词
    return Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(item => item[0]);
  }

  // 提取重要点
  extractImportantPoints(conversations) {
    return conversations
      .filter(c => this.isImportantContent(c.content))
      .map(c => c.content.substring(0, 100) + '...');
  }
}

const memorySystem = new MemorySystem();

// WebSocket服务器
const wss = new WebSocket.Server({ port: 8080 });

wss.on('connection', (ws) => {
  console.log('新的WebSocket连接');

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message);
      
      // 将用户消息添加到记忆
      memorySystem.addConversation('user', data.content);
      
      let response;
      
      // 根据消息类型处理
      if (data.type === 'text') {
        response = await processTextMessage(data);
      } else if (data.type === 'image') {
        response = await processImageMessage(data);
      } else if (data.type === 'audio') {
        response = await processAudioMessage(data);
      } else if (data.type === 'video') {
        response = await processVideoMessage(data);
      } else {
        response = await processTextMessage(data);
      }
      
      // 将AI回复添加到记忆
      memorySystem.addConversation('assistant', response);
      
      // 发送响应
      ws.send(JSON.stringify({
        type: 'response',
        content: response,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error('处理消息时出错:', error);
      ws.send(JSON.stringify({
        type: 'error',
        content: '处理消息时出错: ' + error.message
      }));
    }
  });

  ws.on('close', () => {
    console.log('WebSocket连接关闭');
  });
});

// 处理文本消息
async function processTextMessage(data) {
  const message = data.content;
  
  // 检查是否需要使用智谱MCP服务
  if (requiresMcpService(message)) {
    try {
      const mcpResponse = await callZhipuMcpService(message);
      return mcpResponse;
    } catch (error) {
      console.error('调用智谱MCP服务失败:', error);
      // 如果MCP服务失败，回退到其他API
    }
  }
  
  // 优先使用Anthropic Claude API
  if (config.anthropicApi.apiKey) {
    try {
      const response = await callAnthropicApi(message);
      return response;
    } catch (error) {
      console.error('调用Anthropic API失败:', error);
      // 如果Anthropic API失败，回退到通用API
    }
  }
  
  // 使用通用API
  if (config.genericApi.apiKey && config.genericApi.endpoint) {
    try {
      const response = await callGenericApi(message);
      return response;
    } catch (error) {
      console.error('调用通用API失败:', error);
      return '抱歉，当前无法连接到AI服务，请稍后再试。';
    }
  }
  
  // 默认响应
  return `您说: "${message}"。这是一个智能助理系统，已启用记忆功能。`;
}

// 检查是否需要使用MCP服务
function requiresMcpService(message) {
  const mcpKeywords = [
    '搜索', '查找', '分析', '总结', '仓库', '代码', '图片', 
    '视觉', '网页', '链接', 'url', '网站', 'github', 'gitlab'
  ];
  
  const lowerMsg = message.toLowerCase();
  return mcpKeywords.some(keyword => lowerMsg.includes(keyword));
}

// 调用Anthropic Claude API
async function callAnthropicApi(message) {
  try {
    const response = await axios.post(config.anthropicApi.endpoint, {
      model: config.anthropicApi.model || 'claude-3-5-sonnet-20241022',
      messages: [{ role: 'user', content: message }],
      max_tokens: 1024,
      temperature: 0.7
    }, {
      headers: {
        'x-api-key': config.anthropicApi.apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      timeout: 30000
    });

    return response.data.content[0].text;
  } catch (error) {
    console.error('Anthropic API调用失败:', error);
    if (error.response) {
      console.error('响应数据:', error.response.data);
      console.error('响应状态:', error.response.status);
    }
    throw error;
  }
}

// 调用智谱MCP服务
async function callZhipuMcpService(message) {
  if (!config.zhipuMcp.enabled) {
    throw new Error('Zhipu MCP服务未启用');
  }
  
  // 根据消息内容选择合适的工具
  let toolName = 'text_generator';
  let params = { prompt: message, model: 'glm-4' };
  
  if (message.toLowerCase().includes('搜索') || message.toLowerCase().includes('查找')) {
    toolName = 'web_search';
    params = { 
      query: message.replace(/搜索|查找/, '').trim(), 
      max_results: 5 
    };
  } else if (message.toLowerCase().includes('网页') || message.toLowerCase().includes('网站') || message.includes('http')) {
    toolName = 'web_reader';
    // 提取URL
    const urlMatch = message.match(/https?:\/\/[^\s]+/);
    if (urlMatch) {
      params = { url: urlMatch[0], summary: true };
    } else {
      params = { url: 'https://www.baidu.com', summary: true }; // 默认URL
    }
  } else if (message.toLowerCase().includes('仓库') || message.toLowerCase().includes('github') || message.toLowerCase().includes('gitlab')) {
    toolName = 'repo_analyzer';
    params = { 
      repo_url: 'https://github.com/clawdbot/clawdbot', // 示例仓库
      analyze_readme: true,
      analyze_structure: true
    };
  }
  
  const response = await axios.post(`${config.zhipuMcp.endpoint}/execute`, {
    tool: toolName,
    params: params
  });
  
  if (response.data.success) {
    if (toolName === 'web_search') {
      return `搜索结果：${response.data.result.answer.substring(0, 500)}...`;
    } else if (toolName === 'web_reader') {
      return `网页内容：${response.data.result.content.substring(0, 500)}...`;
    } else if (toolName === 'repo_analyzer') {
      return `仓库分析：${JSON.stringify(response.data.result.analysis, null, 2)}`;
    } else {
      return response.data.result.text || response.data.result.answer || 'MCP服务返回了结果';
    }
  } else {
    throw new Error(response.data.error || 'MCP服务调用失败');
  }
}

// 调用通用API
async function callGenericApi(message) {
  try {
    // 检测API类型并构建相应请求
    let payload = {
      model: config.genericApi.model || 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: message }],
      temperature: 0.7
    };
    
    // 确定最终的API端点
    let finalEndpoint = config.genericApi.endpoint;
    
    // 如果是阿里云百炼平台，则使用不同的请求格式和端点
    if (config.genericApi.endpoint.includes('dashscope.aliyuncs.com')) {
      payload = {
        model: config.genericApi.model || 'qwen-max',
        input: {
          messages: [{ role: 'user', content: message }]
        },
        parameters: {
          temperature: 0.7
        }
      };
      // 确保使用正确的阿里云API端点
      if (!config.genericApi.endpoint.includes('/v1/services/aigc/text-generation/generation') && 
          !config.genericApi.endpoint.includes('/v1/chat/completions')) {
        // 如果端点不包含已知的API路径，添加默认路径
        finalEndpoint = config.genericApi.endpoint.endsWith('/') ? 
          `${config.genericApi.endpoint}v1/services/aigc/text-generation/generation` : 
          `${config.genericApi.endpoint}/v1/services/aigc/text-generation/generation`;
      }
    }
    
    const response = await axios.post(finalEndpoint, payload, {
      headers: {
        'Authorization': `Bearer ${config.genericApi.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    // 根据API类型解析响应
    if (config.genericApi.endpoint.includes('dashscope.aliyuncs.com')) {
      // 阿里云百炼平台响应格式
      if (response.data.code) {
        // 如果有code字段，表示错误
        throw new Error(`API错误: ${response.data.message || '请求失败'}`);
      }
      return response.data.output.text;
    } else {
      // 标准OpenAI格式
      return response.data.choices[0].message.content;
    }
  } catch (error) {
    console.error('通用API调用失败:', error);
    if (error.response) {
      console.error('响应数据:', error.response.data);
      console.error('响应状态:', error.response.status);
    }
    throw error;
  }
}

// 处理图片消息
async function processImageMessage(data) {
  // 如果包含图片URL，可以发送给视觉模型处理
  if (data.imageUrl) {
    // 检查是否可以使用Anthropic Claude Vision API
    if (config.anthropicApi.apiKey) {
      try {
        const response = await callAnthropicVisionApi(data.imageUrl, data.content || '请分析这张图片');
        return response;
      } catch (error) {
        console.error('调用Anthropic Vision API失败:', error);
      }
    }
    
    return `已收到图片，正在分析中...图片已记录到记忆系统。`;
  }
  return '已收到图片消息，已记录到记忆系统。';
}

// 调用Anthropic Vision API
async function callAnthropicVisionApi(imageUrl, prompt) {
  try {
    const response = await axios.post(config.anthropicApi.endpoint, {
      model: config.anthropicApi.model || 'claude-3-5-sonnet-20241022',
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'url', media_type: 'image/jpeg', url: imageUrl } },
          { type: 'text', text: prompt }
        ]
      }],
      max_tokens: 1024,
      temperature: 0.7
    }, {
      headers: {
        'x-api-key': config.anthropicApi.apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      timeout: 30000
    });

    return response.data.content[0].text;
  } catch (error) {
    console.error('Anthropic Vision API调用失败:', error);
    if (error.response) {
      console.error('响应数据:', error.response.data);
      console.error('响应状态:', error.response.status);
    }
    throw error;
  }
}

// 处理音频消息
async function processAudioMessage(data) {
  return '已收到音频消息，已记录到记忆系统。';
}

// 处理视频消息
async function processVideoMessage(data) {
  return '已收到视频消息，已记录到记忆系统。';
}

// API路由

// 获取配置
app.get('/api/config', (req, res) => {
  // 不返回敏感信息
  const publicConfig = {
    anthropicApi: {
      hasApiKey: !!config.anthropicApi.apiKey
    },
    zhipuMcp: config.zhipuMcp,
    dingtalk: config.dingtalk,
    hasGenericApiKey: !!config.genericApi.apiKey
  };
  res.json(publicConfig);
});

// 更新配置
app.post('/api/config', (req, res) => {
  const { genericApi, anthropicApi, zhipuMcp, dingtalk } = req.body;
  
  if (genericApi) {
    config.genericApi = { ...config.genericApi, ...genericApi };
  }
  if (anthropicApi) {
    config.anthropicApi = { ...config.anthropicApi, ...anthropicApi };
  }
  if (zhipuMcp) {
    config.zhipuMcp = { ...config.zhipuMcp, ...zhipuMcp };
  }
  if (dingtalk) {
    config.dingtalk = { ...config.dingtalk, ...dingtalk };
  }
  
  // 保存配置到文件
  const configDir = path.join(__dirname, '../config');
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  
  res.json({ success: true, message: '配置已更新' });
});

// 获取记忆摘要
app.get('/api/memory/summary', (req, res) => {
  res.json(memorySystem.getMemorySummary());
});

// 获取历史对话
app.get('/api/history', (req, res) => {
  const history = [...memorySystem.shortTerm];
  res.json(history);
});

// 手动总结当天对话
app.post('/api/memory/summarize', (req, res) => {
  try {
    const summary = memorySystem.summarizeToday();
    res.json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 上传文件接口
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '没有文件被上传' });
  }
  
  res.json({
    success: true,
    filename: req.file.filename,
    path: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname
  });
});

// 主页路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`智能助理服务器运行在 http://localhost:${PORT}`);
  console.log('WebSocket服务器运行在 ws://localhost:8080');
  console.log('支持的服务:');
  console.log('- Anthropic Claude API (优先)');
  console.log('- 通用API (如OpenAI等)');
  console.log('- 智谱MCP服务');
});