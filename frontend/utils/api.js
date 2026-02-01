// Frontend API utility functions

class ApiClient {
  constructor(baseURL = '') {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const requestOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, requestOptions);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

// Specific API methods
class AssistantApiClient extends ApiClient {
  async getConfig() {
    return this.get('/api/config');
  }

  async updateConfig(config) {
    return this.post('/api/config', config);
  }

  async testAnthropicApi(apiKey, endpoint, model) {
    return this.post('/api/test/anthropic', { apiKey, endpoint, model });
  }

  async testGenericApi(apiKey, endpoint, model) {
    return this.post('/api/test/generic', { apiKey, endpoint, model });
  }

  async getMemorySummary() {
    return this.get('/api/memory/summary');
  }

  async summarizeToday() {
    return this.post('/api/memory/summarize');
  }

  async uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    return fetch('/api/upload', {
      method: 'POST',
      body: formData
    }).then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    });
  }
}

export default AssistantApiClient;