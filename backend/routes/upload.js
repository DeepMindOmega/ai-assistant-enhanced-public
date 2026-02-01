const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { validateUpload } = require('../middleware/validation');
const { xssProtection, validateInput } = require('../middleware/security');
const env = require('../config/env');

// Configure file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = env.UPLOAD_DIR;
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename to prevent path traversal
    const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, Date.now() + path.extname(sanitizedFilename));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept images, audio, and video files
  if (file.mimetype.startsWith('image/') || 
      file.mimetype.startsWith('audio/') || 
      file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

const upload = multer({ 
  storage: storage, 
  limits: { fileSize: env.MAX_FILE_SIZE },
  fileFilter: fileFilter
});

// Upload file endpoint
router.post('/upload', xssProtection, validateInput, upload.single('file'), validateUpload, (req, res) => {
  res.json({
    success: true,
    filename: req.file.filename,
    path: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname
  });
});

module.exports = router;