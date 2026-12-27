# Bijli Buddy

**A home-energy assistant prototype for households in Pakistan.**

Bijli Buddy helps households plan around sample load-shedding timings, estimate electricity use and cost, find practical ways to save energy, and understand an electricity bill photo.

**Live demo:** [Open Bijli Buddy](https://bijli-buddy-muhammadhashir786.vercel.app)

> **Project status:** Hackathon prototype. Power schedules are illustrative rather than live utility data, and bill calculations are estimates rather than official bills.

## Features

- **Area-based power schedule:** Choose Karachi, Lahore, or Islamabad and an area to view a weekly sample schedule. Karachi includes Gulshan-e-Iqbal, North Nazimabad, Clifton, Gulistan-e-Johar, DHA, Saddar, PECHS, Federal B Area, Nazimabad, Liaquatabad, Korangi, Malir, Landhi, Orangi Town, and Lyari. Browser reminders can be set for an upcoming sample outage.
- **Appliance bill calculator:** Add appliances and adjust their wattage, quantity, daily usage, and per-unit rate to estimate monthly kWh and energy cost.
- **Savings recommendations:** View practical energy-saving tips informed by appliances in the calculator. Potential savings are illustrative.
- **Bill photo explanations:** Send a JPG, PNG, or WebP bill image (up to 3 MB) to Gemini for a plain-language explanation in Simple English, Roman Urdu, or Urdu. A Gemini API key is required.
- **Responsive interface:** Sidebar navigation on desktop, compact navigation on smaller screens, and light/dark themes.
- **Optional demo accounts:** Create a browser-only demo account or continue as a guest. Calculator settings and tracked habits are kept separately for each demo account in that browser.
- **Browser storage:** Theme, selected location, calculator settings, tracked habits, and demo account records are stored in the browser's Local Storage. There is no server-side account system or cloud sync.

## Tech stack

- React
- Vite
- Tailwind CSS
- Node.js HTTP server
- Google Gemini API for bill-photo explanations

## Run locally

Requirements: Node.js 20.6+ on the 20.x line, or Node.js 22+.

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The app's schedule, calculator, and savings sections work without a Gemini key.

The optional sign-in/sign-up flow is for demonstration only. It does not provide secure authentication or cross-device access; browser data can be removed by clearing site storage. Do not use a real or reused password with the demo account.

## Configure Gemini bill explanations

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/).
2. In the project root, copy `.env.example` to `.env`:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Add the key to `.env`:

   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

4. Restart the app with `npm start`.

Keep `.env` private. It is ignored by Git; never commit or share the API key. The key is used by the server and is not sent to the browser. Uploaded bill images are sent to Google's Gemini API for analysis, so avoid uploading documents you do not want processed. Without the key, the bill reader displays a setup message; other features remain available.

## Tests and build

```powershell
npm test
npm run build
```

Run the combined syntax checks, tests, and production build with:

```powershell
npm run check
```

## Deploy to Vercel

Import the repository into Vercel. The included `vercel.json` configures `npm run build` and `dist` as the output directory. Add `GEMINI_API_KEY` under the Vercel project's Environment Variables to enable bill-photo explanations in the deployed app.

## Important limitations

- Power schedules are sample data and are **not live or official utility schedules**. Confirm outage times with your electricity provider.
- The calculator multiplies estimated monthly kWh by an adjustable example rate. It does not account for official tariff slabs, taxes, or fixed charges.
- Savings estimates are indicative; actual results depend on household usage, appliance efficiency, and tariff.
- Gemini can misread bills. Verify amounts and dates against the original bill.

## Project structure

```text
bijli-buddy/
├── api/
│   └── analyze-bill.js
├── public/
│   └── styles.css
├── src/
│   ├── App.jsx
│   ├── bill-analysis.mjs
│   ├── Icons.jsx
│   ├── main.jsx
│   └── tailwind.css
├── test/
│   └── bill-analysis.test.mjs
├── .env.example
├── index.html
├── package.json
├── server.mjs
└── vercel.json
```
