const express = require('express');
const router = express.Router();
const authMiddleware = require('../Middlewares/middleware');
const { authLimiter, otpLimiter } = require('../Middlewares/security');
const { requestSignupOtp, verifySignupOtp, getSignupCaptcha, login, getCurrentUser, updateCurrentUser, logout, sendOtp, verifyOtp, forgotPassword } = require('../controllers/authcontroller');

router.post('/signup/captcha', authLimiter, getSignupCaptcha);
router.post('/signup/request-otp', otpLimiter, requestSignupOtp);
router.post('/signup/verify-otp', otpLimiter, verifySignupOtp);
router.post('/login', authLimiter, login);
router.post('/send-otp', otpLimiter, sendOtp);
router.post('/verify-otp', otpLimiter, verifyOtp);
router.post('/forgot-password', authLimiter, forgotPassword);
router.get('/me', authMiddleware, getCurrentUser);
router.patch('/profile', authMiddleware, updateCurrentUser);
router.post('/logout', authMiddleware, logout);

module.exports = router;