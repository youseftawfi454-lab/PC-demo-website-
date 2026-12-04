'use strict';

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const BLOCKED_EXTENSIONS = new Set(['.php', '.js', '.mjs', '.cjs', '.exe', '.html', '.htm', '.sh', '.bat', '.svg']);

function createUploadMiddleware(allowedExtensions = ['.jpg', '.jpeg', '.png']) {
  const allowedMimes = new Set(['image/jpeg', 'image/png']);
  if (allowedExtensions.includes('.webp')) {
    allowedMimes.add('image/webp');
  }

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = allowedExtensions.includes(ext) ? ext : '.png';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  });

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext) || !allowedExtensions.includes(ext) || !allowedMimes.has(file.mimetype)) {
      return cb(new Error(`Invalid file type. Allowed formats: ${allowedExtensions.join(', ')}`));
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: 2 * 1024 * 1024, // 2MB hard cap
      files: 1,
    },
  });
}

/**
 * Inspect magic bytes of uploaded image to prevent spoofed extensions (.php, .js, .exe, .html).
 */
function verifyImageMagicBytes(allowWebp = false) {
  return (req, res, next) => {
    if (!req.file) return next();
    const resolved = path.resolve(req.file.path);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path' });
    }

    try {
      const fd = fs.openSync(resolved, 'r');
      const buffer = Buffer.alloc(12);
      fs.readSync(fd, buffer, 0, 12, 0);
      fs.closeSync(fd);

      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a;
      const isWebp =
        allowWebp &&
        buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
        buffer.slice(8, 12).toString('ascii') === 'WEBP';

      if (!isJpeg && !isPng && !isWebp) {
        fs.unlinkSync(resolved);
        return res.status(400).json({ error: 'File content does not match a valid image signature.' });
      }
      next();
    } catch (err) {
      if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
      return res.status(400).json({ error: 'Failed to verify uploaded image.' });
    }
  };
}

const uploadReceipt = createUploadMiddleware(['.jpg', '.jpeg', '.png']);
const uploadChatImage = createUploadMiddleware(['.jpg', '.jpeg', '.png', '.webp']);

module.exports = {
  UPLOADS_DIR,
  uploadReceipt,
  uploadChatImage,
  verifyImageMagicBytes,
};
