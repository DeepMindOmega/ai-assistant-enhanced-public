require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '',
  GENERIC_API_KEY: process.env.GENERIC_API_KEY || '',
  GENERIC_ENDPOINT: process.env.GENERIC_ENDPOINT || '',
  GENERIC_MODEL: process.env.GENERIC_MODEL || 'gpt-3.5-turbo',
  ANTHROPIC_ENDPOINT: process.env.ANTHROPIC_ENDPOINT || 'https://api.anthropic.com/v1/messages',
  ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
  ZHIPU_MCP_ENABLED: process.env.ZHIPU_MCP_ENABLED === 'true' || true,
  ZHIPU_MCP_ENDPOINT: process.env.ZHIPU_MCP_ENDPOINT || 'http://localhost:8000',
  DINGTALK_ENABLED: process.env.DINGTALK_ENABLED === 'true' || false,
  DINGTALK_WEBHOOK: process.env.DINGTALK_WEBHOOK || '',
  DINGTALK_SECRET: process.env.DINGTALK_SECRET || '',
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  CONFIG_DIR: process.env.CONFIG_DIR || './config',
  MEMORY_DIR: process.env.MEMORY_DIR || './memory',
  MAX_FILE_SIZE: process.env.MAX_FILE_SIZE ? parseInt(process.env.MAX_FILE_SIZE) : 50 * 1024 * 1024, // 50MB
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['*']
};