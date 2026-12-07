# ArohanInfoTech-Website
This is brand website 

## Account registration security

New accounts are created after email verification with a one-time code. Signup also uses a first-party arithmetic challenge created and verified by the backend. Challenges expire after five minutes, can only be used once, and allow up to five attempts. Signup and challenge endpoints are rate-limited.

Configure SMTP in `Backend/.env` and in the backend deployment environment:

- `EMAIL_USER` — the SMTP account email address.
- `EMAIL_PASS` — the SMTP password or provider app password.
- `SMTP_HOST`, `SMTP_PORT`, and `SMTP_SECURE` — SMTP connection settings. Defaults are Gmail on port 587 with STARTTLS.
- `EMAIL_FROM` — optional sender display name/address; defaults to the SMTP account.
- `JWT_SECRET` — used to protect OTP verification data and sign sessions.

Email verification codes expire after 10 minutes and allow up to five attempts. Password reset uses an email OTP. Internship applications send a confirmation email asynchronously.
