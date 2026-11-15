const crypto = require('crypto');
const SignupCaptcha = require('../Models/SignupCaptcha');

const CHALLENGE_LIFETIME_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function hashAnswer(challengeId, answer) {
  const secret = process.env.JWT_SECRET || 'development-only-secret';
  return crypto
    .createHmac('sha256', secret)
    .update(`${challengeId}:${String(answer)}`)
    .digest('hex');
}

function makeError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function createSignupCaptcha() {
  const first = crypto.randomInt(2, 10);
  const second = crypto.randomInt(2, 10);
  const answer = first + second;
  const choices = new Set([answer]);

  while (choices.size < 4) {
    const offset = crypto.randomInt(-4, 5);
    if (offset !== 0 && answer + offset >= 0) {
      choices.add(answer + offset);
    }
  }

  const challengeId = crypto.randomBytes(32).toString('hex');
  await SignupCaptcha.create({
    challengeId,
    answerHash: hashAnswer(challengeId, answer),
    expiresAt: new Date(Date.now() + CHALLENGE_LIFETIME_MS),
  });

  return {
    challengeId,
    prompt: `What is ${first} + ${second}?`,
    choices: crypto.randomInt(0, 2) ? [...choices] : [...choices].reverse(),
    expiresInSeconds: CHALLENGE_LIFETIME_MS / 1000,
  };
}

async function verifySignupCaptcha(challengeId, answer) {
  if (typeof challengeId !== 'string' || !/^[a-f0-9]{64}$/.test(challengeId) || answer === undefined) {
    throw makeError('Complete the security check to continue.');
  }

  const captcha = await SignupCaptcha.findOne({
    challengeId,
    expiresAt: { $gt: new Date() },
    attempts: { $lt: MAX_ATTEMPTS },
  });

  if (!captcha) {
    throw makeError('Security check expired. Refresh the challenge and try again.');
  }

  const providedHash = Buffer.from(hashAnswer(challengeId, answer), 'hex');
  const storedHash = Buffer.from(captcha.answerHash, 'hex');
  const matches = providedHash.length === storedHash.length && crypto.timingSafeEqual(providedHash, storedHash);

  if (!matches) {
    await SignupCaptcha.updateOne(
      { _id: captcha._id, attempts: { $lt: MAX_ATTEMPTS } },
      { $inc: { attempts: 1 } }
    );
    throw makeError('That answer is not correct. Try another challenge.');
  }

  const consumed = await SignupCaptcha.findOneAndDelete({
    _id: captcha._id,
    answerHash: captcha.answerHash,
    expiresAt: { $gt: new Date() },
    attempts: { $lt: MAX_ATTEMPTS },
  });

  if (!consumed) {
    throw makeError('Security check has already been used. Refresh the challenge and try again.');
  }
}

module.exports = { createSignupCaptcha, verifySignupCaptcha };
