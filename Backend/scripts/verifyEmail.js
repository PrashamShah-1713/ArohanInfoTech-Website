const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const { getEmailStatus, verifyEmailTransport } = require('../utils/emailService');

async function main() {
  if (!getEmailStatus().configured) {
    console.error('SMTP verify failed: EMAIL_USER or EMAIL_PASS is not configured');
    process.exitCode = 1;
    return;
  }

  try {
    await verifyEmailTransport();
    console.log('SMTP verify succeeded');
  } catch (error) {
    console.error('SMTP verify failed:', JSON.stringify({
      code: error.code || null,
      responseCode: error.responseCode || null,
      command: error.command || null,
    }));
    process.exitCode = 1;
  }
}

main();
