const mongoose = require('mongoose');

const pendingSignupSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    useremail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    usermobile: {
      type: Number,
      required: true,
    },
    userpassword: {
      type: String,
      required: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    otpAttempts: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PendingSignup', pendingSignupSchema);
