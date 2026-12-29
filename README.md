# FixFinder MVP

## Setup
1. Install Node.js 20.6 or newer.
2. Copy `.env.example` to `.env` and add your API key from the Anthropic Console (API usage is paid).
3. Run `node --env-file=.env server.js`
4. Open http://localhost:3000

No packages to install. Never put the key in `index.html`.

## Files
- `index.html`: the whole app (HTML, CSS and JavaScript)
- `assets/logo.svg`: browser tab icon
- `server.js`: serves the page and calls the AI with your key

## Features
Chat with short replies, saved chat history (this browser only, pictures not stored), photo upload and camera capture. AI answers need the server and API key.

## Limits of this version
No professionals page, pricing, voice button, read aloud, accounts or payments. Daily limits are per IP address and reset when the server restarts.

## Before going public
1. HTTPS (required for camera and microphone away from localhost).
2. Accounts and a database for history, family profiles and maintenance records.
3. Persistent rate limiting, spend caps and abuse monitoring.
4. A payment gateway available in your country, with server-verified webhooks that set the plan in `planFor()`.
5. Privacy policy, terms and data deletion.
6. Verified provider onboarding before showing real professionals.
7. Safety testing with real cases, automated tests and error monitoring.

## Test checklist
Phone and desktop widths, denying camera/mic permission, switching cameras, image uploads, chat with no key, deleting and searching history.
