const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const xss = require('xss');

// Rate limiting middleware
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Helmet security middleware
const securityHelmet = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "cdnjs.cloudflare.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year in seconds
    includeSubDomains: true,
    preload: true
  },
  frameguard: {
    action: 'deny'
  }
});

// XSS protection middleware
const xssProtection = (req, res, next) => {
  // Sanitize request body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  
  // Sanitize query parameters
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  
  // Sanitize URL parameters
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  
  next();
};

// Helper function to sanitize an object recursively
function sanitizeObject(obj) {
  if (typeof obj === 'string') {
    return xss(obj);
  } else if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  } else if (obj !== null && typeof obj === 'object') {
    const sanitizedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitizedObj[xss(key)] = sanitizeObject(obj[key]);
      }
    }
    return sanitizedObj;
  }
  return obj;
}

// Input validation middleware
const validateInput = (req, res, next) => {
  // Prevent prototype pollution
  if (req.body && typeof req.body === 'object') {
    // Remove any "__proto__" or "constructor.prototype" properties
    removePrototypePollution(req.body);
  }
  
  next();
};

function removePrototypePollution(obj) {
  if (typeof obj === 'object' && obj !== null) {
    delete obj.__proto__;
    delete obj.constructor;
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        if (typeof obj[key] === 'object' && obj[key] !== null) {
          removePrototypePollution(obj[key]);
        }
      }
    }
  }
}

module.exports = {
  limiter,
  securityHelmet,
  xssProtection,
  validateInput
};