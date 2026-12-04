# NexusCall

Local AI telecalling app with ARIA, a browser voice demo, real Twilio phone calls, persistent campaign contacts, and call analytics.

```powershell
cd D:\ai-telecaller
npm run dev
```

Open http://localhost:3000. The first visit to `/login` lets you create your workspace owner account; later visits use the same email and password. Backend: http://localhost:5000. See [DEMO_RUNBOOK.md](DEMO_RUNBOOK.md) for setup, a presentation flow, CSV format, and fallbacks.

## Implemented flows

- **Phone Calls `/phone`:** dial a recipient, poll call state/transcript, inspect intent/sentiment/stage/LLM latency, hang up, and view the saved summary. The latest viewed session survives page refresh.
- **Campaigns `/campaign`:** save drafts, import CSV contacts, review row errors, start/resume/pause/stop sequential outbound dialing, and inspect each contact's result. The worker respects the campaign date, timezone and daily limit. A dialing error pauses the campaign. Failed recipients are not automatically retried.
- **Browser demo `/live`:** browser speech recognition and speech synthesis by default, LLM replies, full transcript and summary. No ElevenLabs key is needed in this mode. Use Chrome; browser recognition availability varies and may require internet. Text input works when recognition or the mic is unavailable. Optional `BROWSER_VOICE_ENGINE=elevenlabs` enables the complete-utterance recorder and ElevenLabs STT/TTS instead.
- **Dashboard and Analytics:** actual SQLite call results with periodic refresh and CSV export. Failed, canceled and unanswered calls retain their real outcomes.
- **Feedback:** reviews and ratings persist in SQLite; no seeded customer reviews.
- **Recovery:** sessions and transcripts persist; after restarting, campaigns pause for manual review while remote call status is reconciled. Do Not Call requests persist and block future calls.

## Configuration

Use `backend/.env.example` as the reference; put real credentials only in `backend/.env`. Restart the backend after configuration changes. Never commit `.env`, `.env.backup`, `serviceAccountKey.json`, or the database.

Groq is accessed through its OpenAI-compatible endpoint. `openai/gpt-oss-20b` was verified against this account; the former Llama model returned a provider rejection. Model availability can change. Polly is the default phone voice. Set `TWILIO_TTS=elevenlabs` to use ElevenLabs phone audio instead. Trial recipients must be verified in Twilio. `TWILIO_PHONE_NUMBER` must be your account-owned or verified caller number in E.164 format.

Twilio calls need public HTTPS callbacks. Set `NGROK_AUTHTOKEN` (the existing ngrok agent config also works), or provide `PUBLIC_URL`. Signed Twilio webhooks are validated before processing. Keep the backend and tunnel alive throughout the call.

System indicators check configuration; a real provider request is needed to verify working credentials. Normal turns use the language model rather than a keyword response bank. If both models are unavailable, ARIA asks the customer to retry and does not invent a business answer. Explicit Do Not Call requests are enforced even during an outage. No response-time guarantee is made: displayed latency measures the LLM turn, not the entire phone audio pipeline.

## Architecture

React + Vite + Tailwind + Framer Motion + Recharts → Express → Groq-compatible LLM / ElevenLabs / Twilio REST and TwiML Gather. SQLite (`better-sqlite3`, WAL) lives at `backend/data/voiceiq.db`. Optional Firebase is retained; initialization can fall back to SQLite, then memory if storage is unavailable. The local demo uses SQLite. Asterisk supports basic dialing only; an AI media bridge is not implemented.

API groups: `/api/health`, `/api/call`, `/api/voice`, `/api/twilio`, `/api/campaign`, `/api/analytics`, `/api/feedback`, `/api/telephony`. `frontend/src/services/api.js` defaults to `/api` through the Vite proxy, or `VITE_API_BASE_URL` at build time.

Callback and meeting requests are lead outcomes for the sales team; the app does not send WhatsApp/email or create calendar events. The app is a local workspace with a single owner login. Passwords are hashed and workspace APIs require an HttpOnly session cookie. See CONSOLIDATION.md for the merged features and backup folders.

## Checks

```powershell
npm test
npm run build
```

The integration suite uses an ephemeral server, isolated SQLite database and simulated providers. It does not read `.env`, spend credits, or call real numbers. To test the actual configured LLM separately:

```powershell
cd backend
node --env-file=.env tests/live-llm-check.js
```

That script uses a temporary database and real LLM requests, disables speech synthesis and never places phone calls. Respect account rate limits when running it repeatedly.

Source backups are in `.backups`. `PROJECT_REPORT.md` is the historical academic report and may describe an earlier implementation.

## Campaign-aware ARIA

In Campaigns, create a campaign or pause it and choose **Edit context**. Add the business, product, offer, **Business knowledge and FAQs** (up to 20,000 characters), and qualification guidance. Include verified prices, eligibility, warranty/refund policies, hours and exceptions. Missing details require human confirmation. Save before starting a new call. Each call keeps a snapshot so edits do not change facts halfway through a conversation.

Campaign queues automatically load this knowledge. For a manual phone call or Browser studio conversation, select the campaign in **Campaign knowledge** first. ARIA receives recent dialogue, relevant earlier customer statements and relevant knowledge excerpts, then generates a fresh spoken response. Larger notes use text retrieval rather than model training.

Groq conversations use the configured LLM_MODEL, with openai/gpt-oss-120b as the default recovery model. Override LLM_FALLBACK_MODEL if needed. A shared six-second model deadline bounds both attempts; this does not include speech recognition, playback or network delays elsewhere. Invalid JSON, unsupported action promises and premature question-turn closures trigger recovery. This is contextual inference, not fine-tuning or a guarantee of perfect factual answers. The app still records callback/message/meeting requests for human follow-up; it does not perform those actions.

When C: has no free space, isolated tests can use a directory on D::

```powershell
New-Item -ItemType Directory -Path D:\ai-telecaller\.tmp -Force
$env:NEXUSCALL_TEST_TMPDIR="D:\ai-telecaller\.tmp"
npm test
```
