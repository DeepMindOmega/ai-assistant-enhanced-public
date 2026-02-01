const axios = require('axios');

class ApiService {
  constructor(config) {
    this.config = config;
  }

  // Test Anthropic API
  async testAnthropicApi(apiKey, endpoint, model) {
    if (!apiKey) {
      return { success: false, message: 'API key is required' };
    }
    
    try {
      const response = await axios.post(endpoint || this.config.ANTHROPIC_ENDPOINT, {
        model: model || this.config.ANTHROPIC_MODEL,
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

      return { 
        success: true, 
        message: 'API test successful', 
        model: response.data.model,
        tokens: response.data.usage
      };
    } catch (error) {
      console.error('Anthropic API test failed:', error);
      let errorMessage = 'API test failed';
      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = 'Invalid API key, please check and try again';
        } else if (error.response.status === 403) {
          errorMessage = 'API access denied, please check permissions';
        } else if (error.response.status === 429) {
          errorMessage = 'API request rate limit exceeded, please try again later';
        } else {
          errorMessage = error.response.data?.error?.message || `API error: ${error.response.status}`;
        }
      } else if (error.request) {
        errorMessage = 'Unable to connect to API server, please check network connection';
      } else {
        errorMessage = error.message;
      }
      
      return { success: false, message: errorMessage };
    }
  }

  // Test Generic API
  async testGenericApi(apiKey, endpoint, model) {
    if (!apiKey || !endpoint) {
      return { success: false, message: 'API key and endpoint are required' };
    }
    
    try {
      // Detect if it's Alibaba Cloud DashScope API
      let testPayload = {
        model: model || this.config.GENERIC_MODEL,
        messages: [{ role: 'user', content: 'Hello, this is a test.' }],
        max_tokens: 10,
        temperature: 0
      };
      
      // If it's Alibaba Cloud DashScope, use appropriate format
      let finalEndpoint = endpoint;
      if (endpoint.includes('dashscope.aliyuncs.com')) {
        // Check if it's Coding Plan OpenAI compatible endpoint
        if (endpoint.includes('coding.dashscope.aliyuncs.com')) {
          // Coding Plan uses OpenAI compatible format
          testPayload = {
            model: model || 'qwen3-coder-plus',
            messages: [{ role: 'user', content: 'Hello, this is a test.' }],
            max_tokens: 10,
            temperature: 0
          };
          // Ensure correct Coding Plan endpoint
          if (finalEndpoint.endsWith('/v1/')) {
            finalEndpoint += 'chat/completions';
          } else if (finalEndpoint.endsWith('/v1')) {
            finalEndpoint += '/chat/completions';
          } else if (!finalEndpoint.endsWith('/chat/completions') && 
                     !finalEndpoint.endsWith('/completions') &&
                     !finalEndpoint.includes('/v1/services/aigc/text-generation/generation')) {
            if (finalEndpoint.endsWith('/')) {
              finalEndpoint += 'v1/chat/completions';
            } else {
              finalEndpoint += '/v1/chat/completions';
            }
          }
        } else {
          // DashScope platform uses Alibaba Cloud proprietary format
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
          // Ensure correct Alibaba Cloud API endpoint
          if (!finalEndpoint.includes('/v1/services/aigc/text-generation/generation') && 
              !finalEndpoint.includes('/v1/chat/completions')) {
            if (finalEndpoint.endsWith('/')) {
              finalEndpoint += 'v1/services/aigc/text-generation/generation';
            } else {
              finalEndpoint += '/v1/services/aigc/text-generation/generation';
            }
          }
        }
      }
      
      const response = await axios.post(finalEndpoint, testPayload, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      // Parse response based on API type
      let parsedModel, parsedUsage;
      if (finalEndpoint.includes('dashscope.aliyuncs.com')) {
        if (finalEndpoint.includes('coding.dashscope.aliyuncs.com')) {
          // Coding Plan returns standard OpenAI format
          parsedModel = response.data.model || model || 'unknown';
          parsedUsage = response.data.usage || {};
        } else {
          // Alibaba Cloud DashScope response format
          if (response.data.code) {
            return { 
              success: false, 
              message: `API error: ${response.data.message || 'Request failed'}` 
            };
          }
          parsedModel = response.data.output?.model || model || 'unknown';
          parsedUsage = response.data.usage || {};
        }
      } else {
        // Standard OpenAI format
        parsedModel = response.data.model || model || 'unknown';
        parsedUsage = response.data.usage || {};
      }

      return { 
        success: true, 
        message: 'API test successful', 
        model: parsedModel,
        tokens: parsedUsage
      };
    } catch (error) {
      console.error('Generic API test failed:', error);
      let errorMessage = 'API test failed';
      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = 'Invalid API key, please check and try again';
        } else if (error.response.status === 403) {
          errorMessage = 'API access denied, please check permissions';
        } else if (error.response.status === 404) {
          if (endpoint.includes('dashscope.aliyuncs.com')) {
            errorMessage = `API endpoint not found: ${endpoint}. Typical DashScope endpoint format: https://dashscope.aliyuncs.com/v1/services/aigc/text-generation/generation`;
          } else {
            errorMessage = `API endpoint not found: ${endpoint}. Please verify the endpoint URL`;
          }
        } else if (error.response.status === 429) {
          errorMessage = 'API request rate limit exceeded, please try again later';
        } else if (error.response.data && error.response.data.code) {
          errorMessage = `API error: ${error.response.data.message || error.response.data.code}`;
        } else {
          errorMessage = error.response.data?.error?.message || `API error: ${error.response.status}`;
        }
      } else if (error.request) {
        errorMessage = 'Unable to connect to API server, please check network connection';
      } else {
        errorMessage = error.message;
      }
      
      return { success: false, message: errorMessage };
    }
  }

  // Process text message with multiple fallback options
  async processTextMessage(message, memorySystem) {
    // Check if MCP service is needed
    if (this.requiresMcpService(message)) {
      try {
        const mcpResponse = await this.callZhipuMcpService(message);
        return mcpResponse;
      } catch (error) {
        console.error('Failed to call Zhipu MCP service:', error);
        // Fallback to other APIs
      }
    }
    
    // Try Anthropic API first
    if (this.config.ANTHROPIC_API_KEY) {
      try {
        const response = await this.callAnthropicApi(message);
        return response;
      } catch (error) {
        console.error('Anthropic API call failed:', error);
        // Fallback to generic API
      }
    }
    
    // Try Generic API
    if (this.config.GENERIC_API_KEY && this.config.GENERIC_ENDPOINT) {
      try {
        const response = await this.callGenericApi(message);
        return response;
      } catch (error) {
        console.error('Generic API call failed:', error);
        return 'Sorry, unable to connect to AI services at the moment. Please try again later.';
      }
    }
    
    // Default response
    return `You said: "${message}". This is an intelligent assistant system with memory functionality.`;
  }

  // Check if MCP service is required
  requiresMcpService(message) {
    const mcpKeywords = [
      'search', 'find', 'analyze', 'summarize', 'repository', 'code', 'image', 
      'visual', 'web', 'link', 'url', 'website', 'github', 'gitlab', 'browse'
    ];
    
    const lowerMsg = message.toLowerCase();
    return mcpKeywords.some(keyword => lowerMsg.includes(keyword));
  }

  // Call Anthropic API
  async callAnthropicApi(message) {
    try {
      const response = await axios.post(this.config.ANTHROPIC_ENDPOINT, {
        model: this.config.ANTHROPIC_MODEL,
        messages: [{ role: 'user', content: message }],
        max_tokens: 1024,
        temperature: 0.7
      }, {
        headers: {
          'x-api-key': this.config.ANTHROPIC_API_KEY,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        timeout: 30000
      });

      return response.data.content[0].text;
    } catch (error) {
      console.error('Anthropic API call failed:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
      throw error;
    }
  }

  // Call Zhipu MCP service
  async callZhipuMcpService(message) {
    if (!this.config.ZHIPU_MCP_ENABLED) {
      throw new Error('Zhipu MCP service is not enabled');
    }
    
    // Determine appropriate tool based on message content
    let toolName = 'text_generator';
    let params = { prompt: message, model: 'glm-4' };
    
    if (message.toLowerCase().includes('search') || message.toLowerCase().includes('find')) {
      toolName = 'web_search';
      params = { 
        query: message.replace(/search|find/gi, '').trim(), 
        max_results: 5 
      };
    } else if (message.toLowerCase().includes('web') || message.toLowerCase().includes('website') || message.includes('http')) {
      toolName = 'web_reader';
      // Extract URL
      const urlMatch = message.match(/https?:\/\/[^\s]+/);
      if (urlMatch) {
        params = { url: urlMatch[0], summary: true };
      } else {
        params = { url: 'https://www.google.com', summary: true };
      }
    } else if (message.toLowerCase().includes('repository') || message.toLowerCase().includes('github') || message.toLowerCase().includes('gitlab')) {
      toolName = 'repo_analyzer';
      params = { 
        repo_url: 'https://github.com/example/repo', // Example repository
        analyze_readme: true,
        analyze_structure: true
      };
    }
    
    const response = await axios.post(`${this.config.ZHIPU_MCP_ENDPOINT}/execute`, {
      tool: toolName,
      params: params
    });
    
    if (response.data.success) {
      if (toolName === 'web_search') {
        return `Search results: ${response.data.result.answer.substring(0, 500)}...`;
      } else if (toolName === 'web_reader') {
        return `Web content: ${response.data.result.content.substring(0, 500)}...`;
      } else if (toolName === 'repo_analyzer') {
        return `Repository analysis: ${JSON.stringify(response.data.result.analysis, null, 2)}`;
      } else {
        return response.data.result.text || response.data.result.answer || 'MCP service returned a result';
      }
    } else {
      throw new Error(response.data.error || 'MCP service call failed');
    }
  }

  // Call Generic API
  async callGenericApi(message) {
    try {
      let payload = {
        model: this.config.GENERIC_MODEL,
        messages: [{ role: 'user', content: message }],
        temperature: 0.7
      };
      
      let finalEndpoint = this.config.GENERIC_ENDPOINT;
      
      // If it's Alibaba Cloud DashScope, use different request format and endpoint
      if (this.config.GENERIC_ENDPOINT.includes('dashscope.aliyuncs.com')) {
        if (this.config.GENERIC_ENDPOINT.includes('coding.dashscope.aliyuncs.com')) {
          // Coding Plan uses OpenAI compatible format
          payload = {
            model: this.config.GENERIC_MODEL || 'qwen3-coder-plus',
            messages: [{ role: 'user', content: message }],
            temperature: 0.7
          };
          finalEndpoint = this.config.GENERIC_ENDPOINT;
          if (finalEndpoint.endsWith('/v1/')) {
            finalEndpoint += 'chat/completions';
          } else if (finalEndpoint.endsWith('/v1')) {
            finalEndpoint += '/chat/completions';
          } else if (!finalEndpoint.endsWith('/chat/completions') && 
                     !finalEndpoint.endsWith('/completions') &&
                     !finalEndpoint.includes('/v1/services/aigc/text-generation/generation')) {
            if (finalEndpoint.endsWith('/')) {
              finalEndpoint += 'v1/chat/completions';
            } else {
              finalEndpoint += '/v1/chat/completions';
            }
          }
        } else {
          // DashScope platform uses Alibaba Cloud proprietary format
          payload = {
            model: this.config.GENERIC_MODEL || 'qwen-max',
            input: {
              messages: [{ role: 'user', content: message }]
            },
            parameters: {
              temperature: 0.7
            }
          };
          // Correct potential subdomain issues
          finalEndpoint = this.config.GENERIC_ENDPOINT;
          if (finalEndpoint.includes('coding.dashscope.aliyuncs.com')) {
            finalEndpoint = finalEndpoint.replace('coding.dashscope.aliyuncs.com', 'dashscope.aliyuncs.com');
          }
          
          if (!finalEndpoint.includes('/v1/services/aigc/text-generation/generation') && 
              !finalEndpoint.includes('/v1/chat/completions')) {
            if (finalEndpoint.endsWith('/')) {
              finalEndpoint += 'v1/services/aigc/text-generation/generation';
            } else {
              finalEndpoint += '/v1/services/aigc/text-generation/generation';
            }
          }
        }
      }
      
      const response = await axios.post(finalEndpoint, payload, {
        headers: {
          'Authorization': `Bearer ${this.config.GENERIC_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      });

      // Parse response based on API type
      if (finalEndpoint.includes('dashscope.aliyuncs.com')) {
        if (finalEndpoint.includes('coding.dashscope.aliyuncs.com')) {
          // Coding Plan returns standard OpenAI format
          return response.data.choices[0].message.content;
        } else {
          // Alibaba Cloud DashScope response format
          if (response.data.code) {
            throw new Error(`API error: ${response.data.message || 'Request failed'}`);
          }
          return response.data.output.text;
        }
      } else {
        // Standard OpenAI format
        return response.data.choices[0].message.content;
      }
    } catch (error) {
      console.error('Generic API call failed:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
      throw error;
    }
  }

  // Process image message
  async processImageMessage(data) {
    if (data.imageUrl) {
      if (this.config.ANTHROPIC_API_KEY) {
        try {
          const response = await this.callAnthropicVisionApi(data.imageUrl, data.content || 'Please analyze this image');
          return response;
        } catch (error) {
          console.error('Anthropic Vision API call failed:', error);
        }
      }
      
      return `Received image, analyzing... Image has been recorded in the memory system.`;
    }
    return 'Received image message, recorded in memory system.';
  }

  // Call Anthropic Vision API
  async callAnthropicVisionApi(imageUrl, prompt) {
    try {
      const response = await axios.post(this.config.ANTHROPIC_ENDPOINT, {
        model: this.config.ANTHROPIC_MODEL,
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
          'x-api-key': this.config.ANTHROPIC_API_KEY,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        timeout: 30000
      });

      return response.data.content[0].text;
    } catch (error) {
      console.error('Anthropic Vision API call failed:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
      throw error;
    }
  }

  // Process audio message
  async processAudioMessage(data) {
    return 'Received audio message, recorded in memory system.';
  }

  // Process video message
  async processVideoMessage(data) {
    return 'Received video message, recorded in memory system.';
  }
}

module.exports = ApiService;