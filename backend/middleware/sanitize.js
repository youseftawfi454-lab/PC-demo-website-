'use strict';

function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

function sanitizeValue(val) {
  if (typeof val === 'string') {
    return escapeHtml(val.trim());
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizeValue(v);
    }
    return out;
  }
  return val;
}

function sanitizeInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    for (const [key, value] of Object.entries(req.body)) {
      if (key === 'password' || key === 'specs' || key === 'items') continue;
      req.body[key] = sanitizeValue(value);
    }
  }
  next();
}

module.exports = {
  escapeHtml,
  sanitizeValue,
  sanitizeInput,
};
