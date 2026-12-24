# Bijli Buddy

Bijli Buddy is a responsive home-energy helper for Pakistani households. It includes a sample area-based power schedule, an appliance-based monthly bill estimate, personalized energy-saving ideas, and an optional Gemini-powered electricity-bill explainer.

## Run locally

Requirements: Node.js 20.6 or newer.

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

The UI is styled through Tailwind CSS component utilities in `src/tailwind.css` and compiled into `public/styles.css` when the app starts. Use `npm run dev:css` while editing styles, and `npm run build` to generate a production stylesheet.

## Enable bill-photo explanations

1. Create a Gemini API key in Google AI Studio.
2. Copy `.env.example` to `.env`.
3. Add the key as `GEMINI_API_KEY=your_key`.
4. Restart the server.

The key is read only by the Node server and is not sent to the browser. The bill image is sent to the Gemini API for analysis. The app accepts JPG, PNG, or WebP images up to 8 MB. If no API key is configured, the bill reader returns a clear setup message.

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
├── src/
│   └── tailwind.css
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css (generated)
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
├── server.mjs
└── tailwind.config.cjs
```
