const express = require('express');
const cors = require('cors');
const path = require('path');
const WebSocket = require('ws');
const fs = require('fs');

// Import configuration
const env = require('./config/env');

// Import middleware
const { limiter, securityHelmet, xssProtection, validateInput } = require('./middleware/security');

// Import routes
const apiRoutes = require('./routes/api');
const uploadRoutes = require('./routes/upload');

// Import services
const ApiService = require('./services/ApiService');
const ConfigService = require('./services/ConfigService');
const MemorySystem = require('./services/MemoryService');

// Initialize services
const configService = new ConfigService(env.CONFIG_DIR);
const apiService = new ApiService(configService.getConfig());
const memorySystem = new MemorySystem(env.MEMORY_DIR);

// Create Express app
const app = express();

// Security middleware
app.use(securityHelmet);
app.use(limiter);

// Enable CORS with security considerations
const corsOptions = {
  origin: env.ALLOWED_ORIGINS,
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parsing middleware with security limits
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Input validation and sanitization
app.use(xssProtection);
app.use(validateInput);

// File upload handling
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// API routes
app.use('/api', apiRoutes);
app.use('/api', uploadRoutes);

// Static file serving for frontend
app.use(express.static(path.join(__dirname, '../../frontend')));

// SPA fallback route (must be after API routes)
app.get(/\/(?!api)/, (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/index.html'));
});

// Create HTTP server
const server = app.listen(env.PORT, () => {
  console.log(`Smart Assistant server running on http://localhost:${env.PORT}`);
  console.log(`WebSocket server running on ws://localhost:8080`);
  console.log('Services supported:');
  console.log('- Anthropic Claude API (priority)');
  console.log('- Generic API (like OpenAI, etc.)');
  console.log('- Zhipu MCP service');
});

// Setup WebSocket server
const wss = new WebSocket.Server({ server: server });

wss.on('connection', (ws) => {
  console.log('New WebSocket connection established');

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message);
      
      // Add user message to memory
      memorySystem.addConversation('user', data.content);
      
      let response;
      
      // Process message based on type
      switch (data.type) {
        case 'image':
          response = await apiService.processImageMessage(data);
          break;
        case 'audio':
          response = await apiService.processAudioMessage(data);
          break;
        case 'video':
          response = await apiService.processVideoMessage(data);
          break;
        default:
          response = await apiService.processTextMessage(data.content, memorySystem);
          break;
      }
      
      // Add AI response to memory
      memorySystem.addConversation('assistant', response);
      
      // Send response back
      ws.send(JSON.stringify({
        type: 'response',
        content: response,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Error processing message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        content: 'Error processing message: ' + error.message
      }));
    }
  });

  ws.on('close', () => {
    console.log('WebSocket connection closed');
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Shutting down gracefully...');
  wss.close(() => {
    console.log('WebSocket server closed.');
  });
  server.close(() => {
    console.log('HTTP server closed.');
  });
});

module.exports = { app, server, wss };