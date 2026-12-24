# Bijli Buddy

Bijli Buddy is a responsive home-energy helper for Pakistani households. It includes a sample area-based power schedule, an appliance-based monthly bill estimate, personalized energy-saving ideas, and an optional Gemini-powered electricity-bill explainer.

## Run locally

Requirements: Node.js 20.6+ on the 20.x line, or Node.js 22+.

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

The React UI is built with Vite. Tailwind CSS is compiled from `src/tailwind.css` into `public/styles.css`, then Vite copies it with the other public assets into `dist/`. Run `npm run dev:css` while editing styles, and `npm run build` to generate the production app.

## Enable bill-photo explanations

1. Create a Gemini API key in Google AI Studio.
2. Copy `.env.example` to `.env`.
3. Add the key as `GEMINI_API_KEY=your_key`.
4. Restart the server.

The key is read only by the Node server or serverless function and is not sent to the browser. The bill image is sent to the Gemini API for analysis. The app accepts JPG, PNG, or WebP images up to 3 MB to stay within serverless request limits. If no API key is configured, the bill reader returns a clear setup message.

## Deploy to Vercel

Import the GitHub repository in Vercel and keep the build command as `npm run build` with `dist` as the output directory (both are set in `vercel.json`). Add `GEMINI_API_KEY` to the project's Environment Variables before using bill-photo analysis. The `/api/analyze-bill` route runs as a Vercel Function; the local `server.mjs` serves the production build and API for development.

## Features

- **Power schedule:** choose a city and area to view a weekly example schedule. Browser notification permission can be enabled from the schedule screen.
- **Bill calculator:** add, remove, and edit appliances, wattage, quantity, and daily use. The estimate is monthly kWh multiplied by the adjustable per-unit rate.
- **Savings ideas:** practical recommendations are prioritized using the appliances entered in the calculator, with illustrative saving amounts.
- **Bill reader:** upload a bill image and request a summary in simple English, Roman Urdu, or Urdu.
- **Responsive layout:** full desktop sidebar, compact tablet navigation, and a labeled bottom navigation on phones.
- Calculator inputs and location are saved in the current browser using local storage.

## Important notes

- Power schedules are **illustrative demo data**, not live utility schedules. Confirm outage times with your electricity provider.
- The default rate of **PKR 45 per kWh** is a user-adjustable example, not an official tariff. The estimate excludes taxes, fixed fees, and tariff slabs.
- Savings amounts are indicative only. Actual savings depend on household usage and appliance efficiency.
- AI can misread bill details. Verify all amounts and dates against the original bill.

## Project structure

```text
bijli-buddy/
├── api/
│   └── analyze-bill.js
├── src/
│   ├── App.jsx
│   ├── bill-analysis.mjs
│   ├── main.jsx
│   └── tailwind.css
├── public/
│   └── styles.css (generated)
├── test/
│   └── bill-analysis.test.mjs
├── index.html
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
├── server.mjs
├── tailwind.config.cjs
└── vercel.json
```
