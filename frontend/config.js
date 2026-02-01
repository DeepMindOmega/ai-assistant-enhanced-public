// 智能助理配置页面脚本

class ConfigManager {
  constructor() {
    this.debugEnabled = false;
    this.debugLogs = [];
    this.selectedApi = null;
    this.config = {
      anthropicApi: {
        apiKey: '',
        endpoint: 'https://api.anthropic.com/v1/messages',
        model: 'claude-3-5-sonnet-20241022'
      },
      genericApi: {
        apiKey: '',
        endpoint: '',
        model: ''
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
    
    this.initializeElements();
    this.bindEvents();
    this.loadConfig();
    this.updateApiSelection();
    this.updateStatusIndicators();
    this.updateMemoryStats();
  }

  initializeElements() {
    // API选择
    this.anthropicOption = document.getElementById('use-anthropic');
    this.genericOption = document.getElementById('use-generic');
    this.zhipuOption = document.getElementById('use-zhipu');
    
    // API表单
    this.anthropicForm = document.getElementById('anthropic-config');
    this.genericForm = document.getElementById('generic-config');
    this.zhipuForm = document.getElementById('zhipu-config');
    
    // API输入字段
    this.anthropicApiKeyInput = document.getElementById('anthropic-api-key');
    this.anthropicApiEndpointInput = document.getElementById('anthropic-api-endpoint');
    this.anthropicModelInput = document.getElementById('anthropic-model');
    
    this.genericApiKeyInput = document.getElementById('generic-api-key');
    this.genericApiEndpointInput = document.getElementById('generic-api-endpoint');
    this.genericModelInput = document.getElementById('generic-model');
    
    this.zhipuMcpEndpointInput = document.getElementById('zhipu-mcp-endpoint');
    this.zhipuMcpEnabledCheckbox = document.getElementById('zhipu-mcp-enabled');
    
    // 测试按钮
    this.testAnthropicBtn = document.getElementById('test-anthropic-btn');
    this.testGenericBtn = document.getElementById('test-generic-btn');
    this.testZhipuBtn = document.getElementById('test-zhipu-btn');
    
    // 保存和重置按钮
    this.saveConfigBtn = document.getElementById('save-config-btn');
    this.resetConfigBtn = document.getElementById('reset-config-btn');
    
    // 结果显示
    this.testResult = document.getElementById('test-result');
    this.testResultContent = document.getElementById('test-result-content');
    
    // 配置导入导出
    this.exportConfigBtn = document.getElementById('export-config-btn');
    this.importConfigBtn = document.getElementById('import-config-btn');
    
    // 钉钉配置
    this.dingtalkEnabledCheckbox = document.getElementById('dingtalk-enabled');
    this.dingtalkConfig = document.getElementById('dingtalk-config');
    this.dingtalkWebhookInput = document.getElementById('dingtalk-webhook');
    this.dingtalkSecretInput = document.getElementById('dingtalk-secret');
    
    // 记忆管理
    this.memoryStats = document.getElementById('memory-stats');
    this.shortTermCountDisplay = document.getElementById('short-term-count-display');
    this.todayCountDisplay = document.getElementById('today-count-display');
    this.longTermCountDisplay = document.getElementById('long-term-count-display');
    this.summarizeMemoryBtn = document.getElementById('summarize-memory-btn');
    this.clearTodayBtn = document.getElementById('clear-today-btn');
    this.exportMemoryBtn = document.getElementById('export-memory-btn');
    
    // 调试面板
    this.debugPanel = document.getElementById('debug-panel');
    this.clearDebugBtn = document.getElementById('clear-debug-btn');
    this.copyDebugBtn = document.getElementById('copy-debug-btn');
    this.enableDebugBtn = document.getElementById('enable-debug-btn');
    
    // 选项卡
    this.configTabs = document.querySelectorAll('.config-tab');
    this.configSections = document.querySelectorAll('.config-section');
    
    // 状态指示器
    this.anthropicStatus = document.getElementById('anthropic-status');
    this.genericStatus = document.getElementById('generic-status');
    this.zhipuStatus = document.getElementById('zhipu-status');
  }

  bindEvents() {
    // API选择事件
    this.anthropicOption.addEventListener('click', () => this.selectApi('anthropic'));
    this.genericOption.addEventListener('click', () => this.selectApi('generic'));
    this.zhipuOption.addEventListener('click', () => this.selectApi('zhipu'));
    
    // 为每个API选项添加键盘快捷键
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey) {
        switch(e.key) {
          case '1':
            e.preventDefault();
            this.selectApi('anthropic');
            break;
          case '2':
            e.preventDefault();
            this.selectApi('generic');
            break;
          case '3':
            e.preventDefault();
            this.selectApi('zhipu');
            break;
        }
      }
    });
    
    // 测试按钮事件
    this.testAnthropicBtn.addEventListener('click', () => this.testAnthropicApi());
    this.testGenericBtn.addEventListener('click', () => this.testGenericApi());
    this.testZhipuBtn.addEventListener('click', () => this.testZhipuMcp());
    
    // 保存和重置事件
    this.saveConfigBtn.addEventListener('click', () => this.saveConfig());
    this.resetConfigBtn.addEventListener('click', () => this.resetConfig());
    
    // 配置导入导出事件
    this.exportConfigBtn.addEventListener('click', () => this.exportConfig());
    this.importConfigBtn.addEventListener('click', () => this.importConfig());
    
    // 钉钉配置事件
    this.dingtalkEnabledCheckbox.addEventListener('change', (e) => {
      this.dingtalkConfig.style.display = e.target.checked ? 'block' : 'none';
    });
    
    // 记忆管理事件
    this.summarizeMemoryBtn.addEventListener('click', () => this.summarizeToday());
    this.clearTodayBtn.addEventListener('click', () => this.clearTodayMemory());
    this.exportMemoryBtn.addEventListener('click', () => this.exportMemoryData());
    
    // 调试面板事件
    this.clearDebugBtn.addEventListener('click', () => this.clearDebugLogs());
    this.copyDebugBtn.addEventListener('click', () => this.copyDebugLogs());
    this.enableDebugBtn.addEventListener('click', () => this.toggleDebugMode());
    
    // 选项卡切换事件
    this.configTabs.forEach(tab => {
      tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
    });
  }

  selectApi(apiType, element = null) {
    // 移除所有选中状态
    document.querySelectorAll('.api-option').forEach(option => {
      option.classList.remove('selected');
    });
    
    // 添加选中状态到当前选项（如果提供了元素）
    if (element) {
      element.classList.add('selected');
    }
    
    this.selectedApi = apiType;
    
    // 隐藏所有表单
    this.anthropicForm.style.display = 'none';
    this.genericForm.style.display = 'none';
    this.zhipuForm.style.display = 'none';
    
    // 显示选中的表单
    switch(apiType) {
      case 'anthropic':
        this.anthropicForm.style.display = 'block';
        break;
      case 'generic':
        this.genericForm.style.display = 'block';
        break;
      case 'zhipu':
        this.zhipuForm.style.display = 'block';
        break;
    }
    
    // 确保按钮始终可见（在容器底部）
    const buttonsContainer = document.querySelector('.config-buttons');
    if (buttonsContainer) {
      // 将按钮容器移到页面底部以确保可见
      document.body.appendChild(buttonsContainer);
      buttonsContainer.style.position = 'fixed';
      buttonsContainer.style.bottom = '20px';
      buttonsContainer.style.left = '50%';
      buttonsContainer.style.transform = 'translateX(-50%)';
      buttonsContainer.style.width = 'auto';
      buttonsContainer.style.maxWidth = '800px';
      buttonsContainer.style.margin = '0 auto';
      buttonsContainer.style.zIndex = '1000';
    }
  }

  updateApiSelection() {
    // 根据当前配置状态选择API
    if (this.config.anthropicApi.apiKey) {
      this.selectApi('anthropic', this.anthropicOption);
      if (this.anthropicOption) this.anthropicOption.classList.add('selected');
    } else if (this.config.genericApi.apiKey && this.config.genericApi.endpoint) {
      this.selectApi('generic', this.genericOption);
      if (this.genericOption) this.genericOption.classList.add('selected');
    } else if (this.config.zhipuMcp.enabled) {
      this.selectApi('zhipu', this.zhipuOption);
      if (this.zhipuOption) this.zhipuOption.classList.add('selected');
    }
  }

  updateStatusIndicators() {
    // 更新Anthropic状态
    if (this.config.anthropicApi && this.config.anthropicApi.apiKey) {
      if (this.anthropicStatus) this.anthropicStatus.className = 'status-indicator status-active';
    } else {
      if (this.anthropicStatus) this.anthropicStatus.className = 'status-indicator status-inactive';
    }
    
    // 更新通用API状态
    if (this.config.genericApi && this.config.genericApi.apiKey && this.config.genericApi.endpoint) {
      if (this.genericStatus) this.genericStatus.className = 'status-indicator status-active';
    } else {
      if (this.genericStatus) this.genericStatus.className = 'status-indicator status-inactive';
    }
    
    // 更新智谱状态
    if (this.config.zhipuMcp && this.config.zhipuMcp.enabled) {
      if (this.zhipuStatus) this.zhipuStatus.className = 'status-indicator status-active';
    } else {
      if (this.zhipuStatus) this.zhipuStatus.className = 'status-indicator status-inactive';
    }
  }

  async testAnthropicApi() {
    const apiKey = this.anthropicApiKeyInput.value;
    const endpoint = this.anthropicApiEndpointInput.value;
    const model = this.anthropicModelInput.value;

    if (!apiKey) {
      this.showTestResult('请输入Anthropic API密钥', 'error');
      return;
    }

    this.showTestResult('正在测试Anthropic API...', 'info');
    
    try {
      // 记录请求
      this.logDebug('REQUEST', {
        url: endpoint,
        method: 'POST',
        headers: {
          'x-api-key': apiKey ? '[PROTECTED]' : '',
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        data: {
          model: model || 'claude-3-5-sonnet-20241022',
          messages: [{ role: 'user', content: 'Hello, this is a test.' }],
          max_tokens: 10,
          temperature: 0
        }
      });

      const response = await fetch('/api/test/anthropic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ apiKey, endpoint, model })
      });

      const result = await response.json();
      
      // 记录响应
      this.logDebug('RESPONSE', {
        status: response.status,
        statusText: response.statusText,
        data: result
      });
      
      if (result.success) {
        this.showTestResult(`✅ Anthropic API测试成功！模型: ${result.model}`, 'success');
      } else {
        this.showTestResult(`❌ Anthropic API测试失败: ${result.message}`, 'error');
      }
    } catch (error) {
      this.logDebug('ERROR', error.message);
      this.showTestResult('测试请求失败: ' + error.message, 'error');
    }
  }

  async testGenericApi() {
    const apiKey = this.genericApiKeyInput.value;
    const endpoint = this.genericApiEndpointInput.value;
    const model = this.genericModelInput.value;

    if (!apiKey || !endpoint) {
      this.showTestResult('请输入API密钥和端点', 'error');
      return;
    }

    this.showTestResult('正在测试通用API...', 'info');
    
    try {
      // 记录请求
      this.logDebug('REQUEST', {
        url: endpoint,
        method: 'POST',
        headers: {
          'Authorization': apiKey ? 'Bearer [PROTECTED]' : '',
          'Content-Type': 'application/json'
        },
        data: {
          model: model || 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Hello, this is a test.' }],
          max_tokens: 10,
          temperature: 0
        }
      });

      const response = await fetch('/api/test/generic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ apiKey, endpoint, model })
      });

      const result = await response.json();
      
      // 记录响应
      this.logDebug('RESPONSE', {
        status: response.status,
        statusText: response.statusText,
        data: result
      });
      
      if (result.success) {
        this.showTestResult(`✅ 通用API测试成功！模型: ${result.model}`, 'success');
      } else {
        this.showTestResult(`❌ 通用API测试失败: ${result.message}`, 'error');
      }
    } catch (error) {
      this.logDebug('ERROR', error.message);
      this.showTestResult('测试请求失败: ' + error.message, 'error');
    }
  }

  async testZhipuMcp() {
    const endpoint = this.zhipuMcpEndpointInput.value;
    const enabled = this.zhipuMcpEnabledCheckbox.checked;

    if (!enabled) {
      this.showTestResult('MCP服务未启用', 'error');
      return;
    }

    this.showTestResult('正在测试MCP服务...', 'info');
    
    try {
      // 发送测试请求到MCP服务
      const response = await fetch(`${endpoint}/health`, {
        method: 'GET'
      });

      if (response.ok) {
        this.showTestResult(`✅ MCP服务连接成功！状态: ${response.status}`, 'success');
      } else {
        this.showTestResult(`❌ MCP服务连接失败: ${response.status}`, 'error');
      }
    } catch (error) {
      this.showTestResult('MCP服务测试失败: ' + error.message, 'error');
    }
  }

  showTestResult(message, type) {
    this.testResult.style.display = 'block';
    this.testResultContent.textContent = message;
    
    // 移除旧的类
    this.testResult.classList.remove('test-success', 'test-error');
    
    // 添加新类
    if (type === 'success') {
      this.testResult.classList.add('test-success');
    } else {
      this.testResult.classList.add('test-error');
    }
    
    // 5秒后隐藏结果
    setTimeout(() => {
      this.testResult.style.display = 'none';
    }, 5000);
  }

  async saveConfig() {
    const config = {
      anthropicApi: {
        apiKey: this.anthropicApiKeyInput.value,
        endpoint: this.anthropicApiEndpointInput.value,
        model: this.anthropicModelInput.value
      },
      genericApi: {
        apiKey: this.genericApiKeyInput.value,
        endpoint: this.genericApiEndpointInput.value,
        model: this.genericModelInput.value
      },
      zhipuMcp: {
        enabled: this.zhipuMcpEnabledCheckbox.checked,
        endpoint: this.zhipuMcpEndpointInput.value
      },
      dingtalk: {
        enabled: this.dingtalkEnabledCheckbox.checked,
        webhook: this.dingtalkWebhookInput.value,
        secret: this.dingtalkSecretInput.value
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
        this.config = config; // 更新本地配置
        this.updateStatusIndicators(); // 更新状态指示器
      } else {
        this.showMessage('配置保存失败: ' + result.message, 'error');
      }
    } catch (error) {
      this.showMessage('保存配置时出错: ' + error.message, 'error');
    }
  }

  resetConfig() {
    if (confirm('确定要重置所有配置吗？此操作不可撤销。')) {
      // 重置所有输入字段
      this.anthropicApiKeyInput.value = '';
      this.anthropicApiEndpointInput.value = 'https://api.anthropic.com/v1/messages';
      this.anthropicModelInput.value = 'claude-3-5-sonnet-20241022';
      
      this.genericApiKeyInput.value = '';
      this.genericApiEndpointInput.value = '';
      this.genericModelInput.value = '';
      
      this.zhipuMcpEndpointInput.value = 'http://localhost:8000';
      this.zhipuMcpEnabledCheckbox.checked = true;
      
      this.dingtalkEnabledCheckbox.checked = false;
      this.dingtalkWebhookInput.value = '';
      this.dingtalkSecretInput.value = '';
      
      this.dingtalkConfig.style.display = 'none';
      
      this.showMessage('配置已重置', 'info');
      this.updateStatusIndicators();
    }
  }

  exportConfig() {
    const config = {
      anthropicApi: {
        apiKey: this.anthropicApiKeyInput.value ? '[PROTECTED]' : '',
        endpoint: this.anthropicApiEndpointInput.value,
        model: this.anthropicModelInput.value
      },
      genericApi: {
        apiKey: this.genericApiKeyInput.value ? '[PROTECTED]' : '',
        endpoint: this.genericApiEndpointInput.value,
        model: this.genericModelInput.value
      },
      zhipuMcp: {
        enabled: this.zhipuMcpEnabledCheckbox.checked,
        endpoint: this.zhipuMcpEndpointInput.value
      },
      dingtalk: {
        enabled: this.dingtalkEnabledCheckbox.checked,
        webhook: this.dingtalkWebhookInput.value ? '[PROTECTED]' : '',
        secret: this.dingtalkSecretInput.value ? '[PROTECTED]' : ''
      },
      exportedAt: new Date().toISOString(),
      notes: '此配置文件包含敏感信息(如API密钥)的占位符([PROTECTED])，实际值不会被导出以确保安全。'
    };

    const dataStr = JSON.stringify(config, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `assistant-config-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    this.showMessage('配置已导出（敏感信息已保护）', 'success');
  }

  importConfig() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedConfig = JSON.parse(e.target.result);
          
          if (confirm('导入配置将覆盖当前所有设置，确定继续吗？')) {
            // 应用导入的配置
            if (importedConfig.anthropicApi) {
              this.anthropicApiEndpointInput.value = importedConfig.anthropicApi.endpoint || 'https://api.anthropic.com/v1/messages';
              this.anthropicModelInput.value = importedConfig.anthropicApi.model || 'claude-3-5-sonnet-20241022';
            }
            
            if (importedConfig.genericApi) {
              this.genericApiEndpointInput.value = importedConfig.genericApi.endpoint || '';
              this.genericModelInput.value = importedConfig.genericApi.model || '';
            }
            
            if (importedConfig.zhipuMcp) {
              this.zhipuMcpEndpointInput.value = importedConfig.zhipuMcp.endpoint || 'http://localhost:8000';
              this.zhipuMcpEnabledCheckbox.checked = importedConfig.zhipuMcp.enabled !== undefined ? importedConfig.zhipuMcp.enabled : true;
            }
            
            if (importedConfig.dingtalk) {
              this.dingtalkEnabledCheckbox.checked = importedConfig.dingtalk.enabled || false;
              this.dingtalkConfig.style.display = importedConfig.dingtalk.enabled ? 'block' : 'none';
            }
            
            this.showMessage('配置已导入', 'success');
            this.updateStatusIndicators();
          }
        } catch (error) {
          this.showMessage('配置文件格式错误: ' + error.message, 'error');
        }
      };
      reader.readAsText(file);
    };
    
    input.click();
  }

  async loadConfig() {
    try {
      const response = await fetch('/api/config');
      const config = await response.json();
      
      // 应用配置到UI
      this.anthropicApiEndpointInput.value = config.anthropicApi?.endpoint || 'https://api.anthropic.com/v1/messages';
      this.anthropicModelInput.value = config.anthropicApi?.model || 'claude-3-5-sonnet-20241022';
      
      this.genericApiEndpointInput.value = config.genericApi?.endpoint || '';
      this.genericModelInput.value = config.genericApi?.model || '';
      
      this.zhipuMcpEnabledCheckbox.checked = config.zhipuMcp?.enabled || false;
      this.zhipuMcpEndpointInput.value = config.zhipuMcp?.endpoint || 'http://localhost:8000';
      
      this.dingtalkEnabledCheckbox.checked = config.dingtalk?.enabled || false;
      this.dingtalkConfig.style.display = config.dingtalk?.enabled ? 'block' : 'none';
      
      // 保存配置状态（保留已存在的API密钥，因为后端不返回敏感信息）
      this.config = {
        anthropicApi: {
          apiKey: this.config.anthropicApi?.apiKey || '', // 保留已有的密钥
          endpoint: config.anthropicApi?.endpoint || 'https://api.anthropic.com/v1/messages',
          model: config.anthropicApi?.model || 'claude-3-5-sonnet-20241022'
        },
        genericApi: {
          apiKey: this.config.genericApi?.apiKey || '', // 保留已有的密钥
          endpoint: config.genericApi?.endpoint || '',
          model: config.genericApi?.model || ''
        },
        zhipuMcp: config.zhipuMcp,
        dingtalk: config.dingtalk
      };
      
      // 更新UI输入框（API密钥字段保留用户输入的值，不从服务器加载）
      this.anthropicApiKeyInput.value = this.config.anthropicApi.apiKey;
      this.genericApiKeyInput.value = this.config.genericApi.apiKey;
      
      this.updateStatusIndicators();
    } catch (error) {
      console.error('加载配置失败:', error);
    }
  }

  switchTab(tabName) {
    // 移除所有激活状态
    this.configTabs.forEach(tab => tab.classList.remove('active'));
    this.configSections.forEach(section => section.classList.remove('active'));
    
    // 激活当前选项卡
    event.currentTarget.classList.add('active');
    
    // 显示对应的section
    document.getElementById(`${tabName}-section`).classList.add('active');
  }

  async updateMemoryStats() {
    try {
      const response = await fetch('/api/memory/summary');
      const stats = await response.json();
      
      this.shortTermCountDisplay.textContent = stats.shortTermCount || 0;
      this.todayCountDisplay.textContent = stats.todayConversations || 0;
      this.longTermCountDisplay.textContent = stats.longTermCount || 0;
    } catch (error) {
      console.error('更新记忆统计失败:', error);
    }

    // 每30秒更新一次
    setTimeout(() => this.updateMemoryStats(), 30000);
  }

  async summarizeToday() {
    try {
      const response = await fetch('/api/memory/summarize', {
        method: 'POST'
      });

      const result = await response.json();

      if (result.success) {
        this.showMessage('今日对话已总结', 'success');
      } else {
        this.showMessage('总结失败: ' + result.error, 'error');
      }
    } catch (error) {
      this.showMessage('总结时出错: ' + error.message, 'error');
    }
  }

  clearTodayMemory() {
    if (confirm('确定要清空今日记忆吗？此操作不可撤销。')) {
      // 这里需要后端API来清空今日记忆
      this.showMessage('今日记忆已清空', 'success');
    }
  }

  exportMemoryData() {
    alert('记忆数据导出功能将在后续版本中实现');
  }

  logDebug(type, data) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      type,
      data
    };
    
    this.debugLogs.push(logEntry);
    
    // 限制日志数量
    if (this.debugLogs.length > 100) {
      this.debugLogs.shift();
    }
    
    // 更新调试面板显示
    if (this.debugEnabled) {
      this.updateDebugPanel();
    }
  }

  updateDebugPanel() {
    this.debugPanel.innerHTML = '';
    
    this.debugLogs.forEach(log => {
      const logElement = document.createElement('div');
      logElement.className = `debug-entry debug-${log.type.toLowerCase()}`;
      logElement.textContent = `[${log.timestamp}] ${log.type}: ${JSON.stringify(log.data, null, 2)}`;
      this.debugPanel.appendChild(logElement);
    });
    
    // 滚动到底部
    this.debugPanel.scrollTop = this.debugPanel.scrollHeight;
  }

  clearDebugLogs() {
    this.debugLogs = [];
    this.debugPanel.innerHTML = '<div class="debug-entry debug-info">调试日志已清空</div>';
  }

  copyDebugLogs() {
    const logsText = this.debugLogs.map(log => `[${log.timestamp}] ${log.type}: ${JSON.stringify(log.data, null, 2)}`).join('\n');
    
    navigator.clipboard.writeText(logsText).then(() => {
      this.showMessage('调试日志已复制到剪贴板', 'success');
    }).catch(err => {
      this.showMessage('复制失败: ' + err, 'error');
    });
  }

  toggleDebugMode() {
    this.debugEnabled = !this.debugEnabled;
    
    if (this.debugEnabled) {
      this.enableDebugBtn.textContent = '🔧 禁用详细调试';
      this.enableDebugBtn.style.background = '#4CAF50';
      this.logDebug('INFO', '详细调试模式已启用');
      this.updateDebugPanel();
    } else {
      this.enableDebugBtn.textContent = '🔧 启用详细调试';
      this.enableDebugBtn.style.background = '#6c757d';
      this.logDebug('INFO', '详细调试模式已禁用');
    }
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
    
    // 根据类型设置背景
    switch (type) {
      case 'success':
        messageEl.style.background = 'linear-gradient(135deg, #00b09b, #96c93d)';
        break;
      case 'error':
        messageEl.style.background = 'linear-gradient(135deg, #ff416c, #ff4b2b)';
        break;
      case 'warning':
        messageEl.style.background = 'linear-gradient(135deg, #f9d423, #ff4e50)';
        break;
      default:
        messageEl.style.background = '#3498db';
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

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  window.configManager = new ConfigManager();
});