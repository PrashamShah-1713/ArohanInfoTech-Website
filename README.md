# ArohanInfoTech-Website
This is brand website 

## Account sign-in and registration

The login and account-creation pages offer both Auth0 Universal Login and the existing username/email + password system. Existing Arohan accounts continue to use the backend session-cookie authentication; Auth0 domain and client ID are configured in `Frontend/src/contexts/Auth0ProviderWithNavigate.jsx` and can be overridden with `VITE_AUTH0_DOMAIN` and `VITE_AUTH0_CLIENT_ID`.

In the Auth0 application settings, add the development origin (normally `http://localhost:5173`) and your deployed frontend origin to **Allowed Callback URLs**, **Allowed Logout URLs**, and **Allowed Web Origins**.

Password reset is available through the existing backend OTP flow for legacy accounts, or through the Auth0-hosted login screen for Auth0 accounts. Enable the appropriate Auth0 database connection and its signup/email verification settings in the Auth0 dashboard.

This integration is a browser-based Single Page Application and does not configure machine-to-machine credentials, Management API access, or enterprise identity connections. That keeps the app's Auth0 implementation within the Free-plan feature set; Auth0 currently lists up to 25,000 monthly active users, 1,000 machine-to-machine tokens, and one enterprise connection on Free. The app does not consume M2M tokens or configure an enterprise connection. Auth0 enforces tenant limits and any billing changes, so confirm current usage and plan details in the [Auth0 pricing page](https://auth0.com/pricing).

The current backend still uses its existing session-cookie authentication and does not yet verify Auth0 access tokens. Protected backend features (including account profile data, internship enrollment, and admin APIs) therefore work with legacy sessions, but require a separate Auth0 API audience and backend token-verification/user-mapping integration before they can use Auth0 identities. Admin access remains denied by default for Auth0 users rather than being inferred from a client-side profile.
