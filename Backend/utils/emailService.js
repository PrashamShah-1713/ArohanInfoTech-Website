const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) {
    throw new Error('Email service is not configured');
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE
    ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
    : port === 465;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure,
    requireTLS: !secure,
    pool: true,
    maxConnections: 1,
    maxMessages: 100,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
    auth: { user, pass: pass.replace(/\s/g, '') },
  });

  return transporter;
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function getEmailStatus() {
  return {
    initialized: transporter !== null,
    configured: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS),
  };
}

async function verifyEmailTransport() {
  return getTransporter().verify();
}

async function sendEmailDiagnostic(to) {
  if (!to) {
    throw new Error('Test recipient email address is required');
  }

  return getTransporter().sendMail({
    from: process.env.EMAIL_FROM || `"Arohan InfoTech" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Arohan InfoTech SMTP Test',
    text: 'This is a test email from Arohan InfoTech.',
  });
}

async function sendPasswordResetOtpEmail({ to, username, otp }) {
  if (!to) {
    throw new Error('Recipient email address is required');
  }

  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM || `"Arohan InfoTech" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Arohan InfoTech: Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.7;">
        <h2 style="color: #0f172a;">Hello ${escapeHtml(username || 'User')},</h2>
        <p>Your password reset OTP is:</p>
        <p style="font-size: 24px; font-weight: 700; letter-spacing: 4px;">${escapeHtml(otp)}</p>
        <p>This code is valid for 10 minutes. Use it to verify your identity before setting a new password.</p>
      </div>
    `,
  });
}

async function sendSignupOtpEmail({ to, username, otp }) {
  if (!to) {
    throw new Error('Recipient email address is required');
  }

  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM || `"Arohan InfoTech" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Arohan InfoTech: Verify your email address',
    html: `
      <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.7;">
        <h2 style="color: #0f2f76;">Hello ${escapeHtml(username || 'there')},</h2>
        <p>Use this one-time code to finish creating your Arohan InfoTech account:</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 6px;">${escapeHtml(otp)}</p>
        <p>This code expires in 10 minutes. If you did not request an account, you can ignore this email.</p>
      </div>
    `,
  });
}

async function sendInternshipEnrollmentEmail({ to, username, internshipTitle, internshipDuration, startDate, userDetails }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return { success: true, skipped: true, message: 'Email notification skipped - service not configured' };
  }

  if (!to) {
    return { success: false, message: 'No recipient email provided' };
  }

  try {
    const mailResult = await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || `"Arohan InfoTech" <${process.env.EMAIL_USER}>`,
      to,
      subject: `Arohan InfoTech: Career Application Confirmed - ${internshipTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.7;">
          <h2 style="color: #0f172a;">Hello ${escapeHtml(username || 'Applicant')},</h2>
          <p>Your career application has been successfully recorded.</p>
          <p><strong>Career opportunity:</strong> ${escapeHtml(internshipTitle || 'Career opportunity')}</p>
          <p><strong>Duration:</strong> ${escapeHtml(internshipDuration || 'As per internship listing')}</p>
          <p><strong>Start date:</strong> ${escapeHtml(startDate ? new Date(startDate).toLocaleDateString() : 'To be announced')}</p>
          <p><strong>Your details:</strong></p>
          <ul>
            <li>Name: ${escapeHtml(userDetails?.name || username || 'N/A')}</li>
            <li>Email: ${escapeHtml(userDetails?.email || to)}</li>
            <li>Course: ${escapeHtml(userDetails?.course || 'N/A')}</li>
            <li>College: ${escapeHtml(userDetails?.college || 'N/A')}</li>
          </ul>
          <p>Thank you for choosing Arohan InfoTech. We will contact you shortly with the next steps.</p>
        </div>
      `,
    });

    return { success: true, messageId: mailResult.messageId };
  } catch (error) {
    console.error('[EMAIL] Enrollment notification failed:', error.message);
    return { success: false, message: 'Email notification could not be sent' };
  }
}

module.exports = {
  sendPasswordResetOtpEmail,
  sendSignupOtpEmail,
  sendInternshipEnrollmentEmail,
  getEmailStatus,
  verifyEmailTransport,
  sendEmailDiagnostic,
};
