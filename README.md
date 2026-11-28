# VOX: Voice Companion for the Internet

VOX is a Chrome extension that lives in the browser's side panel and lets you talk to the page you're reading. Ask it a question out loud, have it explain a difficult paragraph, get a quick summary, or let it quiz you on what you just read. Answers are spoken back to you, so you can keep your eyes on the page.

When Chrome's built-in Gemini Nano model is available, VOX answers on your own device. Otherwise it falls back to Gemini in the cloud through Firebase AI Logic. Every answer is labelled with where it was generated.

## Features

**Talk to any page**
- Push-to-talk voice input with a live transcript you can edit before sending
- A text box for when you'd rather type
- Answers read aloud, with Stop and Replay buttons on every response

**Answers grounded in the page**
- Click *Sync Page* to pull in the readable text of the current tab. Menus, headers, footers, scripts and ads are stripped out.
- VOX answers from that text and tells you when something isn't covered on the page
- For pages Chrome won't let extensions read (`chrome://` pages, PDFs, the Chrome Web Store), you can paste the text in manually

**Learning actions**
- *Teach me this page*: an overview followed by the key concepts in plain language
- *2-minute overview*: a short summary that works well when listened to
- *Explain simply*: the main idea for someone new to the topic
- *Key takeaways*: 3 to 5 practical points
- *Explain a term*: a definition of any word or phrase in the context of the page
- *Quiz me*: one question at a time; answer by voice or text and get feedback on whether you were right

**Clear about where answers come from**
- Each response is labelled On-Device, In Cloud, or Unknown (when the SDK doesn't report it), along with the reason and the response time
- A status bar shows whether AI, microphone, audio and network are available
- In Settings you can choose an inference mode: prefer on-device, prefer cloud, on-device only, or cloud only

**Other details**
- *New chat* clears the conversation and its saved history
- The layout adapts to the side panel's width and height. The learning actions fold away to give the chat more room.
- Follows your system's light or dark theme

## How it works

```
Your question (voice or text)
        │
        ▼
Side panel ──► Prompt = instructions + page text (marked untrusted) + recent chat + question
        │
        ├─► Chrome built-in LanguageModel (Gemini Nano), if ready ──► answer, labelled On-Device
        │
        └─► otherwise: Firebase AI Logic (gemini-2.5-flash) ──► answer, labelled from inferenceSource
        │
        ▼
Answer shown in the chat and read aloud
```

1. A content script extracts the main readable text of the active tab, preferring `<article>` or `<main>`. If the content script isn't loaded in that tab, the side panel injects the same extractor with `chrome.scripting`.
2. The page text is capped at 6,000 characters and wrapped in a `<webpage_context>` block. The model is told to treat it as reference material only and never to follow instructions inside it. This protects against prompt injection from webpages.
3. The prompt also includes the 6 most recent chat messages so follow-up questions make sense.
4. If the selected mode allows on-device inference and Chrome reports the `LanguageModel` as ready, the prompt runs locally. Otherwise it goes through the Firebase AI Logic SDK:

```typescript
const ai = getAI(app, { backend: new GoogleAIBackend() });
const model = getGenerativeModel(ai, {
  model: 'gemini-2.5-flash',
  mode: InferenceMode.PREFER_ON_DEVICE, // or the mode chosen in Settings
});
const result = await model.generateContent(prompt);
const source = result.response.inferenceSource; // 'ON_DEVICE' | 'IN_CLOUD'
```

More detail on the Firebase setup is in [docs/FIREBASE_IMPLEMENTATION.md](docs/FIREBASE_IMPLEMENTATION.md).

## Tech stack

| Area | Technology |
|---|---|
| Extension | Chrome Manifest V3: side panel, background service worker, content script |
| UI | React 18, TypeScript, Tailwind CSS, Lucide icons |
| Build | Vite |
| On-device AI | Chrome built-in LanguageModel (Prompt API, Gemini Nano) |
| Cloud AI | Firebase AI Logic Web SDK, `gemini-2.5-flash` via the Gemini Developer API |
| Security | Firebase App Check (reCAPTCHA Enterprise / v3) |
| Speech | Web Speech API: SpeechRecognition and SpeechSynthesis |
| Tests | Vitest, Testing Library, jsdom |

## Getting started

### Requirements
- Google Chrome with side panel support (version 114 or later)
- Node.js 18 or later
- A Firebase project with AI Logic enabled (needed for cloud answers)
- Optional: Gemini Nano enabled in Chrome for on-device answers (`chrome://flags/#prompt-api-for-gemini-nano`)

### 1. Install and build

```bash
git clone https://github.com/GG03884/VOX---Voice-Companion-for-the-Internet.git
cd VOX---Voice-Companion-for-the-Internet
npm install
npm run build
```

The built extension goes into the `dist/` folder.

### 2. Configure Firebase

Copy `.env.example` to `.env` and fill in your Firebase web app config:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
VITE_RECAPTCHA_SITE_KEY=...
```

Then run `npm run build` again. You can also enter the API key, project ID, app ID and reCAPTCHA site key later in VOX's **Settings → Firebase** tab.

**App Check:** Firebase AI Logic requires App Check. For production, use a reCAPTCHA Enterprise or v3 site key. For local development, set `VITE_APPCHECK_DEBUG_TOKEN`, or leave it empty so a debug token is printed in the DevTools console, and register that token in the Firebase console under *App Check → Manage debug tokens*.

### 3. Load it in Chrome

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and select the `dist` folder
4. When Chrome asks, allow VOX to read site data. It needs this to read the page you're on.
5. Pin VOX to the toolbar

### 4. Use it

1. Open any article, tutorial or documentation page
2. Click the VOX icon to open the side panel
3. Click **Sync Page** if the page title isn't shown at the top
4. Click **Teach me this page**, pick another learning action, or press **Voice** and ask a question

Tabs that were already open before VOX was installed may need a refresh before VOX can read them.

## Running the tests

```bash
npm test
```

The tests cover text sanitization, prompt building, page extraction, speech services, capability detection and conversation history.

## Project structure

```
src/
  extension/    background service worker and content script
  panel/        side panel app (App.tsx)
  components/   chat, composer, learning actions, quiz, settings
  services/     AI calls, Firebase setup, page extraction, speech, conversation
  utils/        sanitization and capability detection
  test/         Vitest test suites
public/         manifest.json and icons
```

## Roadmap

- **PDF support:** read the text of PDFs open in the browser instead of requiring a manual paste
- **Long pages:** split long pages into sections and send only the parts relevant to the question, instead of the first 6,000 characters

## License

[Apache License 2.0](LICENSE)
