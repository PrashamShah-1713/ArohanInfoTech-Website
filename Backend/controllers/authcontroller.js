const crypto = require('crypto');
const User = require('../Models/Users');
const PendingSignup = require('../Models/PendingSignup');
const Interns = require('../Models/Inters-students');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { sendPasswordResetOtpEmail, sendSignupOtpEmail } = require('../utils/emailService');
const { createSignupCaptcha, verifySignupCaptcha } = require('../utils/signupCaptcha');
const secretKey = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? null : 'development-only-secret');

if (!secretKey) {
  throw new Error('JWT_SECRET must be configured in production');
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function findUserByIdentifier(identifier) {
  const normalizedIdentifier = String(identifier || '').trim();
  return User.findOne({
    $or: [
      { username: normalizedIdentifier },
      { useremail: normalizedIdentifier.toLowerCase() },
    ],
  });
}

function setuser(user) {
  return jwt.sign(
    {
      _id: user._id,
      username: user.username,
      role: user.userrole || 'user',
    },
    secretKey,
    { expiresIn: '7d' }
  );
}

function getuser(token) {
  if (!token) return null;

  try {
    return jwt.verify(token, secretKey);
  } catch (err) {
    return null;
  }
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHmac('sha256', secretKey).update(otp).digest('hex');
}

function constantTimeHashMatch(expectedHash, providedOtp) {
  const expected = Buffer.from(expectedHash, 'hex');
  const provided = Buffer.from(hashOtp(providedOtp), 'hex');
  return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
}

async function getSignupCaptcha(req, res) {
  try {
    const challenge = await createSignupCaptcha();
    return res.json({ success: true, challenge });
  } catch (error) {
    console.error('Unable to create signup security challenge:', error);
    return res.status(500).json({ success: false, message: 'Unable to load the security check. Please try again.' });
  }
}

async function requestSignupOtp(req, res) {
  try {
    const {
      username,
      useremail,
      userpassword,
      userconfirmPassword,
      captchaChallengeId,
      captchaAnswer,
    } = req.body;

    if (!username || !useremail || !userpassword || !userconfirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const normalizedUsername = String(username).trim();
    const normalizedEmail = String(useremail).trim().toLowerCase();

    if (normalizedUsername.length < 2 || normalizedUsername.length > 80) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters' });
    }

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required' });
    }

    if (String(userpassword).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    if (userpassword !== userconfirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    await verifySignupCaptcha(captchaChallengeId, captchaAnswer);

    const existingUser = await User.findOne({
      $or: [{ username: normalizedUsername }, { useremail: normalizedEmail }],
    });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email or name is already registered' });
    }

    let existingPendingSignup = await PendingSignup.findOne({
      $or: [{ username: normalizedUsername }, { useremail: normalizedEmail }],
    });
    if (existingPendingSignup && existingPendingSignup.expiresAt <= new Date()) {
      await PendingSignup.deleteOne({ _id: existingPendingSignup._id });
      existingPendingSignup = null;
    }
    if (
      existingPendingSignup &&
      (existingPendingSignup.username !== normalizedUsername || existingPendingSignup.useremail !== normalizedEmail)
    ) {
      return res.status(409).json({ success: false, message: 'Email or name is already being used for registration' });
    }

    const otp = generateOtp();
    const pendingSignup = existingPendingSignup || new PendingSignup();
    const previousPendingSignup = existingPendingSignup
      ? {
          userpassword: existingPendingSignup.userpassword,
          otpHash: existingPendingSignup.otpHash,
          otpAttempts: existingPendingSignup.otpAttempts,
          expiresAt: existingPendingSignup.expiresAt,
        }
      : null;
    pendingSignup.username = normalizedUsername;
    pendingSignup.useremail = normalizedEmail;
    pendingSignup.userpassword = await bcrypt.hash(userpassword, 10);
    pendingSignup.otpHash = hashOtp(otp);
    pendingSignup.otpAttempts = 0;
    pendingSignup.expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await pendingSignup.save();

    try {
      await sendSignupOtpEmail({ to: normalizedEmail, username: normalizedUsername, otp });
    } catch (emailError) {
      if (previousPendingSignup) {
        await PendingSignup.updateOne(
          { _id: pendingSignup._id, otpHash: hashOtp(otp) },
          { $set: previousPendingSignup }
        );
      } else {
        await PendingSignup.deleteOne({ _id: pendingSignup._id, otpHash: hashOtp(otp) });
      }
      console.error('[SIGNUP OTP] Email sending failed:', emailError.message);
      return res.status(503).json({ success: false, message: 'Unable to send the verification email. Please try again later.' });
    }

    return res.json({ success: true, message: 'Verification code sent to your email address' });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Signup OTP request failed:', err);
    const message = err.code === 11000 ? 'Email or name is already registered' : 'Unable to start account registration';
    return res.status(err.code === 11000 ? 409 : 500).json({ success: false, message });
  }
}

async function verifySignupOtp(req, res) {
  try {
    const normalizedEmail = String(req.body.useremail || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();

    if (!normalizedEmail || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: 'Enter the email address and the 6-digit code' });
    }

    const pendingSignup = await PendingSignup.findOne({
      useremail: normalizedEmail,
      expiresAt: { $gt: new Date() },
    });
    if (!pendingSignup) {
      return res.status(400).json({ success: false, message: 'Registration code has expired. Request a new one.' });
    }

    if (pendingSignup.otpAttempts >= 5) {
      await PendingSignup.findOneAndDelete({
        _id: pendingSignup._id,
        otpHash: pendingSignup.otpHash,
        otpAttempts: { $gte: 5 },
      });
      return res.status(429).json({ success: false, message: 'Too many incorrect codes. Start registration again.' });
    }

    if (!constantTimeHashMatch(pendingSignup.otpHash, otp)) {
      const failedAttempt = await PendingSignup.findOneAndUpdate(
        {
          _id: pendingSignup._id,
          otpHash: pendingSignup.otpHash,
          expiresAt: { $gt: new Date() },
          $or: [{ otpAttempts: { $lt: 4 } }, { otpAttempts: { $exists: false } }],
        },
        { $inc: { otpAttempts: 1 } },
        { new: true }
      );
      if (!failedAttempt) {
        const lockedSignup = await PendingSignup.findOneAndDelete({
          _id: pendingSignup._id,
          otpHash: pendingSignup.otpHash,
          expiresAt: { $gt: new Date() },
          otpAttempts: { $gte: 4 },
        });
        if (lockedSignup) {
          return res.status(429).json({ success: false, message: 'Too many incorrect codes. Start registration again.' });
        }
      }
      return res.status(400).json({ success: false, message: 'That code is incorrect. Please try again.' });
    }

    const consumedSignup = await PendingSignup.findOneAndDelete({
      _id: pendingSignup._id,
      otpHash: pendingSignup.otpHash,
      expiresAt: { $gt: new Date() },
      $or: [{ otpAttempts: { $lt: 5 } }, { otpAttempts: { $exists: false } }],
    });
    if (!consumedSignup) {
      return res.status(400).json({ success: false, message: 'Registration code has expired or was already used. Request a new one.' });
    }

    const user = await User.create({
      username: consumedSignup.username,
      useremail: consumedSignup.useremail,
      userpassword: consumedSignup.userpassword,
      userrole: 'user',
    });

    const token = setuser(user);
    res.cookie('uid', token, cookieOptions);
    return res.status(201).json({
      success: true,
      message: 'Email verified and account created',
      user: {
        _id: user._id,
        username: user.username,
        useremail: user.useremail,
        usermobile: user.usermobile,
        role: user.userrole,
      },
    });
  } catch (error) {
    console.error('Signup OTP verification failed:', error);
    const message = error.code === 11000 ? 'Email or name is already registered' : 'Unable to verify the code';
    return res.status(error.code === 11000 ? 409 : 500).json({ success: false, message });
  }
}

async function login(req, res) {
  try {
    const { username, userpassword } = req.body;

    if (typeof username !== 'string' || !username.trim() || typeof userpassword !== 'string' || !userpassword) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    const user = await findUserByIdentifier(username);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    const isMatch = await bcrypt.compare(userpassword, user.userpassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    const token = setuser(user);

    res.cookie('uid', token, cookieOptions);

    res.json({
      success: true,
      message: 'Login success',
      user: {
        _id: user._id,
        username: user.username,
        useremail: user.useremail,
        usermobile: user.usermobile,
        role: user.userrole,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Login error' });
  }
}

async function getCurrentUser(req, res) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }

  const user = await User.findById(req.user._id)
    .select('username useremail usermobile userrole createdAt updatedAt')
    .lean();
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const internships = await Interns.find({ userId: req.user._id })
    .select('appliedInternshipTitle appliedInternshipDuration appliedInternshipStartDate status createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return res.json({
    success: true,
    user: {
      ...user,
      role: user.userrole,
      internships,
    },
  });
}

async function sendOtp(req, res) {
  try {
    const { username } = req.body;

    if (typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ success: false, message: 'Username is required' });
    }

    const user = await findUserByIdentifier(username);
    if (!user) {
      return res.status(200).json({ success: true, message: 'If that account exists, a verification code will be sent.' });
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          resetOtp: otpHash,
          resetOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
          resetOtpAttempts: 0,
          resetPasswordVerified: false,
          resetPasswordToken: null,
          resetPasswordTokenExpiresAt: null,
        },
      }
    );

    try {
      await sendPasswordResetOtpEmail({
        to: user.useremail,
        username: user.username,
        otp,
      });
      return res.json({ success: true, message: 'If that account exists, a verification code will be sent.' });
    } catch (emailError) {
      console.error('[OTP] Email sending failed');
      await User.updateOne(
        { _id: user._id, resetOtp: otpHash },
        {
          $set: {
            resetOtp: null,
            resetOtpExpiresAt: null,
            resetOtpAttempts: 0,
          },
        }
      );
      return res.status(503).json({ success: false, message: 'Unable to send OTP. Please try again later.' });
    }
  } catch (error) {
    console.error('[OTP] Error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to send OTP' });
  }
}

async function verifyOtp(req, res) {
  try {
    const { username, otp } = req.body;
    const normalizedOtp = String(otp || '').trim();

    if (typeof username !== 'string' || !username.trim() || !/^\d{6}$/.test(normalizedOtp)) {
      return res.status(400).json({ success: false, message: 'Username and OTP are required' });
    }

    const user = await findUserByIdentifier(username);
    if (!user || !user.resetOtp || !user.resetOtpExpiresAt || user.resetOtpExpiresAt <= new Date()) {
      return res.status(400).json({ success: false, message: 'OTP is invalid or expired. Request a new one.' });
    }

    if ((user.resetOtpAttempts || 0) >= 5) {
      await User.updateOne(
        { _id: user._id, resetOtp: user.resetOtp, resetOtpAttempts: { $gte: 5 } },
        { $set: { resetOtp: null, resetOtpExpiresAt: null, resetOtpAttempts: 0 } }
      );
      return res.status(429).json({ success: false, message: 'Too many incorrect codes. Request a new OTP.' });
    }

    if (!constantTimeHashMatch(user.resetOtp, normalizedOtp)) {
      const activeOtp = {
        _id: user._id,
        resetOtp: user.resetOtp,
        resetOtpExpiresAt: { $gt: new Date() },
      };
      const failedAttempt = await User.findOneAndUpdate(
        {
          ...activeOtp,
          $or: [
            { resetOtpAttempts: { $lt: 4 } },
            { resetOtpAttempts: { $exists: false } },
          ],
        },
        { $inc: { resetOtpAttempts: 1 } },
        { new: true }
      );
      if (!failedAttempt) {
        const lockedUser = await User.findOneAndUpdate(
          { ...activeOtp, resetOtpAttempts: { $gte: 4 } },
          { $set: { resetOtp: null, resetOtpExpiresAt: null, resetOtpAttempts: 0 } },
          { new: true }
        );
        if (lockedUser) {
          return res.status(429).json({ success: false, message: 'Too many incorrect codes. Request a new OTP.' });
        }
      }
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const tokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const verifiedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        resetOtp: user.resetOtp,
        resetOtpExpiresAt: { $gt: new Date() },
        $or: [
          { resetOtpAttempts: { $lt: 5 } },
          { resetOtpAttempts: { $exists: false } },
        ],
      },
      {
        $set: {
          resetOtp: null,
          resetOtpExpiresAt: null,
          resetOtpAttempts: 0,
          resetPasswordVerified: true,
          resetPasswordToken: hashToken(resetToken),
          resetPasswordTokenExpiresAt: tokenExpiresAt,
        },
      },
      { new: true }
    ).select('_id');
    if (!verifiedUser) {
      return res.status(400).json({ success: false, message: 'OTP is invalid, expired, or already used.' });
    }

    return res.json({ success: true, message: 'OTP verified successfully', resetToken });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to verify OTP' });
  }
}

async function forgotPassword(req, res) {
  try {
    const { username, newPassword, confirmPassword, resetToken } = req.body;

    if (!username || !newPassword || !confirmPassword || !resetToken) {
      return res.status(400).json({ success: false, message: 'Username, new password, confirm password and verification token are required' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    const user = await findUserByIdentifier(username);
    if (!user) {
      return res.status(403).json({ success: false, message: 'Please verify OTP before resetting your password' });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        resetPasswordVerified: true,
        resetPasswordToken: hashToken(resetToken),
        resetPasswordTokenExpiresAt: { $gt: new Date() },
      },
      {
        $set: {
          userpassword: newPasswordHash,
          resetPasswordVerified: false,
          resetPasswordToken: null,
          resetPasswordTokenExpiresAt: null,
        },
      },
      { new: true }
    ).select('_id');
    if (!updatedUser) {
      return res.status(403).json({ success: false, message: 'Please verify OTP before resetting your password' });
    }

    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to update password' });
  }
}

async function updateCurrentUser(req, res) {
  try {
    const { username, useremail } = req.body;

    if (typeof username !== 'string' || typeof useremail !== 'string') {
      return res.status(400).json({ success: false, message: 'Username and email are required' });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = useremail.trim().toLowerCase();
    if (normalizedUsername.length < 2 || normalizedUsername.length > 80) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters' });
    }
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required' });
    }

    const currentUser = await User.findById(req.user._id);
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const existingUsername = await User.findOne({ username: normalizedUsername, _id: { $ne: currentUser._id } }).select('_id').lean();
    if (existingUsername) {
      return res.status(400).json({ success: false, message: 'Username already in use' });
    }

    const existingEmail = await User.findOne({ useremail: normalizedEmail, _id: { $ne: currentUser._id } }).select('_id').lean();
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email already in use' });
    }

    currentUser.username = normalizedUsername;
    currentUser.useremail = normalizedEmail;
    await currentUser.save();

    const internships = await Interns.find({ userId: req.user._id })
      .select('appliedInternshipTitle appliedInternshipDuration appliedInternshipStartDate status createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const userData = {
      _id: currentUser._id,
      username: currentUser.username,
      useremail: currentUser.useremail,
      usermobile: currentUser.usermobile,
      role: currentUser.userrole,
      userrole: currentUser.userrole,
      createdAt: currentUser.createdAt,
      updatedAt: currentUser.updatedAt,
      internships,
    };

    return res.json({ success: true, message: 'Profile updated successfully', user: userData });
  } catch (error) {
    const duplicateError = error.code === 11000 ? 'Email or username already registered' : 'Unable to update profile';
    return res.status(500).json({ success: false, message: duplicateError });
  }
}

function logout(req, res) {
  res.clearCookie('uid', {
    ...cookieOptions,
    maxAge: undefined,
  });

  res.json({ success: true, message: 'Logged out successfully' });
}

module.exports = {
  requestSignupOtp,
  verifySignupOtp,
  getSignupCaptcha,
  login,
  setuser,
  getuser,
  getCurrentUser,
  updateCurrentUser,
  sendOtp,
  verifyOtp,
  forgotPassword,
  logout,
};
