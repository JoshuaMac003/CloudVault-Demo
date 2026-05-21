import { fileTypeFromBuffer } from 'file-type';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import logger from '../utils/logger.js';
import { logActivity } from './activityService.js';

const PROBE_BYTES = 65_536;

const MIME_ALIASES = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'application/x-zip-compressed': 'application/zip',
  'application/zip-compressed': 'application/zip',
};

export const normalizeMime = (mime) => {
  if (!mime || typeof mime !== 'string') return '';
  return MIME_ALIASES[mime.split(';')[0].trim().toLowerCase()] || mime.split(';')[0].trim().toLowerCase();
};

const isAllowed = (mime) => {
  const n = normalizeMime(mime);
  return env.allowedFileTypes.some((a) => normalizeMime(a) === n);
};

/**
 * Antivirus / malware pipeline hook — integrate ClamAV, cloud AV, etc.
 */
export const antivirusScanPlaceholder = async (_buffer) => ({
  clean: true,
  engine: 'placeholder',
});

const looksLikeSvg = (buffer) => {
  const head = buffer.subarray(0, Math.min(4096, buffer.length)).toString('utf8').toLowerCase();
  return head.includes('<svg');
};

const looksLikePlainText = (buffer, maxLen = 512 * 1024) => {
  if (buffer.length > maxLen) return false;
  let printable = 0;
  const n = Math.min(buffer.length, 8192);
  for (let i = 0; i < n; i++) {
    const c = buffer[i];
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c <= 126) || c >= 128) printable++;
  }
  return n > 0 && printable / n > 0.94;
};

const looksLikeJson = (buffer, maxLen = 2 * 1024 * 1024) => {
  if (buffer.length > maxLen) return false;
  const s = buffer.toString('utf8').trim();
  if (!s.length) return false;
  try {
    JSON.parse(s);
    return true;
  } catch {
    return false;
  }
};

/** OOXML / ODF are ZIP containers — magic bytes report application/zip */
const isZipBackedOfficeMime = (declared) =>
  /vnd\.openxmlformats\.officedocument|vnd\.oasis\.opendocument/.test(declared) || declared === 'application/zip';

const isCompatibleDeclaredVsDetected = (declared, detected) => {
  if (declared === detected) return true;
  if (declared === 'application/octet-stream') return true;
  if (isZipBackedOfficeMime(declared) && (detected === 'application/zip' || detected === 'application/x-zip-compressed')) {
    return true;
  }
  return false;
};

async function logSuspiciousUpload(userId, meta, ip, userAgent) {
  logger.warn('Suspicious upload attempt', { userId: String(userId), ...meta });
  await logActivity(userId, 'suspicious_upload', {
    resourceType: 'system',
    metadata: meta,
    ip,
    userAgent,
  });
}

export const assertMaxUploadSize = (sizeBytes) => {
  const max = env.maxFileSizeMb * 1024 * 1024;
  if (sizeBytes > max) {
    throw ApiError.badRequest(`File exceeds maximum size of ${env.maxFileSizeMb} MB`);
  }
  if (sizeBytes <= 0) {
    throw ApiError.badRequest('Empty file');
  }
};

/**
 * Resolve trusted MIME from buffer + declared type (magic bytes win when present).
 */
export const validateUploadBuffer = async ({
  buffer,
  declaredMime,
  originalFilename,
  userId,
  ip,
  userAgent,
}) => {
  assertMaxUploadSize(buffer.length);

  const declared = normalizeMime(declaredMime);
  if (!declared) {
    throw ApiError.badRequest('Missing content type');
  }

  if (!isAllowed(declared)) {
    await logSuspiciousUpload(userId, { reason: 'declared_type_not_allowed', declared, originalFilename }, ip, userAgent);
    throw ApiError.badRequest('Declared file type is not allowed');
  }

  const av = await antivirusScanPlaceholder(buffer);
  if (!av.clean) {
    await logSuspiciousUpload(userId, { reason: 'antivirus_flagged', engine: av.engine, originalFilename }, ip, userAgent);
    throw ApiError.badRequest('File failed security scan');
  }

  const probe = buffer.subarray(0, Math.min(buffer.length, PROBE_BYTES));
  const detected = await fileTypeFromBuffer(probe);
  const detectedMime = detected?.mime ? normalizeMime(detected.mime) : null;

  let effectiveMime = declared;

  if (detectedMime) {
    if (!isAllowed(detectedMime)) {
      await logSuspiciousUpload(
        userId,
        { reason: 'detected_type_not_allowed', declared, detected: detectedMime, originalFilename },
        ip,
        userAgent
      );
      throw ApiError.badRequest('File content type is not allowed');
    }

    if (!isCompatibleDeclaredVsDetected(declared, detectedMime)) {
      await logSuspiciousUpload(
        userId,
        { reason: 'mime_spoof', declared, detected: detectedMime, originalFilename },
        ip,
        userAgent
      );
      throw ApiError.badRequest('File content does not match declared type');
    }

    effectiveMime = declared === 'application/octet-stream' ? detectedMime : declared;
    if (isZipBackedOfficeMime(declared) && detectedMime === 'application/zip') {
      effectiveMime = declared;
    }
  } else {
    if (declared === 'image/svg+xml' && isAllowed('image/svg+xml') && looksLikeSvg(buffer)) {
      effectiveMime = 'image/svg+xml';
    } else if (declared === 'text/plain' && looksLikePlainText(buffer)) {
      effectiveMime = 'text/plain';
    } else if (declared === 'application/json' && looksLikeJson(buffer)) {
      effectiveMime = 'application/json';
    } else if (declared === 'application/pdf' && buffer.length >= 4 && buffer.subarray(0, 4).toString() === '%PDF') {
      effectiveMime = 'application/pdf';
    } else {
      await logSuspiciousUpload(
        userId,
        { reason: 'undetected_binary', declared, originalFilename, size: buffer.length },
        ip,
        userAgent
      );
      throw ApiError.badRequest('Could not verify file type from contents');
    }
  }

  if (!isAllowed(effectiveMime)) {
    throw ApiError.badRequest('Resolved file type is not allowed');
  }

  return {
    effectiveMime,
    detectedMime,
    ext: detected?.ext ?? null,
  };
};
