import React, { useEffect, useMemo, useRef, useState } from "react";

const AREA_DATA = {
  Karachi: ["Gulshan-e-Iqbal", "North Nazimabad", "Clifton", "Gulistan-e-Johar"],
  Lahore: ["Model Town", "Johar Town", "Gulberg", "DHA Lahore"],
  Islamabad: ["F-6", "G-10", "I-8", "Bahria Town"]
};

const APPLIANCES = [
  { name: "LED bulb", watts: 10, hours: 6, icon: "☼" },
  { name: "Ceiling fan", watts: 75, hours: 10, icon: "✣" },
  { name: "Air conditioner", watts: 1500, hours: 6, icon: "❄" },
  { name: "Refrigerator", watts: 200, hours: 8, icon: "▯" },
  { name: "Television", watts: 100, hours: 5, icon: "▣" },
  { name: "Water pump", watts: 750, hours: 1, icon: "◉" },
  { name: "Washing machine", watts: 500, hours: 1, icon: "◌" },
  { name: "Iron", watts: 1000, hours: 0.5, icon: "⌁" },
  { name: "Electric heater", watts: 2000, hours: 3, icon: "♨" },
  { name: "Laptop", watts: 65, hours: 6, icon: "▱" },
  { name: "Microwave", watts: 1000, hours: 0.3, icon: "▣" },
  { name: "Custom appliance", watts: 100, hours: 1, icon: "ϟ" }
];

const STORAGE_KEY = "bijli-buddy-home-v1";
const PAKISTAN_TIME_ZONE = "Asia/Karachi";
const SCHEDULE_TIMES = [
  { dayOffset: 0, start: "2:00 PM", end: "4:00 PM" },
  { dayOffset: 1, start: "10:00 AM", end: "12:00 PM" },
  { dayOffset: 2, start: "6:00 PM", end: "8:00 PM" },
  { dayOffset: 3, start: "1:00 PM", end: "3:00 PM" },
  { dayOffset: 4, start: "9:00 AM", end: "11:00 AM" },
  { dayOffset: 5, start: "4:00 PM", end: "6:00 PM" },
  { dayOffset: 6, start: "11:00 AM", end: "1:00 PM" }
];
const SECTION_LABELS = {
  home: "OVERVIEW",
  schedule: "POWER SCHEDULE",
  calculator: "BILL CALCULATOR",
  savings: "SAVE MONEY",
  "bill-reader": "READ MY BILL"
};
const PKR = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const KWH = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
const BASE_TIPS = [
  { icon: "☼", title: "Switch to LED lighting", text: "LED bulbs use much less electricity than traditional bulbs. Replace the lights you use most often first.", percent: 0.05, match: ["bulb", "light"] },
  { icon: "❄", title: "Set your AC a little warmer", text: "Even a small temperature adjustment can reduce AC energy use. Keep doors and windows closed while cooling.", percent: 0.12, match: ["air conditioner", "ac", "cooler"] },
  { icon: "✣", title: "Use fans to stay comfortable", text: "A fan can help you feel cooler while using less power than AC. Switch it off when nobody is in the room.", percent: 0.08, match: ["fan"] },
  { icon: "◉", title: "Run the water pump with a plan", text: "Avoid unnecessary pump cycles and check for leaks or an overflowing tank.", percent: 0.04, match: ["pump"] },
  { icon: "▣", title: "Avoid standby power", text: "Switch off appliances at the wall when they aren't in use, especially entertainment and charging equipment.", percent: 0.03, match: ["television", "tv", "laptop"] },
  { icon: "♨", title: "Limit electric heating time", text: "Heat only the room you're using and switch the heater off once it is comfortable.", percent: 0.1, match: ["heater"] },
  { icon: "▯", title: "Help your refrigerator run efficiently", text: "Keep door seals clean, allow room for airflow, and avoid leaving the door open.", percent: 0.04, match: ["refrigerator", "fridge"] },
  { icon: "⌁", title: "Batch ironing and laundry", text: "Iron several items in one session and run full washing loads to get more from each cycle.", percent: 0.04, match: ["iron", "washing machine"] }
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const appliances = Array.isArray(saved.appliances) ? saved.appliances : [];
    const city = AREA_DATA[saved.city] ? saved.city : "Karachi";
    return {
      city,
      area: AREA_DATA[city].includes(saved.area) ? saved.area : AREA_DATA[city][0],
      rate: Number.isFinite(Number(saved.rate)) && Number(saved.rate) > 0 ? Number(saved.rate) : 45,
      appliances: appliances.filter((item) =>
        item && typeof item.name === "string" && Number.isFinite(item.watts) &&
        Number.isFinite(item.hours) && Number.isFinite(item.quantity)
      ).map((item) => ({
        id: typeof item.id === "string" ? item.id : createId(),
        name: item.name.slice(0, 60),
        watts: clamp(item.watts, 1, 20000),
        hours: clamp(item.hours, 0, 24),
        quantity: clamp(Math.round(item.quantity), 1, 100)
      }))
    };
  } catch (error) {
    console.warn("Saved Bijli Buddy settings could not be loaded.", error);
    return { city: "Karachi", area: "Gulshan-e-Iqbal", rate: 45, appliances: [] };
  }
}

function money(amount) {
  return `₨ ${PKR.format(Math.round(amount))}`;
}

function applianceStats(appliance) {
  const dailyKwh = appliance.watts * appliance.hours * appliance.quantity / 1000;
  return { dailyKwh, monthlyKwh: dailyKwh * 30 };
}

function totalStats(appliances) {
  return appliances.reduce((total, appliance) => {
    const stats = applianceStats(appliance);
    total.dailyKwh += stats.dailyKwh;
    total.monthlyKwh += stats.monthlyKwh;
    return total;
  }, { dailyKwh: 0, monthlyKwh: 0 });
}

function pakistanDateParts(date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: PAKISTAN_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).formatToParts(date).reduce((parts, part) => {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
    return parts;
  }, {});
}

function dateKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date).reduce((values, part) => {
    if (part.type !== "literal") values[part.type] = part.value;
    return values;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function shiftTimeLabel(timeLabel, hours) {
  const [, hourText, minuteText, meridiem] = timeLabel.match(/^(\d+):(\d+) (AM|PM)$/) || [];
  if (!hourText) return timeLabel;
  const hour = Number(hourText) % 12 + (meridiem === "PM" ? 12 : 0);
  const totalMinutes = (hour * 60 + Number(minuteText) + hours * 60) % (24 * 60);
  const shiftedHour = Math.floor(totalMinutes / 60);
  const displayHour = shiftedHour % 12 || 12;
  const minute = String(totalMinutes % 60).padStart(2, "0");
  return `${displayHour}:${minute} ${shiftedHour < 12 ? "AM" : "PM"}`;
}

function getScheduleDays(city, area) {
  const pakistanDate = pakistanDateParts(new Date());
  const today = new Date(Date.UTC(pakistanDate.year, pakistanDate.month - 1, pakistanDate.day));
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - mondayOffset));
  const cityIndex = Object.keys(AREA_DATA).indexOf(city);
  const areaIndex = AREA_DATA[city].indexOf(area);
  const areaOffset = (cityIndex + Math.max(0, areaIndex)) % 4;
  return SCHEDULE_TIMES.map((slot) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + slot.dayOffset);
    return {
      ...slot,
      date,
      start: shiftTimeLabel(slot.start, areaOffset),
      end: shiftTimeLabel(slot.end, areaOffset)
    };
  });
}

function scheduleDateTime(date, timeLabel) {
  const [, hourText, minuteText, meridiem] = timeLabel.match(/^(\d+):(\d+) (AM|PM)$/) || [];
  if (!hourText) return new Date(NaN);
  let hour = Number(hourText) % 12;
  if (meridiem === "PM") hour += 12;
  return new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    hour - 5,
    Number(minuteText)
  ));
}

function getNextOutage(days, now = new Date()) {
  return days.map((slot) => ({ ...slot, startsAt: scheduleDateTime(slot.date, slot.start) }))
    .find((slot) => slot.startsAt > now);
}

function getRecommendations(appliances, rate) {
  const usedTips = [];
  for (const appliance of [...appliances].sort((a, b) =>
    applianceStats(b).monthlyKwh - applianceStats(a).monthlyKwh
  )) {
    const key = appliance.name.toLowerCase();
    const tip = BASE_TIPS.find((item) =>
      item.match.some((word) => key.includes(word)) &&
      !usedTips.some((existing) => existing.title === item.title)
    );
    if (tip) usedTips.push({ ...tip, appliance });
    if (usedTips.length >= 3) break;
  }
  for (const tip of BASE_TIPS) {
    if (usedTips.length >= 4) break;
    if (!usedTips.some((existing) => existing.title === tip.title)) {
      usedTips.push({ ...tip, appliance: null });
    }
  }
  return usedTips.map((tip) => ({
    ...tip,
    saving: tip.appliance
      ? money(applianceStats(tip.appliance).monthlyKwh * rate * tip.percent)
      : null
  }));
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error("This image could not be read by your browser."));
        return;
      }
      resolve(reader.result.slice(reader.result.indexOf(",") + 1));
    });
    reader.addEventListener("error", () => reject(new Error("This image could not be read by your browser.")));
    reader.readAsDataURL(file);
  });
}

function App() {
  const [home, setHome] = useState(loadState);
  const [selectedAppliance, setSelectedAppliance] = useState("0");
  const [language, setLanguage] = useState("simple English");
  const [activeView, setActiveView] = useState(() => {
    const view = window.location.hash.slice(1);
    return SECTION_LABELS[view] ? view : "home";
  });
  const [rateInput, setRateInput] = useState(() => String(home.rate));
  const [reminderStatus, setReminderStatus] = useState("");
  const [toast, setToast] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [billError, setBillError] = useState("");
  const [billResult, setBillResult] = useState(null);
  const [analysisStatus, setAnalysisStatus] = useState("idle");
  const [isAnalyzingBill, setIsAnalyzingBill] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const selectedFileRef = useRef(null);
  const analysisVersionRef = useRef(0);
  const toastTimerRef = useRef(null);
  const reminderTimerRef = useRef(null);

  const stats = useMemo(() => totalStats(home.appliances), [home.appliances]);
  const scheduleDays = useMemo(
    () => getScheduleDays(home.city, home.area),
    [home.city, home.area]
  );
  const nextOutage = useMemo(() => getNextOutage(scheduleDays), [scheduleDays]);
  const recommendations = useMemo(
    () => getRecommendations(home.appliances, home.rate),
    [home.appliances, home.rate]
  );
  const todayLabel = new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: PAKISTAN_TIME_ZONE
  }).format(new Date());

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3400);
  }

  function commitHome(nextHome) {
    setHome(nextHome);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHome));
    } catch (error) {
      console.error("Bijli Buddy settings could not be saved.", error);
      showToast("Your browser couldn't save these changes. Check storage permissions.");
    }
  }

  function showView(name, updateHash = true) {
    if (!SECTION_LABELS[name]) return;
    setActiveView(name);
    if (updateHash && window.location.hash !== `#${name}`) {
      window.history.replaceState(null, "", `#${name}`);
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  useEffect(() => {
    const handleHashChange = () => {
      const view = window.location.hash.slice(1);
      if (SECTION_LABELS[view]) setActiveView(view);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => () => {
    clearTimeout(toastTimerRef.current);
    clearTimeout(reminderTimerRef.current);
  }, []);

  function changeCity(city) {
    const area = AREA_DATA[city][0];
    commitHome({ ...home, city, area });
    setReminderStatus("");
  }

  function changeArea(area) {
    commitHome({ ...home, area });
    setReminderStatus("");
  }

  function changeRate(value) {
    setRateInput(value);
    const rate = Number(value);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 1000) return;
    commitHome({ ...home, rate });
  }

  function changeAppliance(id, field, rawValue) {
    const value = Number(rawValue);
    const max = field === "hours" ? 24 : field === "quantity" ? 100 : 20000;
    if (!Number.isFinite(value) || value < (field === "hours" ? 0 : 1) || value > max) return;
    const updatedValue = field === "quantity" ? Math.round(value) : value;
    const appliances = home.appliances.map((item) =>
      item.id === id ? { ...item, [field]: updatedValue } : item
    );
    commitHome({ ...home, appliances });
  }

  function addAppliance() {
    const preset = APPLIANCES[Number(selectedAppliance)];
    if (!preset) return;
    commitHome({
      ...home,
      appliances: [
        ...home.appliances,
        { id: createId(), name: preset.name, watts: preset.watts, hours: preset.hours, quantity: 1 }
      ]
    });
  }

  function removeAppliance(id) {
    commitHome({ ...home, appliances: home.appliances.filter((item) => item.id !== id) });
  }

  async function setReminder() {
    if (!("Notification" in window)) {
      setReminderStatus("This browser does not support notifications. Please check the schedule here.");
      return;
    }
    try {
      const permission = window.Notification.permission === "default"
        ? await window.Notification.requestPermission()
        : window.Notification.permission;
      if (permission !== "granted") {
        setReminderStatus("Notifications are blocked. You can enable them in your browser settings.");
        return;
      }
      const next = getNextOutage(getScheduleDays(home.city, home.area));
      if (!next) {
        setReminderStatus("There are no upcoming sample outages to remind you about this week.");
        return;
      }
      clearTimeout(reminderTimerRef.current);
      const notifyAt = Math.max(Date.now() + 1000, next.startsAt.getTime() - 15 * 60 * 1000);
      reminderTimerRef.current = setTimeout(() => {
        new window.Notification("Bijli Buddy power reminder", {
          body: `Sample power outage for ${home.area} is scheduled at ${next.start}. Times are illustrative; confirm with your provider.`,
          tag: "bijli-buddy-reminder"
        });
        setReminderStatus("Reminder sent. Set another reminder for the next sample outage if needed.");
      }, notifyAt - Date.now());
      setReminderStatus(`Reminder set for 15 minutes before the sample outage on ${new Intl.DateTimeFormat("en", {
        weekday: "long",
        hour: "numeric",
        minute: "2-digit",
        timeZone: PAKISTAN_TIME_ZONE
      }).format(next.startsAt)}. Keep this page open.`);
    } catch (error) {
      console.error("Browser notification permission could not be requested.", error);
      setReminderStatus("Couldn't set a reminder. Please check your browser's notification settings.");
    }
  }

  function resetBillReader() {
    analysisVersionRef.current += 1;
    selectedFileRef.current = null;
    setSelectedFile(null);
    setBillResult(null);
    setAnalysisStatus("idle");
    setBillError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function chooseBillFile(file) {
    setBillError("");
    resetBillReader();
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setBillError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setBillError("This image is over 3 MB. Choose a smaller file.");
      return;
    }
    selectedFileRef.current = file;
    setSelectedFile(file);
  }

  async function analyzeBill() {
    if (!selectedFile || isAnalyzingBill) return;
    const fileAtStart = selectedFile;
    const requestVersion = ++analysisVersionRef.current;
    setIsAnalyzingBill(true);
    setAnalysisStatus("loading");
    setBillError("");
    try {
      const imageBase64 = await fileToBase64(fileAtStart);
      const response = await fetch("/api/analyze-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: fileAtStart.type,
          imageBase64,
          language
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `The bill could not be analyzed (HTTP ${response.status}).`);
      }
      if (requestVersion !== analysisVersionRef.current || selectedFileRef.current !== fileAtStart) return;
      setBillResult(result);
      setAnalysisStatus("success");
    } catch (error) {
      if (requestVersion !== analysisVersionRef.current || selectedFileRef.current !== fileAtStart) return;
      setBillError(error instanceof TypeError
        ? "Couldn't reach the app server. Start it with npm start, then try again."
        : error.message || "The bill could not be analyzed. Please try again.");
      setAnalysisStatus("error");
    } finally {
      setIsAnalyzingBill(false);
    }
  }

  const scheduleFormat = (date, options) => new Intl.DateTimeFormat("en", {
    ...options,
    timeZone: "UTC"
  }).format(date);
  const samePakistanDay = nextOutage &&
    dateKey(nextOutage.startsAt, PAKISTAN_TIME_ZONE) === dateKey(new Date(), PAKISTAN_TIME_ZONE);
  const nextOutageDay = samePakistanDay
    ? "Today"
    : nextOutage && scheduleFormat(nextOutage.date, { weekday: "short" });
  const monthlyBill = stats.monthlyKwh * home.rate;
  const estimatedUnits = `${KWH.format(stats.monthlyKwh)} kWh`;
  const dailyUnits = `${KWH.format(stats.dailyKwh)} kWh`;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Bijli Buddy home" onClick={(event) => {
          event.preventDefault();
          showView("home");
        }}>
          <span className="brand-mark" aria-hidden="true">ϟ</span>
          <span>bijli<span className="brand-light">buddy</span></span>
        </a>
        <p className="sidebar-caption">YOUR HOME ENERGY HELPER</p>
        <nav className="side-nav" aria-label="Main navigation">
          {Object.entries(SECTION_LABELS).map(([view, label]) => {
            const fullLabels = {
              home: "Overview",
              schedule: "Power schedule",
              calculator: "Bill calculator",
              savings: "Save money",
              "bill-reader": "Read my bill"
            };
            const shortLabels = {
              home: "Home",
              schedule: "Schedule",
              calculator: "Bill",
              savings: "Savings",
              "bill-reader": "Scan"
            };
            const icons = {
              home: "⌂",
              schedule: "◷",
              calculator: "▤",
              savings: "↗",
              "bill-reader": "▧"
            };
            return (
              <button
                className={`nav-link${activeView === view ? " active" : ""}`}
                data-view={view}
                title={fullLabels[view]}
                type="button"
                key={view}
                onClick={() => showView(view)}
                aria-current={activeView === view ? "page" : undefined}
              >
                <span aria-hidden="true">{icons[view]}</span>
                <span className="nav-label">
                  <span className="nav-full">{fullLabels[view]}</span>
                  <span className="nav-short">{shortLabels[view]}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <span className="note-icon">✦</span>
          <strong>Small changes,</strong>
          <strong>lighter bills.</strong>
          <p>Understand your energy use and make a plan that works for your home.</p>
          <button className="text-button" type="button" onClick={() => showView("savings")}>
            Find ways to save <span>→</span>
          </button>
        </div>
        <div className="sidebar-footer"><span className="status-dot" /> Made for homes in Pakistan</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark" aria-hidden="true">ϟ</span> bijli<span className="brand-light">buddy</span></div>
          <div className="breadcrumb">YOUR HOME <span>/</span> <strong>{SECTION_LABELS[activeView]}</strong></div>
          <div className="topbar-right">
            <span className="today-label">{todayLabel}</span>
            <button className="avatar" aria-label="Your home profile" type="button">H</button>
          </div>
        </header>

        <section className={`view${activeView === "home" ? " active" : ""}`} id="view-home" aria-labelledby="welcome-title">
          <div className="welcome-row">
            <div>
              <p className="eyebrow"><span className="eyebrow-icon">✦</span> YOUR ENERGY, MADE SIMPLE</p>
              <h1 id="welcome-title">A brighter plan<br />for your <span>home.</span></h1>
              <p className="welcome-copy">Know when the power might go, what your appliances cost, and where you can save.</p>
              <button className="button button-primary" type="button" onClick={() => showView("calculator")}>Estimate my bill <span>→</span></button>
            </div>
            <div className="hero-art" aria-label="Illustration of a home with a lightning bolt">
              <div className="sun-halo" />
              <div className="hero-spark spark-one">✦</div><div className="hero-spark spark-two">✧</div>
              <div className="hero-cloud"><span /><span /><span /></div>
              <div className="hero-bolt">ϟ</div>
              <div className="hero-house">
                <div className="house-roof" />
                <div className="house-body"><div className="house-window" /><div className="house-door" /></div>
              </div>
              <div className="hero-ground" />
              <div className="hero-art-label"><span className="status-dot" /> YOUR HOME ENERGY, AT A GLANCE</div>
            </div>
          </div>

          <div className="section-heading">
            <div><p className="eyebrow">YOUR QUICK CHECK-IN</p><h2>Home at a glance</h2></div>
            <button className="location-pill" type="button" onClick={() => showView("schedule")}>
              <span>⌖</span> <span>{home.city}, {home.area}</span><span className="pill-arrow">↗</span>
            </button>
          </div>

          <div className="overview-grid">
            <article className="info-card schedule-card">
              <div className="card-topline"><span className="card-icon yellow-icon">◷</span><span className="tag tag-demo">SAMPLE DATA</span></div>
              <p className="card-kicker">NEXT SCHEDULED OUTAGE</p>
              <h3>{nextOutage ? `${nextOutageDay}, ${nextOutage.start} – ${nextOutage.end}` : "No sample times"}</h3>
              <p className="muted">{home.area} · Example schedule</p>
              <button className="card-link" type="button" onClick={() => showView("schedule")}>See power schedule <span>→</span></button>
            </article>
            <article className="info-card bill-card">
              <div className="card-topline"><span className="card-icon blue-icon">₨</span><span className="tag tag-estimate">ESTIMATE</span></div>
              <p className="card-kicker">YOUR ESTIMATED MONTHLY BILL</p>
              <h3>{money(monthlyBill)} <small>/ month</small></h3>
              <p className="muted">{home.appliances.length
                ? `${estimatedUnits} estimated from ${home.appliances.length} appliance${home.appliances.length === 1 ? "" : "s"}`
                : "Add appliances to get your estimate."}</p>
              <button className="card-link" type="button" onClick={() => showView("calculator")}>Calculate your bill <span>→</span></button>
            </article>
          </div>

          <div className="section-heading lower-heading">
            <div><p className="eyebrow">YOUR NEXT STEP</p><h2>Make your energy count</h2></div>
          </div>
          <div className="action-grid">
            <button className="action-card" type="button" onClick={() => showView("calculator")}>
              <span className="action-illustration action-calc">▤</span><span className="action-copy"><strong>Build your bill estimate</strong><small>Add appliances and see what they use.</small></span><span className="action-arrow">↗</span>
            </button>
            <button className="action-card" type="button" onClick={() => showView("savings")}>
              <span className="action-illustration action-save">↗</span><span className="action-copy"><strong>Find your biggest savings</strong><small>Get practical ideas based on your home.</small></span><span className="action-arrow">↗</span>
            </button>
            <button className="action-card" type="button" onClick={() => showView("bill-reader")}>
              <span className="action-illustration action-scan">▧</span><span className="action-copy"><strong>Make sense of your bill</strong><small>Upload a photo for a plain-language guide.</small></span><span className="action-arrow">↗</span>
            </button>
          </div>
          <p className="disclaimer">Schedules shown are illustrative demo data. Always confirm outage timings with your electricity provider.</p>
        </section>

        <section className={`view${activeView === "schedule" ? " active" : ""}`} id="view-schedule" aria-labelledby="schedule-title">
          <div className="page-heading">
            <p className="eyebrow">PLAN AROUND THE POWER</p>
            <h1 id="schedule-title">Power <span>schedule</span></h1>
            <p className="page-intro">Choose your area to see a sample weekly schedule. Set a reminder so you can prepare ahead.</p>
          </div>
          <div className="notice notice-amber"><span>ⓘ</span><p><strong>Demo schedule:</strong> These example times are not live utility data. Confirm your area's schedule with your provider.</p></div>
          <div className="panel schedule-panel">
            <div className="panel-heading"><div><p className="eyebrow">YOUR LOCATION</p><h2>Where's home?</h2></div><span className="panel-icon">⌖</span></div>
            <div className="field-row">
              <label className="field"><span>City</span>
                <select value={home.city} onChange={(event) => changeCity(event.target.value)}>
                  {Object.keys(AREA_DATA).map((city) => <option value={city} key={city}>{city}</option>)}
                </select>
              </label>
              <label className="field"><span>Area</span>
                <select value={AREA_DATA[home.city].includes(home.area) ? home.area : AREA_DATA[home.city][0]} onChange={(event) => changeArea(event.target.value)}>
                  {AREA_DATA[home.city].map((area) => <option value={area} key={area}>{area}</option>)}
                </select>
              </label>
            </div>
            <div className="schedule-subhead">
              <div>
                <h3>This week's sample timings</h3>
                <span>{`${scheduleFormat(scheduleDays[0].date, { month: "short", day: "numeric" })} – ${scheduleFormat(scheduleDays[6].date, { month: "short", day: "numeric", year: "numeric" })}`}</span>
              </div>
              <button className="button button-outline" type="button" onClick={setReminder}><span>♧</span> Remind me</button>
            </div>
            <div className="inline-status" role="status">{reminderStatus}</div>
            <div className="table-wrap">
              <table className="schedule-table">
                <thead><tr><th>DAY</th><th>DATE</th><th>POWER OFF</th><th>POWER BACK</th><th>STATUS</th></tr></thead>
                <tbody>
                  {scheduleDays.map((slot) => (
                    <tr key={slot.dayOffset}>
                      <td>{scheduleFormat(slot.date, { weekday: "long" })}</td>
                      <td>{scheduleFormat(slot.date, { month: "short", day: "numeric" })}</td>
                      <td>{slot.start}</td>
                      <td>{slot.end}</td>
                      <td><span className="schedule-state">Sample outage</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="table-footnote">All times are local to Pakistan Standard Time (PKT). Sample data for demonstration only.</p>
          </div>
        </section>

        <section className={`view${activeView === "calculator" ? " active" : ""}`} id="view-calculator" aria-labelledby="calculator-title">
          <div className="page-heading">
            <p className="eyebrow">GET TO KNOW YOUR USAGE</p>
            <h1 id="calculator-title">Bill <span>calculator</span></h1>
            <p className="page-intro">Add the appliances you use at home. We'll estimate their monthly energy use and cost.</p>
          </div>
          <div className="notice notice-blue"><span>✦</span><p>Your estimate uses a configurable per-unit rate and your daily usage. Actual bills include provider tariffs, taxes, and fees that may differ.</p></div>
          <div className="calculator-layout">
            <div className="panel appliance-panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR APPLIANCES</p><h2>What's at home?</h2></div><span className="panel-icon">ϟ</span></div>
              <div className="field-row">
                <label className="field"><span>Choose an appliance</span>
                  <select id="preset-select" value={selectedAppliance} onChange={(event) => setSelectedAppliance(event.target.value)}>
                    {APPLIANCES.map((item, index) => <option value={index} key={item.name}>{item.name} ({item.watts} W)</option>)}
                  </select>
                </label>
                <button className="button button-outline add-button" type="button" onClick={addAppliance}>＋ Add appliance</button>
              </div>
              <div className="appliance-list">
                {home.appliances.length === 0
                  ? <div className="empty-appliances">No appliances yet. Choose one above to get started.</div>
                  : home.appliances.map((item) => (
                    <div className="appliance-item" key={item.id}>
                      <div className="appliance-name"><strong>{item.name}</strong><small>{PKR.format(item.watts)} watts each</small></div>
                      <label className="compact-field">QUANTITY
                        <input data-appliance-field="quantity" type="number" min="1" max="100" step="1" value={item.quantity} onChange={(event) => changeAppliance(item.id, "quantity", event.target.value)} aria-label={`${item.name} quantity`} />
                      </label>
                      <label className="compact-field">WATTS
                        <input data-appliance-field="watts" type="number" min="1" max="20000" step="1" value={item.watts} onChange={(event) => changeAppliance(item.id, "watts", event.target.value)} aria-label={`${item.name} watts`} />
                      </label>
                      <label className="compact-field">HRS / DAY
                        <input data-appliance-field="hours" type="number" min="0" max="24" step="0.5" value={item.hours} onChange={(event) => changeAppliance(item.id, "hours", event.target.value)} aria-label={`${item.name} hours per day`} />
                      </label>
                      <button className="remove-appliance" type="button" onClick={() => removeAppliance(item.id)} aria-label={`Remove ${item.name}`}>×</button>
                    </div>
                  ))}
              </div>
              <button className="add-another" type="button" onClick={addAppliance}>＋ Add another appliance</button>
              <div className="tariff-row">
                <label className="field tariff-field"><span>Estimated rate per unit (PKR / kWh)</span>
                  <div className="input-with-prefix"><span>₨</span><input type="number" min="1" max="1000" step="1" value={rateInput} onChange={(event) => changeRate(event.target.value)} onBlur={() => {
                    if (!Number.isFinite(Number(rateInput)) || Number(rateInput) <= 0 || Number(rateInput) > 1000) setRateInput(String(home.rate));
                  }} /></div>
                </label>
                <p>Adjust this to match your latest bill. <button className="inline-link" type="button" onClick={() => showView("bill-reader")}>Need help finding it?</button></p>
              </div>
            </div>
            <aside className="estimate-panel">
              <div className="estimate-spark">✦</div>
              <p className="eyebrow">YOUR MONTHLY ESTIMATE</p>
              <h2>{money(monthlyBill)}</h2>
              <p className="estimate-caption">estimated energy cost / month</p>
              <div className="estimate-divider" />
              <div className="metric-row"><span>Monthly energy use</span><strong>{estimatedUnits}</strong></div>
              <div className="metric-row"><span>Daily energy use</span><strong>{dailyUnits}</strong></div>
              <div className="metric-row"><span>Appliances added</span><strong>{home.appliances.length}</strong></div>
              <p className="estimate-disclaimer">Illustrative estimate only. Taxes, fixed charges and official tariff slabs are not included.</p>
              <button className="button button-yellow" type="button" onClick={() => showView("savings")}>See how to save <span>→</span></button>
            </aside>
          </div>
          <div className="formula-note"><span>HOW WE ESTIMATE</span> Watts × hours per day × days ÷ 1,000 = monthly kWh. We multiply kWh by the rate you set.</div>
        </section>

        <section className={`view${activeView === "savings" ? " active" : ""}`} id="view-savings" aria-labelledby="savings-title">
          <div className="page-heading">
            <p className="eyebrow">A FEW SMARTER HABITS GO A LONG WAY</p>
            <h1 id="savings-title">Save more, <span>stress less.</span></h1>
            <p className="page-intro">Your energy use points to the changes that could make the biggest difference.</p>
          </div>
          <div className="savings-summary">
            <div className="summary-icon">↗</div>
            <div>
              <p className="eyebrow">BASED ON YOUR CALCULATOR</p>
              <h2>{home.appliances.length ? `${money(monthlyBill)} estimated monthly energy cost` : "Add appliances to get personal tips."}</h2>
              <p>{home.appliances.length
                ? `${estimatedUnits} across ${home.appliances.length} appliance${home.appliances.length === 1 ? "" : "s"} · ${money(monthlyBill * 0.1)} illustrative savings at 10%`
                : "Your estimate will help us prioritize where to start."}</p>
            </div>
            <button className="button button-primary" type="button" onClick={() => showView("calculator")}>Update appliances <span>→</span></button>
          </div>
          <div className="section-heading savings-list-heading">
            <div><p className="eyebrow">GOOD PLACES TO START</p><h2>Ideas for your home</h2></div>
            <span className="tag tag-estimate">PRACTICAL TIPS</span>
          </div>
          <div className="recommendations">
            {recommendations.map((tip) => (
              <article className="recommendation" key={tip.title}>
                <span className="recommendation-icon">{tip.icon}</span>
                <div>
                  <h3>{tip.title}</h3>
                  <p>{tip.text}</p>
                  <span className="saving-badge">{tip.saving ? `Potential saving: ~${tip.saving} / month` : "A good habit to try"}</span>
                </div>
              </article>
            ))}
          </div>
          <p className="disclaimer">Potential savings vary by household, appliance, usage, and electricity tariff. Savings shown are illustrative.</p>
        </section>

        <section className={`view${activeView === "bill-reader" ? " active" : ""}`} id="view-bill-reader" aria-labelledby="reader-title">
          <div className="page-heading">
            <p className="eyebrow">THE SMALL PRINT, MADE SIMPLE</p>
            <h1 id="reader-title">Let's read your <span>bill.</span></h1>
            <p className="page-intro">Upload a clear photo of your electricity bill and AI will explain the key details in plain language.</p>
          </div>
          <div className="notice notice-amber"><span>✦</span><p>Your bill image is sent to Google's Gemini API for analysis. Avoid uploading bills you don't want processed by the configured AI provider. Remove personal details if preferred.</p></div>
          <div className="reader-layout">
            <div className="panel upload-panel">
              <div className="panel-heading"><div><p className="eyebrow">BILL PHOTO</p><h2>Upload an image</h2></div><span className="panel-icon">▧</span></div>
              <label className={`upload-zone${isDragging ? " dragover" : ""}`} id="upload-zone" htmlFor="bill-file" onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }} onDragLeave={() => setIsDragging(false)} onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                chooseBillFile(event.dataTransfer.files?.[0]);
              }}>
                <input ref={fileInputRef} id="bill-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseBillFile(event.target.files?.[0])} />
                <span className="upload-icon">↑</span><strong>Drop your bill photo here</strong><span>or <span className="upload-browse">browse files</span></span><small>JPG, PNG or WebP · up to 3 MB</small>
              </label>
              {selectedFile && (
                <div className="file-preview">
                  <span className="file-icon">▧</span>
                  <span>{selectedFile.name} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                  <button type="button" onClick={resetBillReader} aria-label="Remove uploaded image">×</button>
                </div>
              )}
              <label className="field language-field"><span>Explain it in</span>
                <select id="explanation-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
                  <option value="simple English">Simple English</option>
                  <option value="Roman Urdu">Roman Urdu</option>
                  <option value="Urdu">Urdu</option>
                </select>
              </label>
              <button className="button button-primary analyze-button" type="button" onClick={analyzeBill} disabled={!selectedFile || isAnalyzingBill} aria-busy={isAnalyzingBill}>
                {isAnalyzingBill
                  ? <><span className="loading-spinner" aria-hidden="true" /> Reading your bill…</>
                  : <>Explain my bill <span>→</span></>}
              </button>
              <p className="form-error" role="alert">{billError}</p>
            </div>
            <div className="panel result-panel" id="bill-result-panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR BILL, DECODED</p><h2>What it says</h2></div><span className="panel-icon">✦</span></div>
              {!billResult ? (
                <div className="empty-result">
                  {analysisStatus === "loading"
                    ? <><span>✦</span><p>Reading your bill…</p><small>This can take a few seconds.</small></>
                    : analysisStatus === "error"
                      ? <><span>✧</span><p>We couldn't read this bill.</p><small>Check the image and try again.</small></>
                      : <><span>✧</span><p>Your explanation will appear here.</p><small>Upload a bill photo to get started.</small></>}
                </div>
              ) : (
                <BillResult result={billResult} />
              )}
            </div>
          </div>
          <p className="disclaimer">AI can make mistakes. Check amounts, dates, and account details against your original bill. Your API key stays on the server.</p>
        </section>

        <footer className="main-footer"><span>ϟ &nbsp; Bijli Buddy</span><span>MADE FOR YOUR HOME · ESTIMATES ARE FOR GUIDANCE</span></footer>
      </main>
      {toast && <div className="toast show" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}

function BillResult({ result }) {
  const safe = (value) => typeof value === "string" && value.trim() ? value.trim() : "Not found";
  const amount = typeof result.total_bill === "number" && Number.isFinite(result.total_bill)
    ? money(result.total_bill)
    : safe(result.total_bill);
  const units = typeof result.units === "number" && Number.isFinite(result.units)
    ? `${PKR.format(result.units)} units`
    : safe(result.units);
  const breakdown = Array.isArray(result.breakdown)
    ? result.breakdown.filter((item) => typeof item === "string").slice(0, 8)
    : [];
  const explanation = Array.isArray(result.explanation)
    ? result.explanation.filter((item) => typeof item === "string").map((item) => `• ${item}`).join("\n")
    : typeof result.explanation === "string" ? result.explanation : "No explanation was provided.";

  return (
    <div className="result-content" id="bill-result">
      <div className="result-amount"><span>TOTAL BILL</span><strong>{amount}</strong></div>
      <div className="result-meta">
        <div><span>UNITS USED</span><strong>{units}</strong></div>
        <div><span>BILLING PERIOD</span><strong>{safe(result.billing_month)}</strong></div>
        <div><span>DUE DATE</span><strong>{safe(result.due_date)}</strong></div>
        <div><span>ACCOUNT / PROVIDER</span><strong>{safe(result.provider)}</strong></div>
      </div>
      <div><p className="eyebrow">IN SIMPLE WORDS</p><div className="result-explanation">{explanation}</div></div>
      {breakdown.length > 0 && <ul className="result-breakdown">{breakdown.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>}
      <p className="disclaimer">AI may misread a bill. Verify these details on the original document.</p>
    </div>
  );
}

export default App;
