# ArohanInfoTech-Website
This is brand website 

## Account registration security

New accounts are created only after the email address is verified with a one-time code. Signup also uses a first-party arithmetic challenge that is created and verified by the backend. Challenges expire after five minutes, can only be used once, and allow up to five attempts.

Configure the existing email settings so the backend can send signup verification codes:

- `EMAIL_USER` and `EMAIL_PASS` — credentials used by the backend to send signup verification codes.

The custom challenge adds basic friction for simple automated submissions; it is not as effective as a managed bot-detection service against sophisticated bots. Signup and challenge endpoints are also rate-limited. Signup and password-reset OTPs expire after 10 minutes and are limited to five verification attempts. Password-reset authorization expires 10 minutes after the OTP is verified. Users can log in with their username or email address.
