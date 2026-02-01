const express = require('express');
const router = express.Router();
const { validateApiConfig, validateApiTest, validateUpload, sanitizeInput } = require('../middleware/validation');
const { xssProtection, validateInput } = require('../middleware/security');

// Import services
const ConfigService = require('../services/ConfigService');
const ApiService = require('../services/ApiService');
const MemorySystem = require('../services/MemoryService');

// Initialize services
const configService = new ConfigService();
const apiService = new ApiService(configService.getConfig());
const memorySystem = new MemorySystem();

// Get configuration
router.get('/config', xssProtection, validateInput, (req, res) => {
  try {
    const publicConfig = configService.getPublicConfig();
    res.json(publicConfig);
  } catch (error) {
    console.error('Error getting config:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Test Anthropic API
router.post('/test/anthropic', xssProtection, validateInput, validateApiTest, async (req, res) => {
  try {
    const { apiKey, endpoint, model } = req.body;
    const result = await apiService.testAnthropicApi(apiKey, endpoint, model);
    res.json(result);
  } catch (error) {
    console.error('Error testing Anthropic API:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Test Generic API
router.post('/test/generic', xssProtection, validateInput, validateApiTest, async (req, res) => {
  try {
    const { apiKey, endpoint, model } = req.body;
    const result = await apiService.testGenericApi(apiKey, endpoint, model);
    res.json(result);
  } catch (error) {
    console.error('Error testing Generic API:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update configuration
router.post('/config', xssProtection, validateInput, validateApiConfig, sanitizeInput, async (req, res) => {
  try {
    const { genericApi, anthropicApi, zhipuMcp, dingtalk } = req.body;
    const updates = {};
    
    if (genericApi) updates.genericApi = genericApi;
    if (anthropicApi) updates.anthropicApi = anthropicApi;
    if (zhipuMcp) updates.zhipuMcp = zhipuMcp;
    if (dingtalk) updates.dingtalk = dingtalk;
    
    const result = await configService.updateConfig(updates);
    
    // Update the API service with new config
    apiService.config = configService.getConfig();
    
    res.json(result);
  } catch (error) {
    console.error('Error updating config:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get memory summary
router.get('/memory/summary', xssProtection, validateInput, (req, res) => {
  try {
    const summary = memorySystem.getMemorySummary();
    res.json(summary);
  } catch (error) {
    console.error('Error getting memory summary:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get history
router.get('/history', xssProtection, validateInput, (req, res) => {
  try {
    const history = memorySystem.getHistory();
    res.json(history);
  } catch (error) {
    console.error('Error getting history:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Manual summary of today's conversations
router.post('/memory/summarize', xssProtection, validateInput, (req, res) => {
  try {
    const summary = memorySystem.summarizeToday();
    res.json({ success: true, summary });
  } catch (error) {
    console.error('Error summarizing today:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;