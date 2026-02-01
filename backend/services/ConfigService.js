const fs = require('fs');
const path = require('path');

class ConfigService {
  constructor(configDir = './config') {
    this.configDir = configDir;
    this.configPath = path.join(this.configDir, 'config.json');
    
    // Initialize default configuration
    this.defaultConfig = {
      genericApi: {
        apiKey: '',
        endpoint: '',
        model: ''
      },
      anthropicApi: {
        apiKey: '',
        endpoint: 'https://api.anthropic.com/v1/messages',
        model: 'claude-3-5-sonnet-20241022' // Default to latest Claude model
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
    
    // Load or initialize configuration
    this.config = this.loadConfig();
  }

  loadConfig() {
    // Start with default config
    let loadedConfig = { ...this.defaultConfig };
    
    // Override with environment variables if available
    if (process.env.ANTHROPIC_API_KEY) {
      loadedConfig.anthropicApi.apiKey = process.env.ANTHROPIC_API_KEY;
    }
    if (process.env.ANTHROPIC_ENDPOINT) {
      loadedConfig.anthropicApi.endpoint = process.env.ANTHROPIC_ENDPOINT;
    }
    if (process.env.ANTHROPIC_MODEL) {
      loadedConfig.anthropicApi.model = process.env.ANTHROPIC_MODEL;
    }
    if (process.env.GENERIC_API_KEY) {
      loadedConfig.genericApi.apiKey = process.env.GENERIC_API_KEY;
    }
    if (process.env.GENERIC_ENDPOINT) {
      loadedConfig.genericApi.endpoint = process.env.GENERIC_ENDPOINT;
    }
    if (process.env.GENERIC_MODEL) {
      loadedConfig.genericApi.model = process.env.GENERIC_MODEL;
    }
    if (process.env.ZHIPU_MCP_ENABLED) {
      loadedConfig.zhipuMcp.enabled = process.env.ZHIPU_MCP_ENABLED === 'true';
    }
    if (process.env.ZHIPU_MCP_ENDPOINT) {
      loadedConfig.zhipuMcp.endpoint = process.env.ZHIPU_MCP_ENDPOINT;
    }
    if (process.env.DINGTALK_ENABLED) {
      loadedConfig.dingtalk.enabled = process.env.DINGTALK_ENABLED === 'true';
    }
    if (process.env.DINGTALK_WEBHOOK) {
      loadedConfig.dingtalk.webhook = process.env.DINGTALK_WEBHOOK;
    }
    if (process.env.DINGTALK_SECRET) {
      loadedConfig.dingtalk.secret = process.env.DINGTALK_SECRET;
    }

    // Load from file if it exists
    if (fs.existsSync(this.configPath)) {
      try {
        const fileConfig = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
        loadedConfig = { ...loadedConfig, ...fileConfig };
      } catch (error) {
        console.error('Error loading config from file:', error);
      }
    }
    
    return loadedConfig;
  }

  saveConfig(configUpdates) {
    // Update the current config with provided updates
    this.config = {
      ...this.config,
      ...configUpdates
    };
    
    // Ensure config directory exists
    if (!fs.existsSync(this.configDir)) {
      fs.mkdirSync(this.configDir, { recursive: true });
    }
    
    // Save to file
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
      return { success: true, message: 'Configuration updated successfully' };
    } catch (error) {
      console.error('Error saving config:', error);
      return { success: false, message: 'Failed to save configuration' };
    }
  }

  getPublicConfig() {
    // Return config without sensitive information (API keys)
    return {
      anthropicApi: {
        hasApiKey: !!this.config.anthropicApi.apiKey,
        endpoint: this.config.anthropicApi.endpoint,
        model: this.config.anthropicApi.model
      },
      genericApi: {
        hasApiKey: !!this.config.genericApi.apiKey,
        endpoint: this.config.genericApi.endpoint,
        model: this.config.genericApi.model
      },
      zhipuMcp: this.config.zhipuMcp,
      dingtalk: this.config.dingtalk
    };
  }

  getConfig() {
    return this.config;
  }

  updateConfig(updates) {
    // Validate updates before applying
    const validatedUpdates = this.validateConfigUpdates(updates);
    
    // Apply updates
    Object.keys(validatedUpdates).forEach(key => {
      if (this.config[key]) {
        this.config[key] = { ...this.config[key], ...validatedUpdates[key] };
      } else {
        this.config[key] = validatedUpdates[key];
      }
    });
    
    return this.saveConfig(this.config);
  }

  validateConfigUpdates(updates) {
    const validated = {};
    
    if (updates.genericApi) {
      validated.genericApi = {
        apiKey: updates.genericApi.apiKey || this.config.genericApi.apiKey,
        endpoint: this.isValidUrl(updates.genericApi.endpoint) ? updates.genericApi.endpoint : this.config.genericApi.endpoint,
        model: updates.genericApi.model || this.config.genericApi.model
      };
    }
    
    if (updates.anthropicApi) {
      validated.anthropicApi = {
        apiKey: updates.anthropicApi.apiKey || this.config.anthropicApi.apiKey,
        endpoint: this.isValidUrl(updates.anthropicApi.endpoint) ? updates.anthropicApi.endpoint : this.config.anthropicApi.endpoint,
        model: updates.anthropicApi.model || this.config.anthropicApi.model
      };
    }
    
    if (updates.zhipuMcp) {
      validated.zhipuMcp = {
        enabled: typeof updates.zhipuMcp.enabled === 'boolean' ? updates.zhipuMcp.enabled : this.config.zhipuMcp.enabled,
        endpoint: this.isValidUrl(updates.zhipuMcp.endpoint) ? updates.zhipuMcp.endpoint : this.config.zhipuMcp.endpoint
      };
    }
    
    if (updates.dingtalk) {
      validated.dingtalk = {
        enabled: typeof updates.dingtalk.enabled === 'boolean' ? updates.dingtalk.enabled : this.config.dingtalk.enabled,
        webhook: this.isValidUrl(updates.dingtalk.webhook) ? updates.dingtalk.webhook : this.config.dingtalk.webhook,
        secret: updates.dingtalk.secret || this.config.dingtalk.secret
      };
    }
    
    return validated;
  }

  isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }
}

module.exports = ConfigService;