const META_ERROR_HINTS = {
  ConfigurationError: 'Meta configuration error',
  InvalidResponseError: 'Invalid response from Meta',
  MediaDownloadError: 'Media download failed',
  Timeout: 'Meta API request timed out',
  ConnectionError: 'Could not reach Meta servers',
  OAuthException: 'Meta authentication error',
};

/**
 * Extracts a clean, user-readable error message from a backend/Meta error payload.
 * Handles:
 * - Meta-compatible objects: { error: { message, type, code, error_user_title, error_user_msg } }
 * - Flat strings: { error: "..." }, { detail: "..." }, { message: "..." }
 * - Plain strings or Error instances
 */
export function formatApiError(data, fallback = 'Something went wrong. Please try again.') {
  if (!data) return fallback;

  if (typeof data === 'string') {
    return data.trim() || fallback;
  }

  if (data instanceof Error) {
    return data.message || fallback;
  }

  // Handle nested Meta-style error object: { error: { message, type, code, ... } }
  const errObj = data.error && typeof data.error === 'object' ? data.error : null;
  if (errObj) {
    const userMsg = errObj.error_user_msg || errObj.message;
    const type = errObj.type;
    const code = errObj.code;
    const hint = type && META_ERROR_HINTS[type] ? META_ERROR_HINTS[type] : null;

    if (userMsg) {
      const prefix = hint && !userMsg.toLowerCase().includes(hint.toLowerCase()) ? `${hint}: ` : '';
      const codeSuffix = code ? ` (Code ${code})` : '';
      return `${prefix}${userMsg}${codeSuffix}`;
    }

    if (hint) {
      return code ? `${hint} (Code ${code})` : hint;
    }
  }

  // Handle string fields: error, detail, message
  if (typeof data.error === 'string' && data.error.trim()) {
    return data.error.trim();
  }
  if (typeof data.detail === 'string' && data.detail.trim()) {
    return data.detail.trim();
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message.trim();
  }

  return fallback;
}

/**
 * Safely reads a failed fetch Response (JSON or text) and returns a formatted error message.
 */
export async function parseApiError(response, fallback = 'Request failed. Please try again.') {
  if (!response) return fallback;

  try {
    const contentType = response.headers?.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      return formatApiError(data, fallback);
    }

    const text = await response.text();
    if (text) {
      try {
        const parsed = JSON.parse(text);
        return formatApiError(parsed, fallback);
      } catch {
        // Avoid dumping raw HTML error pages into toasts
        if (text.trim().startsWith('<')) {
          return `${fallback} (HTTP ${response.status})`;
        }
        return text.trim().slice(0, 200);
      }
    }
  } catch {
    // Ignore body parse failures and fall back to status
  }

  return response.status ? `${fallback} (HTTP ${response.status})` : fallback;
}
