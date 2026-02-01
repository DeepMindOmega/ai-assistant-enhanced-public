// Main application module

import AssistantApiClient from './utils/api.js';
import DomUtils from './utils/dom.js';
import VoiceUtils from './utils/voice.js';
import WebSocketService from './utils/websocket.js';
import NotificationUtils from './utils/notification.js';

class SmartAssistantApp {
  constructor() {
    this.apiClient = new AssistantApiClient();
    this.domUtils = new DomUtils();
    this.voiceUtils = new VoiceUtils();
    this.notification = NotificationUtils;
    this.wsService = null;
    
    this.currentAttachments = [];
    this.isListening = false;
    this.recognition = null;
    
    this.initializeElements();
    this.initializeServices();
    this.bindEvents();
    this.loadInitialData();
  }

  initializeElements() {
    // Store references to DOM elements
    this.elements = {
      // Main containers
      messageInput: DomUtils.findById('message-input'),
      chatMessages: DomUtils.findById('chat-messages'),
      sendBtn: DomUtils.findById('send-btn'),
      
      // Configuration inputs
      anthropicApiKey: DomUtils.findById('anthropic-api-key'),
      anthropicEndpoint: DomUtils.findById('anthropic-api-endpoint'),
      anthropicModel: DomUtils.findById('anthropic-model'),
      genericApiKey: DomUtils.findById('generic-api-key'),
      genericEndpoint: DomUtils.findById('generic-api-endpoint'),
      genericModel: DomUtils.findById('generic-model'),
      mcpEnabled: DomUtils.findById('zhipu-mcp-enabled'),
      mcpEndpoint: DomUtils.findById('zhipu-mcp-endpoint'),
      dingtalkEnabled: DomUtils.findById('dingtalk-enabled'),
      saveConfigBtn: DomUtils.findById('save-config-btn'),
      
      // Toolbar buttons
      textModeBtn: DomUtils.findById('text-mode'),
      voiceModeBtn: DomUtils.findById('voice-mode'),
      imageUploadBtn: DomUtils.findById('image-upload'),
      videoUploadBtn: DomUtils.findById('video-upload'),
      
      // Memory stats
      shortTermCount: DomUtils.findById('short-term-count'),
      todayCount: DomUtils.findById('today-count'),
      longTermCount: DomUtils.findById('long-term-count'),
      summarizeBtn: DomUtils.findById('summarize-btn'),
      
      // Attachment preview
      attachmentPreview: DomUtils.findById('attachment-preview'),
      
      // Status indicators
      connectionStatus: DomUtils.findById('connection-status'),
      statusText: DomUtils.findById('status-text')
    };
    
    // Create voice controls
    this.createVoiceControls();
  }

  createVoiceControls() {
    // Create voice controls container
    this.voiceControlsContainer = DomUtils.createElement('div', 'voice-controls');
    
    // Create voice button
    this.voiceBtn = DomUtils.createElement('button', 'voice-btn');
    this.voiceBtn.innerHTML = '🎤';
    this.voiceBtn.title = '点击开始说话';
    
    // Create voice wave visualization
    this.voiceWaveContainer = DomUtils.createElement('div', 'voice-wave');
    for (let i = 0; i < 5; i++) {
      const bar = DomUtils.createElement('div', 'voice-bar');
      bar.style.setProperty('--i', i);
      DomUtils.appendChild(this.voiceWaveContainer, bar);
    }
    this.voiceWaveContainer.style.display = 'none';
    
    // Add to DOM
    DomUtils.appendChild(this.voiceControlsContainer, this.voiceBtn);
    DomUtils.appendChild(this.voiceControlsContainer, this.voiceWaveContainer);
    
    // Insert after input container
    const inputContainer = DomUtils.findBySelector('.input-container');
    if (inputContainer && inputContainer.parentNode) {
      inputContainer.parentNode.insertBefore(this.voiceControlsContainer, inputContainer.nextSibling);
    }
  }

  initializeServices() {
    // Initialize WebSocket service
    this.wsService = new WebSocketService('ws://localhost:8080');
    this.wsService.on('open', () => this.handleWebSocketOpen());
    this.wsService.on('message', (data) => this.handleWebSocketMessage(data));
    this.wsService.on('close', () => this.handleWebSocketClose());
    this.wsService.on('error', (error) => this.handleWebSocketError(error));
    this.wsService.connect();
    
    // Initialize voice recognition if supported
    if (this.voiceUtils.isSupported.speechRecognition) {
      this.setupVoiceRecognition();
    } else {
      this.voiceBtn.disabled = true;
      this.voiceBtn.title = '浏览器不支持语音识别';
    }
  }

  setupVoiceRecognition() {
    try {
      this.recognition = this.voiceUtils.createSpeechRecognition();
      
      this.recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript) {
          this.elements.messageInput.value += transcript;
          this.adjustTextareaHeight();
        }
      };

      this.recognition.onerror = (event) => {
        console.error('语音识别错误:', event.error);
        this.stopListening();
        this.notification.showError(`语音识别错误: ${event.error}`);
      };

      this.recognition.onend = () => {
        this.stopListening();
      };
    } catch (error) {
      console.error('初始化语音识别失败:', error);
      this.notification.showError('初始化语音识别失败');
    }
  }

  bindEvents() {
    // Message sending
    DomUtils.on(this.elements.sendBtn, 'click', () => this.sendMessage());
    DomUtils.on(this.elements.messageInput, 'keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // Configuration
    DomUtils.on(this.elements.saveConfigBtn, 'click', () => this.saveConfig());
    DomUtils.on(DomUtils.findById('test-anthropic-btn'), 'click', () => this.testAnthropicApi());
    DomUtils.on(DomUtils.findById('test-generic-btn'), 'click', () => this.testGenericApi());

    // Input mode switching
    DomUtils.on(this.elements.textModeBtn, 'click', () => this.switchInputMode('text'));
    DomUtils.on(this.elements.voiceModeBtn, 'click', () => this.switchInputMode('voice'));

    // File uploading
    DomUtils.on(this.elements.imageUploadBtn, 'click', () => this.uploadFile('image'));
    DomUtils.on(this.elements.videoUploadBtn, 'click', () => this.uploadFile('video'));

    // Memory actions
    DomUtils.on(this.elements.summarizeBtn, 'click', () => this.summarizeToday());

    // Voice controls
    DomUtils.on(this.voiceBtn, 'click', () => {
      if (this.isListening) {
        this.stopListening();
      } else {
        this.startListening();
      }
    });

    // Auto-adjust textarea height
    DomUtils.on(this.elements.messageInput, 'input', () => {
      this.adjustTextareaHeight();
    });
  }

  async loadInitialData() {
    await this.loadConfig();
    await this.updateMemoryStats();
    
    // Refresh stats periodically
    setInterval(() => {
      this.updateMemoryStats();
    }, 30000);
  }

  handleWebSocketOpen() {
    this.updateConnectionStatus(true);
    this.notification.showInfo('WebSocket连接已建立');
  }

  handleWebSocketMessage(data) {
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

  handleWebSocketClose() {
    this.updateConnectionStatus(false);
    this.notification.showInfo('WebSocket连接已断开，正在重连...');
  }

  handleWebSocketError(error) {
    console.error('WebSocket错误:', error);
    this.updateConnectionStatus(false);
    this.notification.showError('WebSocket连接错误');
  }

  updateConnectionStatus(isConnected) {
    if (isConnected) {
      DomUtils.setAttribute(this.elements.connectionStatus, 'style', 'color: #27ae60;');
      DomUtils.setText(this.elements.statusText, '已连接');
    } else {
      DomUtils.setAttribute(this.elements.connectionStatus, 'style', 'color: #e74c3c;');
      DomUtils.setText(this.elements.statusText, '连接中...');
    }
  }

  sendMessage() {
    const message = this.elements.messageInput.value.trim();
    if (!message && this.currentAttachments.length === 0) {
      return;
    }

    // Display user message
    this.displayMessage(message, 'user');

    // Prepare data to send
    let sendData = {
      content: message,
      timestamp: new Date().toISOString()
    };

    // Add attachment info if present
    if (this.currentAttachments.length > 0) {
      const attachment = this.currentAttachments[0]; // Simplified: take first attachment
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

    // Send via WebSocket
    const sent = this.wsService.send(sendData);
    if (!sent) {
      this.displayMessage('无法连接到服务器，请稍后重试。', 'bot');
    }

    // Clear input and attachments
    this.elements.messageInput.value = '';
    this.currentAttachments = [];
    DomUtils.removeClass(this.elements.attachmentPreview, 'active');
    DomUtils.clearElement(this.elements.attachmentPreview);
    this.adjustTextareaHeight();
  }

  async displayMessage(content, sender) {
    const messageDiv = DomUtils.createElement('div', `message ${sender}-message`);
    
    const avatar = sender === 'user' ? '👤' : '🤖';
    let contentHtml = '';

    if (typeof content === 'string') {
      // Process links and newlines
      let processedContent = content
        .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>')
        .replace(/\n/g, '<br>');
      
      contentHtml = `<p>${processedContent}</p>`;
    } else if (typeof content === 'object') {
      contentHtml = `<pre>${JSON.stringify(content, null, 2)}</pre>`;
    }

    DomUtils.setHtml(messageDiv, `
      <div class="avatar">${avatar}</div>
      <div class="content">${contentHtml}</div>
    `);

    DomUtils.appendChild(this.elements.chatMessages, messageDiv);
    DomUtils.scrollToBottom(this.elements.chatMessages);
    
    // Speak bot responses if possible
    if (sender === 'bot') {
      this.voiceUtils.speakTextIfPossible(content);
    }
  }

  showLoadingIndicator() {
    const loadingDiv = DomUtils.createElement('div', 'message bot-message');
    DomUtils.setAttribute(loadingDiv, 'id', 'loading-indicator');
    
    DomUtils.setHtml(loadingDiv, `
      <div class="avatar">⏳</div>
      <div class="content">
        <div class="loading-dots">
          <div class="loading-dot"></div>
          <div class="loading-dot"></div>
          <div class="loading-dot"></div>
        </div>
      </div>
    `);

    DomUtils.appendChild(this.elements.chatMessages, loadingDiv);
    DomUtils.scrollToBottom(this.elements.chatMessages);
  }

  hideLoadingIndicator() {
    const loadingIndicator = DomUtils.findById('loading-indicator');
    if (loadingIndicator) {
      DomUtils.removeElement(loadingIndicator);
    }
  }

  async saveConfig() {
    const config = {
      anthropicApi: {
        apiKey: this.elements.anthropicApiKey.value,
        endpoint: this.elements.anthropicEndpoint.value,
        model: this.elements.anthropicModel.value
      },
      genericApi: {
        apiKey: this.elements.genericApiKey.value,
        endpoint: this.elements.genericEndpoint.value,
        model: this.elements.genericModel.value
      },
      zhipuMcp: {
        enabled: this.elements.mcpEnabled.checked,
        endpoint: this.elements.mcpEndpoint.value
      },
      dingtalk: {
        enabled: this.elements.dingtalkEnabled.checked
      }
    };

    try {
      const result = await this.apiClient.updateConfig(config);
      
      if (result.success) {
        this.notification.showSuccess('配置已保存');
      } else {
        this.notification.showError(`配置保存失败: ${result.message}`);
      }
    } catch (error) {
      this.notification.showError(`保存配置时出错: ${error.message}`);
    }
  }

  async testAnthropicApi() {
    const apiKey = this.elements.anthropicApiKey.value;
    const endpoint = this.elements.anthropicEndpoint.value;
    const model = this.elements.anthropicModel.value;

    if (!apiKey) {
      this.notification.showError('请输入Anthropic API密钥');
      return;
    }

    this.notification.showInfo('正在测试Anthropic API...');
    
    try {
      const result = await this.apiClient.testAnthropicApi(apiKey, endpoint, model);
      
      if (result.success) {
        this.notification.showSuccess(`✅ Anthropic API测试成功！模型: ${result.model}`);
      } else {
        this.notification.showError(`❌ Anthropic API测试失败: ${result.message}`);
      }
    } catch (error) {
      this.notification.showError(`测试请求失败: ${error.message}`);
    }
  }

  async testGenericApi() {
    const apiKey = this.elements.genericApiKey.value;
    const endpoint = this.elements.genericEndpoint.value;
    const model = this.elements.genericModel.value;

    if (!apiKey || !endpoint) {
      this.notification.showError('请输入API密钥和端点');
      return;
    }

    this.notification.showInfo('正在测试通用API...');
    
    try {
      const result = await this.apiClient.testGenericApi(apiKey, endpoint, model);
      
      if (result.success) {
        this.notification.showSuccess(`✅ 通用API测试成功！模型: ${result.model}`);
      } else {
        this.notification.showError(`❌ 通用API测试失败: ${result.message}`);
      }
    } catch (error) {
      this.notification.showError(`测试请求失败: ${error.message}`);
    }
  }

  async loadConfig() {
    try {
      const config = await this.apiClient.getConfig();
      
      // Update UI with config values
      this.elements.anthropicApiKey.value = config.anthropicApi?.apiKey || '';
      this.elements.anthropicEndpoint.value = config.anthropicApi?.endpoint || 'https://api.anthropic.com/v1/messages';
      this.elements.anthropicModel.value = config.anthropicApi?.model || 'claude-3-5-sonnet-20241022';
      this.elements.genericApiKey.value = config.genericApi?.apiKey || '';
      this.elements.genericEndpoint.value = config.genericApi?.endpoint || '';
      this.elements.genericModel.value = config.genericApi?.model || '';
      this.elements.mcpEnabled.checked = config.zhipuMcp?.enabled || false;
      this.elements.mcpEndpoint.value = config.zhipuMcp?.endpoint || 'http://localhost:8000';
      this.elements.dingtalkEnabled.checked = config.dingtalk?.enabled || false;
    } catch (error) {
      console.error('加载配置失败:', error);
      this.notification.showError('加载配置失败');
    }
  }

  switchInputMode(mode) {
    // Remove active class from all buttons
    DomUtils.findAllBySelector('.tool-btn').forEach(btn => {
      DomUtils.removeClass(btn, 'active');
    });

    // Activate selected mode
    switch (mode) {
      case 'text':
        DomUtils.addClass(this.elements.textModeBtn, 'active');
        this.elements.messageInput.focus();
        break;
      case 'voice':
        DomUtils.addClass(this.elements.voiceModeBtn, 'active');
        this.startListening();
        break;
    }
  }

  startListening() {
    if (!this.recognition) {
      this.notification.showError('浏览器不支持语音识别');
      return;
    }

    try {
      this.recognition.start();
      this.isListening = true;
      DomUtils.addClass(this.voiceBtn, 'listening');
      this.voiceWaveContainer.style.display = 'flex';
      this.voiceBtn.innerHTML = '⏹️';
      this.voiceBtn.title = '点击停止录音';
      this.notification.showInfo('开始语音输入...');
    } catch (error) {
      console.error('启动语音识别失败:', error);
      this.notification.showError(`启动语音识别失败: ${error.message}`);
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
    this.isListening = false;
    DomUtils.removeClass(this.voiceBtn, 'listening');
    this.voiceWaveContainer.style.display = 'none';
    this.voiceBtn.innerHTML = '🎤';
    this.voiceBtn.title = '点击开始说话';
  }

  async uploadFile(type) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : '*';
    input.multiple = false;

    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Validate file type
      if (type === 'image' && !file.type.startsWith('image/')) {
        this.notification.showError('请选择图片文件');
        return;
      }
      if (type === 'video' && !file.type.startsWith('video/')) {
        this.notification.showError('请选择视频文件');
        return;
      }

      await this.uploadSelectedFile(file);
    };

    input.click();
  }

  async uploadSelectedFile(file) {
    try {
      const result = await this.apiClient.uploadFile(file);

      if (result.success) {
        // Add to attachments list
        const attachment = {
          name: file.name,
          size: file.size,
          type: file.type,
          url: result.path,
          element: this.createAttachmentPreview(file, result.path)
        };

        this.currentAttachments.push(attachment);
        DomUtils.appendChild(this.elements.attachmentPreview, attachment.element);
        DomUtils.addClass(this.elements.attachmentPreview, 'active');
        
        this.notification.showSuccess('文件上传成功');
      } else {
        this.notification.showError(`文件上传失败: ${result.error}`);
      }
    } catch (error) {
      this.notification.showError(`上传文件时出错: ${error.message}`);
    }
  }

  createAttachmentPreview(file, url) {
    const container = DomUtils.createElement('div', 'attachment-item');

    if (file.type.startsWith('image/')) {
      const img = DomUtils.createElement('img');
      DomUtils.setAttribute(img, 'src', url);
      DomUtils.setAttribute(img, 'alt', file.name);
      DomUtils.appendChild(container, img);
    } else {
      const infoDiv = DomUtils.createElement('div', 'attachment-info');
      DomUtils.setText(infoDiv, file.name);
      DomUtils.appendChild(container, infoDiv);
    }

    // Add remove button
    const removeBtn = DomUtils.createElement('div', 'remove-attachment');
    DomUtils.setText(removeBtn, '×');
    DomUtils.on(removeBtn, 'click', () => {
      DomUtils.removeElement(container);
      this.currentAttachments = this.currentAttachments.filter(att => att.url !== url);
      if (this.currentAttachments.length === 0) {
        DomUtils.removeClass(this.elements.attachmentPreview, 'active');
      }
    });
    
    DomUtils.appendChild(container, removeBtn);

    return container;
  }

  async summarizeToday() {
    try {
      const result = await this.apiClient.summarizeToday();

      if (result.success) {
        this.notification.showSuccess('今日对话已总结');
        this.displayMessage(`今日对话总结：\n主题: ${result.summary.summary.topics.join(', ')}\n要点: ${result.summary.summary.importantPoints.join('; ')}`, 'bot');
      } else {
        this.notification.showError(`总结失败: ${result.error}`);
      }
    } catch (error) {
      this.notification.showError(`总结时出错: ${error.message}`);
    }
  }

  async updateMemoryStats() {
    try {
      const stats = await this.apiClient.getMemorySummary();
      
      DomUtils.setText(this.elements.shortTermCount, stats.shortTermCount || 0);
      DomUtils.setText(this.elements.todayCount, stats.todayConversations || 0);
      DomUtils.setText(this.elements.longTermCount, stats.longTermCount || 0);
    } catch (error) {
      console.error('更新记忆统计失败:', error);
    }
  }

  adjustTextareaHeight() {
    this.elements.messageInput.style.height = 'auto';
    this.elements.messageInput.style.height = Math.min(this.elements.messageInput.scrollHeight, 150) + 'px';
  }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.assistant = new SmartAssistantApp();
});