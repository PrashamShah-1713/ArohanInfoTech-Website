# ArohanInfoTech-Website
This is brand website 

## Account registration security

New accounts are created only after the email address is verified with a one-time code. The signup flow also requires Cloudflare Turnstile verification; the backend validates the token with Cloudflare before sending an OTP.

Configure these environment variables before enabling account registration:

- `TURNSTILE_SECRET_KEY` — private Turnstile secret, set only on the backend.
- `VITE_TURNSTILE_SITE_KEY` — public Turnstile site key, set on the frontend before its production build.
- `EMAIL_USER` and `EMAIL_PASS` — credentials used by the backend to send signup verification codes.

Create a Turnstile widget in the Cloudflare dashboard for the frontend hostnames, then add its site key and secret to the matching frontend and backend environments. For local development, put the frontend key in `Frontend/.env.local` and the secret in `Backend/.env`; both environment files are ignored by Git. The signup form fails closed if the widget or backend secret is missing. OTPs expire after 10 minutes and are limited to five verification attempts.
