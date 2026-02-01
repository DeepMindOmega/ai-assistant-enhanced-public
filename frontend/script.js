// 智能助理前端脚本

class SmartAssistant {
  constructor() {
    this.ws = null;
    this.isConnected = false;
    this.currentAttachments = [];
    this.isListening = false;
    this.recognition = null;
    this.synthesis = null;
    this.initializeElements();
    this.initializeVoiceFeatures();
    this.bindEvents();
    this.connectWebSocket();
    this.loadConfig();
    this.updateMemoryStats();
  }

  initializeElements() {
    // 输入和按钮
    this.messageInput = document.getElementById('message-input');
    this.chatMessages = document.getElementById('chat-messages');
    this.sendBtn = document.getElementById('send-btn');
    
    // 配置元素
    this.anthropicApiKeyInput = document.getElementById('anthropic-api-key');
    this.anthropicApiEndpointInput = document.getElementById('anthropic-api-endpoint');
    this.anthropicModelInput = document.getElementById('anthropic-model');
    this.apiKeyInput = document.getElementById('generic-api-key');
    this.apiEndpointInput = document.getElementById('generic-api-endpoint');
    this.modelInput = document.getElementById('generic-model');
    this.mcpEnabledCheckbox = document.getElementById('zhipu-mcp-enabled');
    this.mcpEndpointInput = document.getElementById('zhipu-mcp-endpoint');
    this.dingtalkEnabledCheckbox = document.getElementById('dingtalk-enabled');
    this.saveConfigBtn = document.getElementById('save-config-btn');
    
    // 工具栏
    this.textModeBtn = document.getElementById('text-mode');
    this.voiceModeBtn = document.getElementById('voice-mode');
    this.imageUploadBtn = document.getElementById('image-upload');
    this.videoUploadBtn = document.getElementById('video-upload');
    
    // 记忆系统
    this.shortTermCount = document.getElementById('short-term-count');
    this.todayCount = document.getElementById('today-count');
    this.longTermCount = document.getElementById('long-term-count');
    this.summarizeBtn = document.getElementById('summarize-btn');
    
    // 附件预览
    this.attachmentPreview = document.getElementById('attachment-preview');
    
    // 语音控制元素
    this.voiceControlsContainer = document.createElement('div');
    this.voiceControlsContainer.className = 'voice-controls';
    this.voiceBtn = document.createElement('button');
    this.voiceBtn.className = 'voice-btn';
    this.voiceBtn.innerHTML = '🎤';
    this.voiceBtn.title = '点击开始说话';
    this.voiceWaveContainer = document.createElement('div');
    this.voiceWaveContainer.className = 'voice-wave';
    // 创建波形条
    for (let i = 0; i < 5; i++) {
      const bar = document.createElement('div');
      bar.className = 'voice-bar';
      bar.style.setProperty('--i', i);
      this.voiceWaveContainer.appendChild(bar);
    }
    this.voiceWaveContainer.style.display = 'none';
    this.voiceControlsContainer.appendChild(this.voiceBtn);
    this.voiceControlsContainer.appendChild(this.voiceWaveContainer);
    
    // 将语音控件添加到输入区域
    const inputContainer = document.querySelector('.input-container');
    inputContainer.parentNode.insertBefore(this.voiceControlsContainer, inputContainer.nextSibling);
  }

  initializeVoiceFeatures() {
    // 初始化语音识别
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.lang = 'zh-CN'; // 默认中文

      this.recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript) {
          this.messageInput.value += transcript;
          this.adjustTextareaHeight();
        }
      };

      this.recognition.onerror = (event) => {
        console.error('语音识别错误:', event.error);
        this.stopListening();
        this.showMessage(`语音识别错误: ${event.error}`, 'error');
      };

      this.recognition.onend = () => {
        this.stopListening();
      };
    } else {
      console.warn('浏览器不支持语音识别');
      this.voiceBtn.disabled = true;
      this.voiceBtn.title = '浏览器不支持语音识别';
    }

    // 初始化语音合成
    if ('speechSynthesis' in window) {
      this.synthesis = window.speechSynthesis;
    } else {
      console.warn('浏览器不支持语音合成');
    }
  }

  bindEvents() {
    // 发送消息
    this.sendBtn.addEventListener('click', () => this.sendMessage());
    this.messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // 配置保存
    this.saveConfigBtn.addEventListener('click', () => this.saveConfig());

    // API测试按钮
    document.getElementById('test-anthropic-btn').addEventListener('click', () => this.testAnthropicApi());
    document.getElementById('test-generic-btn').addEventListener('click', () => this.testGenericApi());

    // 工具栏切换
    this.textModeBtn.addEventListener('click', () => this.switchInputMode('text'));
    this.voiceModeBtn.addEventListener('click', () => this.switchInputMode('voice'));
    this.imageUploadBtn.addEventListener('click', () => this.uploadFile('image'));
    this.videoUploadBtn.addEventListener('click', () => this.uploadFile('video'));

    // 记忆总结
    this.summarizeBtn.addEventListener('click', () => this.summarizeToday());

    // 语音按钮事件
    if (this.voiceBtn) {
      this.voiceBtn.addEventListener('click', () => {
        if (this.isListening) {
          this.stopListening();
        } else {
          this.startListening();
        }
      });
    }
  }

  startListening() {
    if (!this.recognition) {
      this.showMessage('浏览器不支持语音识别', 'error');
      return;
    }

    try {
      this.recognition.start();
      this.isListening = true;
      this.voiceBtn.classList.add('listening');
      this.voiceWaveContainer.style.display = 'flex';
      this.voiceBtn.innerHTML = '⏹️';
      this.voiceBtn.title = '点击停止录音';
      this.showMessage('开始语音输入...', 'info');
    } catch (error) {
      console.error('启动语音识别失败:', error);
      this.showMessage('启动语音识别失败: ' + error.message, 'error');
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
    this.isListening = false;
    this.voiceBtn.classList.remove('listening');
    this.voiceWaveContainer.style.display = 'none';
    this.voiceBtn.innerHTML = '🎤';
    this.voiceBtn.title = '点击开始说话';
  }

  speakText(text) {
    if (!this.synthesis) {
      console.warn('浏览器不支持语音合成');
      return;
    }

    // 取消之前的语音
    if (this.synthesis.speaking) {
      this.synthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onend = () => {
      console.log('语音合成结束');
    };

    utterance.onerror = (event) => {
      console.error('语音合成错误:', event);
    };

    this.synthesis.speak(utterance);
  }

  connectWebSocket() {
    try {
      this.ws = new WebSocket('ws://localhost:8080');
      
      this.ws.onopen = () => {
        this.isConnected = true;
        this.updateConnectionStatus(true);
        console.log('WebSocket连接已建立');
      };

      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        this.handleWsMessage(data);
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.updateConnectionStatus(false);
        console.log('WebSocket连接已关闭');
        // 尝试重连
        setTimeout(() => this.connectWebSocket(), 3000);
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket错误:', error);
        this.updateConnectionStatus(false);
      };
    } catch (error) {
      console.error('WebSocket连接失败:', error);
      this.updateConnectionStatus(false);
    }
  }

  updateConnectionStatus(isConnected) {
    const statusIndicator = document.getElementById('connection-status');
    const statusText = document.getElementById('status-text');
    
    if (isConnected) {
      statusIndicator.style.color = '#27ae60';
      statusText.textContent = '已连接';
    } else {
      statusIndicator.style.color = '#e74c3c';
      statusText.textContent = '连接中...';
    }
  }

  sendMessage() {
    const message = this.messageInput.value.trim();
    if (!message && this.currentAttachments.length === 0) {
      return;
    }

    // 显示用户消息
    this.displayMessage(message, 'user');

    // 准备发送的数据
    let sendData = {
      content: message,
      timestamp: new Date().toISOString()
    };

    // 如果有附件，添加附件信息
    if (this.currentAttachments.length > 0) {
      const attachment = this.currentAttachments[0]; // 简化处理，只取第一个
      if (attachment.type.startsWith('image/')) {
        sendData.type = 'image';
        sendData.imageUrl = attachment.url;
      } else if (attachment.type.startsWith('video/')) {
        sendData.type = 'video';
        sendData.videoUrl = attachment.url;
      } else if (attachment.type.startsWith('audio/')) {
        sendData.type = 'audio';
        sendData.audioUrl = attachment.url;
      } else {
        sendData.type = 'file';
        sendData.fileInfo = {
          name: attachment.name,
          size: attachment.size,
          type: attachment.type
        };
      }
    } else {
      sendData.type = 'text';
    }

    // 通过WebSocket发送
    if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(sendData));
    } else {
      this.displayMessage('无法连接到服务器，请稍后重试。', 'bot');
    }

    // 清空输入框和附件
    this.messageInput.value = '';
    this.currentAttachments = [];
    this.attachmentPreview.classList.remove('active');
    this.attachmentPreview.innerHTML = '';
    
    // 调整输入框高度
    this.adjustTextareaHeight();
  }

  displayMessage(content, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    let avatar = sender === 'user' ? '👤' : '🤖';
    let contentHtml = '';

    // 处理不同类型的内容
    if (typeof content === 'string') {
      // 处理链接
      let processedContent = content
        .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>')
        .replace(/\n/g, '<br>');
      
      contentHtml = `<p>${processedContent}</p>`;
    } else if (typeof content === 'object') {
      contentHtml = `<pre>${JSON.stringify(content, null, 2)}</pre>`;
    }

    messageDiv.innerHTML = `
      <div class="avatar">${avatar}</div>
      <div class="content">${contentHtml}</div>
    `;

    this.chatMessages.appendChild(messageDiv);
    
    // 平滑滚动到底部
    this.scrollToBottom();
    
    // 如果是机器人回复，尝试语音播放
    if (sender === 'bot' && this.synthesis) {
      // 移除HTML标签，只保留文本
      const textContent = content.toString().replace(/<[^>]*>/g, '');
      // 简单过滤掉非中文/英文字符
      const cleanText = textContent.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]/gu, '');
      if (cleanText.trim() && cleanText.length < 500) { // 限制长度
        setTimeout(() => this.speakText(cleanText), 500);
      }
    }
  }

  scrollToBottom(smooth = false) {
    if (smooth) {
      // 平滑滚动到底部
      this.chatMessages.scrollTo({
        top: this.chatMessages.scrollHeight,
        behavior: 'smooth'
      });
    } else {
      // 立即滚动到底部
      this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }
  }

  handleWsMessage(data) {
    switch (data.type) {
      case 'response':
        this.displayMessage(data.content, 'bot');
        break;
      case 'error':
        this.displayMessage(`错误: ${data.content}`, 'bot');
        break;
      case 'loading':
        this.showLoadingIndicator();
        break;
      default:
        this.displayMessage(data.content || JSON.stringify(data), 'bot');
    }
  }

  showLoadingIndicator() {
    // 创建加载指示器
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message bot-message';
    loadingDiv.id = 'loading-indicator';
    
    loadingDiv.innerHTML = `
      <div class="avatar">⏳</div>
      <div class="content">
        <div class="loading-dots">
          <div class="loading-dot"></div>
          <div class="loading-dot"></div>
          <div class="loading-dot"></div>
        </div>
      </div>
    `;

    this.chatMessages.appendChild(loadingDiv);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  hideLoadingIndicator() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
      loadingIndicator.remove();
    }
  }

  async saveConfig() {
    const config = {
      anthropicApi: {
        apiKey: this.anthropicApiKeyInput.value,
        endpoint: this.anthropicApiEndpointInput.value,
        model: this.anthropicModelInput.value
      },
      genericApi: {
        apiKey: this.apiKeyInput.value,
        endpoint: this.apiEndpointInput.value,
        model: this.modelInput.value
      },
      zhipuMcp: {
        enabled: this.mcpEnabledCheckbox.checked,
        endpoint: this.mcpEndpointInput.value
      },
      dingtalk: {
        enabled: this.dingtalkEnabledCheckbox.checked
      }
    };

    try {
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      });

      const result = await response.json();
      
      if (result.success) {
        this.showMessage('配置已保存', 'success');
      } else {
        this.showMessage('配置保存失败: ' + result.message, 'error');
      }
    } catch (error) {
      this.showMessage('保存配置时出错: ' + error.message, 'error');
    }
  }

  async testAnthropicApi() {
    const apiKey = this.anthropicApiKeyInput.value;
    const endpoint = this.anthropicApiEndpointInput.value;
    const model = this.anthropicModelInput.value;

    if (!apiKey) {
      this.showMessage('请输入Anthropic API密钥', 'error');
      return;
    }

    this.showMessage('正在测试Anthropic API...', 'info');
    
    try {
      const response = await fetch('/api/test/anthropic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ apiKey, endpoint, model })
      });

      const result = await response.json();
      
      if (result.success) {
        this.showMessage(`✅ Anthropic API测试成功！模型: ${result.model}`, 'success');
      } else {
        this.showMessage(`❌ Anthropic API测试失败: ${result.message}`, 'error');
      }
    } catch (error) {
      this.showMessage('测试请求失败: ' + error.message, 'error');
    }
  }

  async testGenericApi() {
    const apiKey = this.apiKeyInput.value;
    const endpoint = this.apiEndpointInput.value;
    const model = this.modelInput.value;

    if (!apiKey || !endpoint) {
      this.showMessage('请输入API密钥和端点', 'error');
      return;
    }

    this.showMessage('正在测试通用API...', 'info');
    
    try {
      const response = await fetch('/api/test/generic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ apiKey, endpoint, model })
      });

      const result = await response.json();
      
      if (result.success) {
        this.showMessage(`✅ 通用API测试成功！模型: ${result.model}`, 'success');
      } else {
        this.showMessage(`❌ 通用API测试失败: ${result.message}`, 'error');
      }
    } catch (error) {
      this.showMessage('测试请求失败: ' + error.message, 'error');
    }
  }

  async loadConfig() {
    try {
      const response = await fetch('/api/config');
      const config = await response.json();
      
      // 更新UI - Anthropic API
      this.anthropicApiKeyInput.value = config.anthropicApi?.apiKey || '';
      this.anthropicApiEndpointInput.value = config.anthropicApi?.endpoint || 'https://api.anthropic.com/v1/messages';
      this.anthropicModelInput.value = config.anthropicApi?.model || 'claude-3-5-sonnet-20241022';
      
      // 更新UI - 通用API
      this.mcpEnabledCheckbox.checked = config.zhipuMcp?.enabled || false;
      this.mcpEndpointInput.value = config.zhipuMcp?.endpoint || 'http://localhost:8000';
      this.dingtalkEnabledCheckbox.checked = config.dingtalk?.enabled || false;
    } catch (error) {
      console.error('加载配置失败:', error);
    }
  }

  switchInputMode(mode) {
    // 移除所有激活状态
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.classList.remove('active');
    });

    // 激活当前模式
    switch (mode) {
      case 'text':
        this.textModeBtn.classList.add('active');
        this.messageInput.focus();
        break;
      case 'voice':
        this.voiceModeBtn.classList.add('active');
        this.startListening();
        break;
    }
  }

  uploadFile(type) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : '*';
    input.multiple = false;

    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // 验证文件类型
      if (type === 'image' && !file.type.startsWith('image/')) {
        this.showMessage('请选择图片文件', 'error');
        return;
      }
      if (type === 'video' && !file.type.startsWith('video/')) {
        this.showMessage('请选择视频文件', 'error');
        return;
      }

      // 上传文件
      this.uploadSelectedFile(file);
    };

    input.click();
  }

  async uploadSelectedFile(file) {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        // 添加到附件列表
        const attachment = {
          name: file.name,
          size: file.size,
          type: file.type,
          url: result.path,
          element: this.createAttachmentPreview(file, result.path)
        };

        this.currentAttachments.push(attachment);
        this.attachmentPreview.appendChild(attachment.element);
        this.attachmentPreview.classList.add('active');
        
        this.showMessage('文件上传成功', 'success');
      } else {
        this.showMessage('文件上传失败: ' + result.error, 'error');
      }
    } catch (error) {
      this.showMessage('上传文件时出错: ' + error.message, 'error');
    }
  }

  createAttachmentPreview(file, url) {
    const container = document.createElement('div');
    container.className = 'attachment-item';

    if (file.type.startsWith('image/')) {
      const img = document.createElement('img');
      img.src = url;
      img.alt = file.name;
      container.appendChild(img);
    } else {
      const infoDiv = document.createElement('div');
      infoDiv.className = 'attachment-info';
      infoDiv.textContent = file.name;
      container.appendChild(infoDiv);
    }

    // 删除按钮
    const removeBtn = document.createElement('div');
    removeBtn.className = 'remove-attachment';
    removeBtn.textContent = '×';
    removeBtn.onclick = () => {
      container.remove();
      this.currentAttachments = this.currentAttachments.filter(att => att.url !== url);
      if (this.currentAttachments.length === 0) {
        this.attachmentPreview.classList.remove('active');
      }
    };
    container.appendChild(removeBtn);

    return container;
  }

  async summarizeToday() {
    try {
      const response = await fetch('/api/memory/summarize', {
        method: 'POST'
      });

      const result = await response.json();

      if (result.success) {
        this.showMessage('今日对话已总结', 'success');
        this.displayMessage(`今日对话总结：\n主题: ${result.summary.summary.topics.join(', ')}\n要点: ${result.summary.summary.importantPoints.join('; ')}`, 'bot');
      } else {
        this.showMessage('总结失败: ' + result.error, 'error');
      }
    } catch (error) {
      this.showMessage('总结时出错: ' + error.message, 'error');
    }
  }

  async updateMemoryStats() {
    try {
      const response = await fetch('/api/memory/summary');
      const stats = await response.json();
      
      this.shortTermCount.textContent = stats.shortTermCount || 0;
      this.todayCount.textContent = stats.todayConversations || 0;
      this.longTermCount.textContent = stats.longTermCount || 0;
    } catch (error) {
      console.error('更新记忆统计失败:', error);
    }

    // 每30秒更新一次
    setTimeout(() => this.updateMemoryStats(), 30000);
  }

  adjustTextareaHeight() {
    this.messageInput.style.height = 'auto';
    this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 150) + 'px';
  }

  showMessage(text, type = 'info') {
    // 创建临时消息元素
    const messageEl = document.createElement('div');
    messageEl.textContent = text;
    messageEl.style.position = 'fixed';
    messageEl.style.bottom = '20px';
    messageEl.style.right = '20px';
    messageEl.style.padding = '12px 20px';
    messageEl.style.borderRadius = '8px';
    messageEl.style.color = 'white';
    messageEl.style.zIndex = '10000';
    messageEl.style.fontWeight = '500';
    messageEl.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    messageEl.style.animation = 'slideInRight 0.3s ease-out';
    
    // 根据类型设置颜色和图标
    let bgColor = '#3498db';
    switch (type) {
      case 'success':
        bgColor = 'linear-gradient(135deg, #00b09b, #96c93d)';
        messageEl.style.background = bgColor;
        break;
      case 'error':
        bgColor = 'linear-gradient(135deg, #ff416c, #ff4b2b)';
        messageEl.style.background = bgColor;
        break;
      case 'warning':
        bgColor = 'linear-gradient(135deg, #f9d423, #ff4e50)';
        messageEl.style.background = bgColor;
        break;
      default:
        messageEl.style.background = bgColor;
    }
    
    document.body.appendChild(messageEl);
    
    // 3秒后移除
    setTimeout(() => {
      if (document.body.contains(messageEl)) {
        messageEl.style.animation = 'slideOutRight 0.3s ease-in';
        setTimeout(() => {
          if (document.body.contains(messageEl)) {
            document.body.removeChild(messageEl);
          }
        }, 300);
      }
    }, 3000);
  }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  window.assistant = new SmartAssistant();
});

// 自动调整输入框高度
document.getElementById('message-input').addEventListener('input', function() {
  this.style.height = 'auto';
  this.style.height = Math.min(this.scrollHeight, 150) + 'px';
});

// 添加动画CSS
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOutRight {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);