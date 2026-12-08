const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const {
  getEmailStatus,
  sendEmailDiagnostic,
  verifyEmailTransport,
} = require('../utils/emailService');

async function main() {
  if (!getEmailStatus().configured) {
    console.error('SMTP verify failed: EMAIL_USER or EMAIL_PASS is not configured');
    process.exitCode = 1;
    return;
  }

  try {
    await verifyEmailTransport();
    console.log('SMTP_VERIFY_SUCCESS: Gmail connection and authentication passed');
  } catch (error) {
    console.error('SMTP_VERIFY_FAILED:', {
      code: error.code || null,
      responseCode: error.responseCode || null,
      command: error.command || null,
      message: error.message,
    });
    process.exitCode = 1;
    return;
  }

  const testRecipient = process.env.EMAIL_TEST_TO;
  if (!testRecipient) {
    console.log('SMTP send skipped: set EMAIL_TEST_TO to send a test email');
    return;
  }

  try {
    const info = await sendEmailDiagnostic(testRecipient);
    console.log('SMTP_SEND_RESULT:', {
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
    });
  } catch (error) {
    console.error('SMTP_SEND_FAILED:', {
      code: error.code || null,
      responseCode: error.responseCode || null,
      command: error.command || null,
      message: error.message,
    });
    process.exitCode = 1;
  }
}

main();
