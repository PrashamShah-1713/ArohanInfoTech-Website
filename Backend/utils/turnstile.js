const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

async function verifyTurnstileToken(token, remoteIp) {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    const error = new Error('Account registration is temporarily unavailable');
    error.statusCode = 503;
    throw error;
  }

  if (typeof token !== 'string' || !token.trim()) {
    const error = new Error('Please complete the CAPTCHA challenge');
    error.statusCode = 400;
    throw error;
  }

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) {
    body.set('remoteip', remoteIp);
  }

  let response;
  try {
    response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    const error = new Error('CAPTCHA verification is temporarily unavailable. Please try again.');
    error.statusCode = 503;
    throw error;
  }

  if (!response.ok) {
    const error = new Error('CAPTCHA verification is temporarily unavailable. Please try again.');
    error.statusCode = 503;
    throw error;
  }

  const result = await response.json();
  if (!result.success) {
    const error = new Error('CAPTCHA verification failed. Please try again.');
    error.statusCode = 400;
    throw error;
  }
}

module.exports = { verifyTurnstileToken };
