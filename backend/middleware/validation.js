const { body, validationResult } = require('express-validator');

// Validation middleware for API configuration updates
const validateApiConfig = [
  body('genericApi')
    .optional()
    .isObject()
    .withMessage('Generic API config must be an object'),
  body('genericApi.apiKey')
    .optional()
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('API key cannot be empty'),
  body('genericApi.endpoint')
    .optional()
    .isURL()
    .withMessage('Endpoint must be a valid URL'),
  body('genericApi.model')
    .optional()
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('Model cannot be empty'),
  body('anthropicApi')
    .optional()
    .isObject()
    .withMessage('Anthropic API config must be an object'),
  body('anthropicApi.apiKey')
    .optional()
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('Anthropic API key cannot be empty'),
  body('anthropicApi.endpoint')
    .optional()
    .isURL()
    .withMessage('Anthropic endpoint must be a valid URL'),
  body('anthropicApi.model')
    .optional()
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('Anthropic model cannot be empty'),
  body('zhipuMcp')
    .optional()
    .isObject()
    .withMessage('Zhipu MCP config must be an object'),
  body('zhipuMcp.enabled')
    .optional()
    .isBoolean()
    .withMessage('Zhipu MCP enabled must be a boolean'),
  body('zhipuMcp.endpoint')
    .optional()
    .isURL()
    .withMessage('Zhipu MCP endpoint must be a valid URL'),
  body('dingtalk')
    .optional()
    .isObject()
    .withMessage('DingTalk config must be an object'),
  body('dingtalk.enabled')
    .optional()
    .isBoolean()
    .withMessage('DingTalk enabled must be a boolean'),
  body('dingtalk.webhook')
    .optional()
    .isURL()
    .withMessage('DingTalk webhook must be a valid URL'),
  body('dingtalk.secret')
    .optional()
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('DingTalk secret cannot be empty'),

  // Middleware to handle validation errors
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation middleware for API tests
const validateApiTest = [
  body('apiKey')
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('API key is required'),
  body('endpoint')
    .isURL()
    .withMessage('Endpoint must be a valid URL'),
  body('model')
    .optional()
    .isString()
    .trim()
    .escape()
    .notEmpty()
    .withMessage('Model cannot be empty'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation middleware for file uploads
const validateUpload = [
  (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'No file was uploaded' 
      });
    }
    
    // Check file size (should already be handled by multer)
    if (req.file.size > 50 * 1024 * 1024) { // 50MB
      return res.status(400).json({ 
        error: 'File size exceeds 50MB limit' 
      });
    }
    
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'audio/mpeg', 'audio/wav', 'video/mp4', 'video/quicktime'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ 
        error: 'Invalid file type' 
      });
    }
    
    next();
  }
];

// Sanitize user input
const sanitizeInput = (req, res, next) => {
  if (req.body.content) {
    // Basic sanitization for content
    req.body.content = req.body.content.toString().trim();
  }
  next();
};

module.exports = {
  validateApiConfig,
  validateApiTest,
  validateUpload,
  sanitizeInput
};