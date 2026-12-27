import React, { useEffect, useMemo, useRef, useState } from "react";
import { HeroIllustration, Icon } from "./Icons.jsx";

const AREA_DATA = {
  Karachi: [
    "Gulshan-e-Iqbal",
    "North Nazimabad",
    "Clifton",
    "Gulistan-e-Johar",
    "DHA",
    "Saddar",
    "PECHS",
    "Federal B Area",
    "Nazimabad",
    "Liaquatabad",
    "Korangi",
    "Malir",
    "Landhi",
    "Orangi Town",
    "Lyari"
  ],
  Lahore: ["Model Town", "Johar Town", "Gulberg", "DHA Lahore"],
  Islamabad: ["F-6", "G-10", "I-8", "Bahria Town"]
};

const APPLIANCES = [
  { name: "LED bulb", watts: 10, hours: 6, icon: "bulb", quick: true },
  { name: "Ceiling fan", watts: 75, hours: 10, icon: "fan", quick: true },
  { name: "Air conditioner", watts: 1500, hours: 6, icon: "snow", quick: true },
  { name: "Refrigerator", watts: 200, hours: 8, icon: "fridge", quick: true },
  { name: "Television", watts: 100, hours: 5, icon: "tv" },
  { name: "Water pump", watts: 750, hours: 1, icon: "droplet", quick: true },
  { name: "Washing machine", watts: 500, hours: 1, icon: "washer" },
  { name: "Iron", watts: 1000, hours: 0.5, icon: "iron" },
  { name: "Electric heater", watts: 2000, hours: 3, icon: "flame" },
  { name: "Laptop", watts: 65, hours: 6, icon: "laptop" },
  { name: "Microwave", watts: 1000, hours: 0.3, icon: "microwave" },
  { name: "Custom appliance", watts: 100, hours: 1, icon: "bolt" }
];

const STORAGE_KEY = "bijli-buddy-home-v1";
const HABITS_KEY = "bijli-buddy-habits-v1";
const THEME_KEY = "bijli-buddy-theme";
const DEMO_ACCOUNTS_KEY = "bijli-buddy-demo-accounts-v1";
const DEMO_SESSION_KEY = "bijli-buddy-demo-session-v1";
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

const NAV_ITEMS = [
  { id: "home", crumb: "OVERVIEW", label: "Overview", shortLabel: "Home", icon: "home" },
  { id: "schedule", crumb: "POWER SCHEDULE", label: "Power schedule", shortLabel: "Schedule", icon: "clock" },
  { id: "calculator", crumb: "BILL CALCULATOR", label: "Bill calculator", shortLabel: "Bill", icon: "calculator" },
  { id: "savings", crumb: "SAVE MONEY", label: "Save money", shortLabel: "Savings", icon: "trend" },
  { id: "bill-reader", crumb: "READ MY BILL", label: "Read my bill", shortLabel: "Scan", icon: "scan" }
];

const SECTION_LABELS = Object.fromEntries(NAV_ITEMS.map((item) => [item.id, item.crumb]));

const PKR = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const KWH = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });

const BASE_TIPS = [
  { icon: "bulb", title: "Switch to LED lighting", text: "LED bulbs use much less electricity than traditional bulbs. Replace the lights you use most often first.", percent: 0.05, match: ["bulb", "light"], category: "Lighting" },
  { icon: "snow", title: "Set your AC a little warmer", text: "Even a small temperature adjustment can reduce AC energy use. Keep doors and windows closed while cooling.", percent: 0.12, match: ["air conditioner", "ac", "cooler"], category: "Cooling" },
  { icon: "fan", title: "Use fans to stay comfortable", text: "A fan can help you feel cooler while using less power than AC. Switch it off when nobody is in the room.", percent: 0.08, match: ["fan"], category: "Comfort" },
  { icon: "droplet", title: "Run the water pump with a plan", text: "Avoid unnecessary pump cycles and check for leaks or an overflowing tank.", percent: 0.04, match: ["pump"], category: "Water" },
  { icon: "tv", title: "Avoid standby power", text: "Switch off appliances at the wall when they aren't in use, especially entertainment and charging equipment.", percent: 0.03, match: ["television", "tv", "laptop"], category: "Standby" },
  { icon: "flame", title: "Limit electric heating time", text: "Heat only the room you're using and switch the heater off once it is comfortable.", percent: 0.1, match: ["heater"], category: "Heating" },
  { icon: "fridge", title: "Help your refrigerator run efficiently", text: "Keep door seals clean, allow room for airflow, and avoid leaving the door open.", percent: 0.04, match: ["refrigerator", "fridge"], category: "Kitchen" },
  { icon: "iron", title: "Batch ironing and laundry", text: "Iron several items in one session and run full washing loads to get more from each cycle.", percent: 0.04, match: ["iron", "washing machine"], category: "Laundry" }
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function userStorageKey(key, email) {
  return email ? `${key}:${email.toLowerCase()}` : key;
}

function readDemoAccounts() {
  const saved = JSON.parse(localStorage.getItem(DEMO_ACCOUNTS_KEY) || "[]");
  if (!Array.isArray(saved)) throw new Error("Saved demo accounts could not be read.");
  return saved;
}

function loadDemoSession() {
  try {
    const email = localStorage.getItem(DEMO_SESSION_KEY);
    if (!email) return null;
    return readDemoAccounts().find((account) => account.email === email) || null;
  } catch (error) {
    console.warn("Bijli Buddy demo session could not be loaded.", error);
    return null;
  }
}

async function hashDemoPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const saltBytes = Uint8Array.from(salt.match(/.{2}/g), (byte) => parseInt(byte, 16));
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: saltBytes,
    iterations: 120000,
    hash: "SHA-256"
  }, key, 256);
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function applianceIconName(name) {
  const lower = String(name || "").toLowerCase();
  const match = APPLIANCES.find((item) => item.name.toLowerCase() === lower);
  if (match) return match.icon;
  if (lower.includes("bulb") || lower.includes("light")) return "bulb";
  if (lower.includes("fan")) return "fan";
  if (lower.includes("ac") || lower.includes("air") || lower.includes("cooler")) return "snow";
  if (lower.includes("fridge") || lower.includes("refrigerator")) return "fridge";
  if (lower.includes("tv") || lower.includes("television")) return "tv";
  if (lower.includes("pump")) return "droplet";
  if (lower.includes("wash")) return "washer";
  if (lower.includes("iron")) return "iron";
  if (lower.includes("heat")) return "flame";
  if (lower.includes("laptop") || lower.includes("computer")) return "laptop";
  if (lower.includes("micro")) return "microwave";
  return "bolt";
}

function loadState(key = STORAGE_KEY) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    const appliances = Array.isArray(saved.appliances) ? saved.appliances : [];
    const city = AREA_DATA[saved.city] ? saved.city : "Karachi";
    const parsedRate = Number(saved.rate);
    return {
      city,
      area: AREA_DATA[city].includes(saved.area) ? saved.area : AREA_DATA[city][0],
      rate: Number.isFinite(parsedRate) && parsedRate > 0 ? clamp(parsedRate, 1, 1000) : 45,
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

function loadDoneHabits(key = HABITS_KEY) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(saved) ? saved.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore storage errors and fall back to system preference.
  }
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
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
    if (usedTips.length >= 4) break;
  }
  for (const tip of BASE_TIPS) {
    if (usedTips.length >= 6) break;
    if (!usedTips.some((existing) => existing.title === tip.title)) {
      usedTips.push({ ...tip, appliance: null });
    }
  }
  return usedTips.map((tip) => {
    const rawSaving = tip.appliance
      ? applianceStats(tip.appliance).monthlyKwh * rate * tip.percent
      : 0;
    return {
      ...tip,
      rawSaving,
      saving: tip.appliance ? money(rawSaving) : null,
      yearlySaving: tip.appliance ? money(rawSaving * 12) : null
    };
  });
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
  const [user, setUser] = useState(loadDemoSession);
  const [home, setHome] = useState(() => loadState(user ? userStorageKey(STORAGE_KEY, user.email) : STORAGE_KEY));
  const [doneHabits, setDoneHabits] = useState(() =>
    loadDoneHabits(user ? userStorageKey(HABITS_KEY, user.email) : HABITS_KEY)
  );
  const [theme, setTheme] = useState(loadTheme);
  const [selectedAppliance, setSelectedAppliance] = useState("0");
  const [language, setLanguage] = useState("simple English");
  const [activeView, setActiveView] = useState(() => {
    const view = window.location.hash.slice(1);
    return SECTION_LABELS[view] ? view : "home";
  });
  const [rateInput, setRateInput] = useState(() => String(home.rate));
  const [fieldDrafts, setFieldDrafts] = useState({});
  const [reminderStatus, setReminderStatus] = useState("");
  const [toast, setToast] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [billError, setBillError] = useState("");
  const [billResult, setBillResult] = useState(null);
  const [analysisStatus, setAnalysisStatus] = useState("idle");
  const [isAnalyzingBill, setIsAnalyzingBill] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const fileInputRef = useRef(null);
  const selectedFileRef = useRef(null);
  const analysisVersionRef = useRef(0);
  const abortControllerRef = useRef(null);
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
  const topAppliances = useMemo(() => {
    return [...home.appliances]
      .map((item) => ({ ...item, ...applianceStats(item) }))
      .sort((a, b) => b.monthlyKwh - a.monthlyKwh)
      .slice(0, 3);
  }, [home.appliances]);

  const todayLabel = new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: PAKISTAN_TIME_ZONE
  }).format(new Date());

  const quickPresets = useMemo(
    () => APPLIANCES.filter((item) => item.quick),
    []
  );

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3200);
  }

  function commitHome(nextHome) {
    setHome(nextHome);
    try {
      localStorage.setItem(userStorageKey(STORAGE_KEY, user?.email), JSON.stringify(nextHome));
    } catch (error) {
      console.error("Bijli Buddy settings could not be saved.", error);
      showToast("Your browser couldn't save these changes. Check storage permissions.");
    }
  }

  function toggleHabit(title) {
    const exists = doneHabits.includes(title);
    const next = exists ? doneHabits.filter((item) => item !== title) : [...doneHabits, title];
    setDoneHabits(next);
    try {
      localStorage.setItem(userStorageKey(HABITS_KEY, user?.email), JSON.stringify(next));
    } catch {
      // Ignore storage errors for optional habit state.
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

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors for optional theme preference.
    }
  }

  function closeAccountDialog() {
    setAccountOpen(false);
    setAuthError("");
    setAuthPassword("");
  }

  async function submitAccountForm(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    const email = authEmail.trim().toLowerCase();
    try {
      const accounts = readDemoAccounts();
      if (authMode === "signup") {
        const name = authName.trim();
        if (name.length < 2) throw new Error("Please enter a name with at least 2 characters.");
        if (authPassword.length < 8) throw new Error("Use a password with at least 8 characters.");
        if (accounts.some((account) => account.email === email)) {
          throw new Error("An account with this email already exists in this browser.");
        }
        const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)),
          (byte) => byte.toString(16).padStart(2, "0")).join("");
        const account = { name, email, salt, passwordHash: await hashDemoPassword(authPassword, salt) };
        localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
        localStorage.setItem(userStorageKey(STORAGE_KEY, email), JSON.stringify(home));
        localStorage.setItem(userStorageKey(HABITS_KEY, email), JSON.stringify(doneHabits));
        localStorage.setItem(DEMO_SESSION_KEY, email);
        setUser(account);
      } else {
        const account = accounts.find((item) => item.email === email);
        if (!account || await hashDemoPassword(authPassword, account.salt) !== account.passwordHash) {
          throw new Error("Email or password is incorrect.");
        }
        const nextHome = loadState(userStorageKey(STORAGE_KEY, email));
        const nextHabits = loadDoneHabits(userStorageKey(HABITS_KEY, email));
        localStorage.setItem(DEMO_SESSION_KEY, email);
        setUser(account);
        setHome(nextHome);
        setDoneHabits(nextHabits);
        setRateInput(String(nextHome.rate));
        setFieldDrafts({});
        setReminderStatus("");
      }
      closeAccountDialog();
      showToast(authMode === "signup" ? "Demo account created in this browser." : "Signed in to your demo account.");
    } catch (error) {
      console.error("Bijli Buddy demo account action failed.", error);
      setAuthError(error instanceof Error ? error.message : "The demo account action could not be completed.");
    } finally {
      setAuthBusy(false);
    }
  }

  function signOutDemoAccount() {
    try {
      localStorage.removeItem(DEMO_SESSION_KEY);
    } catch (error) {
      console.error("Bijli Buddy demo session could not be cleared.", error);
      setAuthError("Could not sign out. Check this browser's storage permissions.");
      return;
    }
    setUser(null);
    const guestHome = loadState(STORAGE_KEY);
    setHome(guestHome);
    setDoneHabits(loadDoneHabits(HABITS_KEY));
    setRateInput(String(guestHome.rate));
    setFieldDrafts({});
    setReminderStatus("");
    closeAccountDialog();
    showToast("Signed out. Guest data remains in this browser.");
  }

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeAccountDialog();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [accountOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", theme === "dark" ? "#091715" : "#0e3b36");
    }
  }, [theme]);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => {
      try {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === "dark" || saved === "light") return;
      } catch {
        // Ignore storage errors.
      }
      setTheme(event.matches ? "dark" : "light");
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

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
    abortControllerRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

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
    const draftKey = `${id}:${field}`;
    setFieldDrafts((prev) => ({ ...prev, [draftKey]: rawValue }));
    if (rawValue.trim() === "") return;
    const value = Number(rawValue);
    const min = field === "hours" ? 0 : 1;
    const max = field === "hours" ? 24 : field === "quantity" ? 100 : 20000;
    if (!Number.isFinite(value) || value < min || value > max) return;
    const updatedValue = field === "quantity" ? Math.round(value) : value;
    const appliances = home.appliances.map((item) =>
      item.id === id ? { ...item, [field]: updatedValue } : item
    );
    commitHome({ ...home, appliances });
  }

  function blurApplianceField(id, field) {
    const draftKey = `${id}:${field}`;
    setFieldDrafts((prev) => {
      if (!(draftKey in prev)) return prev;
      const next = { ...prev };
      delete next[draftKey];
      return next;
    });
  }

  function applianceInputValue(item, field) {
    const draftKey = `${item.id}:${field}`;
    return draftKey in fieldDrafts ? fieldDrafts[draftKey] : item[field];
  }

  function addPreset(preset) {
    if (!preset) return;
    commitHome({
      ...home,
      appliances: [
        ...home.appliances,
        { id: createId(), name: preset.name, watts: preset.watts, hours: preset.hours, quantity: 1 }
      ]
    });
    showToast(`Added ${preset.name} to your estimate.`);
  }

  function addAppliance() {
    addPreset(APPLIANCES[Number(selectedAppliance)]);
  }

  function removeAppliance(id) {
    setFieldDrafts((prev) => {
      const next = {};
      for (const [key, value] of Object.entries(prev)) {
        if (!key.startsWith(`${id}:`)) next[key] = value;
      }
      return next;
    });
    commitHome({ ...home, appliances: home.appliances.filter((item) => item.id !== id) });
  }

  function clearAllAppliances() {
    setFieldDrafts({});
    commitHome({ ...home, appliances: [] });
    showToast("Cleared all appliances.");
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
      showToast("Reminder scheduled in this browser tab.");
    } catch (error) {
      console.error("Browser notification permission could not be requested.", error);
      setReminderStatus("Couldn't set a reminder. Please check your browser's notification settings.");
    }
  }

  function resetBillReader() {
    analysisVersionRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    selectedFileRef.current = null;
    setSelectedFile(null);
    setBillResult(null);
    setIsAnalyzingBill(false);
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
    if (file.size === 0) {
      setBillError("This image file is empty. Choose a valid bill photo.");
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
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsAnalyzingBill(true);
    setAnalysisStatus("loading");
    setBillError("");
    try {
      const imageBase64 = await fileToBase64(fileAtStart);
      if (requestVersion !== analysisVersionRef.current || selectedFileRef.current !== fileAtStart) return;
      const response = await fetch("/api/analyze-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: fileAtStart.type,
          imageBase64,
          language
        }),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `The bill could not be analyzed (HTTP ${response.status}).`);
      }
      if (requestVersion !== analysisVersionRef.current || selectedFileRef.current !== fileAtStart) return;
      setBillResult(result);
      setAnalysisStatus("success");
    } catch (error) {
      if (error?.name === "AbortError") return;
      if (requestVersion !== analysisVersionRef.current || selectedFileRef.current !== fileAtStart) return;
      setBillError(error instanceof TypeError
        ? "Couldn't reach the app server. Start it with npm start, then try again."
        : error.message || "The bill could not be analyzed. Please try again.");
      setAnalysisStatus("error");
    } finally {
      if (requestVersion === analysisVersionRef.current) {
        abortControllerRef.current = null;
        setIsAnalyzingBill(false);
      }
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
  const totalTipSavings = recommendations.reduce((sum, tip) => sum + tip.rawSaving, 0);
  const completedCount = recommendations.filter((tip) => doneHabits.includes(tip.title)).length;

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary sidebar">
        <a
          className="brand"
          href="#home"
          aria-label="Bijli Buddy home"
          onClick={(event) => {
            event.preventDefault();
            showView("home");
          }}
        >
          <span className="brand-mark" aria-hidden="true"><Icon name="bolt" size={18} /></span>
          <span className="brand-text">bijli<span className="brand-light">buddy</span></span>
        </a>

        <p className="sidebar-caption">MENU</p>

        <nav className="side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              className={`nav-link${activeView === item.id ? " active" : ""}`}
              data-view={item.id}
              title={item.label}
              type="button"
              key={item.id}
              onClick={() => showView(item.id)}
              aria-current={activeView === item.id ? "page" : undefined}
            >
              <span className="nav-icon" aria-hidden="true"><Icon name={item.icon} size={19} /></span>
              <span className="nav-label">
                <span className="nav-full">{item.label}</span>
                <span className="nav-short">{item.shortLabel}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true"><Icon name="sparkle" size={18} /></span>
          <strong>Small changes, lighter bills.</strong>
          <p>Spot your biggest power users and build a calmer monthly plan.</p>
          <button className="text-button" type="button" onClick={() => showView("savings")}>
            Find ways to save <Icon name="arrow-right" size={14} />
          </button>
        </div>

        <div className="sidebar-footer">
          <span className="status-dot" aria-hidden="true" />
          <span>Made for homes in Pakistan</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <a
            className="mobile-brand"
            href="#home"
            aria-label="Bijli Buddy home"
            onClick={(event) => {
              event.preventDefault();
              showView("home");
            }}
          >
            <span className="brand-mark" aria-hidden="true"><Icon name="bolt" size={15} /></span>
            <span>bijli<span className="brand-light">buddy</span></span>
          </a>

          <div className="breadcrumb" aria-label="Current section">
            <span>YOUR HOME</span>
            <span className="crumb-sep" aria-hidden="true">/</span>
            <strong>{SECTION_LABELS[activeView]}</strong>
          </div>

          <div className="topbar-right">
            <span className="today-label">{todayLabel}</span>
            <button
              className="theme-toggle"
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "dark"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
              <span className="theme-toggle-label">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
            <button
              className={`avatar account-trigger${user ? " signed-in" : ""}`}
              aria-label={user ? `Account: ${user.name}` : "Sign in or create a demo account"}
              title={user ? `${user.name} · Demo account` : "Sign in or create a demo account"}
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setAccountOpen(true);
              }}
            >
              {user ? user.name.slice(0, 1).toUpperCase() : <span>Sign in</span>}
            </button>
          </div>
        </header>

        <section className={`view${activeView === "home" ? " active" : ""}`} id="view-home" aria-labelledby="welcome-title">
          <div className="welcome-row">
            <div className="welcome-text">
              <p className="eyebrow"><Icon name="sparkle" size={14} /> Your home energy, made simple</p>
              <h1 id="welcome-title">A brighter plan for your <span>home.</span></h1>
              <p className="welcome-copy">Know when the power might go, what your appliances actually cost each month, and where you can save right away.</p>
              <div className="hero-actions">
                <button className="button button-primary" type="button" onClick={() => showView("calculator")}>
                  Estimate my bill <Icon name="arrow-right" size={16} />
                </button>
                <button className="button button-ghost" type="button" onClick={() => showView("bill-reader")}>
                  <Icon name="scan" size={16} /> Read a bill photo
                </button>
              </div>
            </div>
            <HeroIllustration />
          </div>

          <div className="section-heading">
            <div>
              <p className="eyebrow">Quick check-in</p>
              <h2>Home at a glance</h2>
            </div>
            <button className="location-pill" type="button" onClick={() => showView("schedule")}>
              <Icon name="pin" size={15} />
              <span>{home.city}, {home.area}</span>
              <Icon name="arrow-up-right" size={14} className="pill-arrow" />
            </button>
          </div>

          <div className="overview-grid">
            <article className="info-card schedule-card">
              <div className="card-topline">
                <span className="card-icon yellow-icon"><Icon name="clock" size={19} /></span>
                <span className="tag tag-demo">SAMPLE DATA</span>
              </div>
              <p className="card-kicker">Next scheduled outage</p>
              <h3>{nextOutage ? `${nextOutageDay}, ${nextOutage.start} – ${nextOutage.end}` : "No sample times left"}</h3>
              <p className="muted">{home.area}, {home.city} · Illustrative schedule</p>
              <button className="card-link" type="button" onClick={() => showView("schedule")}>
                See weekly schedule <Icon name="arrow-right" size={15} />
              </button>
            </article>

            <article className="info-card bill-card">
              <div className="card-topline">
                <span className="card-icon green-icon"><Icon name="wallet" size={19} /></span>
                <span className="tag tag-estimate">ESTIMATE</span>
              </div>
              <p className="card-kicker">Estimated monthly bill</p>
              <h3 className="tabular-nums">{money(monthlyBill)} <small>/ month</small></h3>
              <p className="muted">
                {home.appliances.length
                  ? `${estimatedUnits} from ${home.appliances.length} appliance${home.appliances.length === 1 ? "" : "s"} at ₨ ${PKR.format(home.rate)}/unit`
                  : "Add appliances to calculate your monthly estimate."}
              </p>
              <button className="card-link" type="button" onClick={() => showView("calculator")}>
                Open calculator <Icon name="arrow-right" size={15} />
              </button>
            </article>
          </div>

          <div className="section-heading lower-heading">
            <div>
              <p className="eyebrow">Next step</p>
              <h2>Make your energy count</h2>
            </div>
          </div>

          <div className="action-grid">
            <button className="action-card" type="button" onClick={() => showView("calculator")}>
              <span className="action-illustration action-calc"><Icon name="calculator" size={20} /></span>
              <span className="action-copy">
                <strong>Build your bill estimate</strong>
                <small>Add appliances and see monthly kWh & cost.</small>
              </span>
              <Icon name="arrow-up-right" size={16} className="action-arrow" />
            </button>
            <button className="action-card" type="button" onClick={() => showView("savings")}>
              <span className="action-illustration action-save"><Icon name="trend" size={20} /></span>
              <span className="action-copy">
                <strong>Find your biggest savings</strong>
                <small>Practical ideas ranked by your home usage.</small>
              </span>
              <Icon name="arrow-up-right" size={16} className="action-arrow" />
            </button>
            <button className="action-card" type="button" onClick={() => showView("bill-reader")}>
              <span className="action-illustration action-scan"><Icon name="scan" size={20} /></span>
              <span className="action-copy">
                <strong>Make sense of your bill</strong>
                <small>Upload a photo for a plain-language summary.</small>
              </span>
              <Icon name="arrow-up-right" size={16} className="action-arrow" />
            </button>
          </div>

          <p className="disclaimer">Schedules shown are illustrative demo data. Always confirm outage timings with your electricity provider.</p>
        </section>

        <section className={`view${activeView === "schedule" ? " active" : ""}`} id="view-schedule" aria-labelledby="schedule-title">
          <div className="page-heading">
            <p className="eyebrow">Plan around the power</p>
            <h1 id="schedule-title">Power <span>schedule</span></h1>
            <p className="page-intro">Choose your city and area to view a sample weekly schedule, then set a browser reminder for the next outage.</p>
          </div>

          <div className="notice notice-amber">
            <span className="notice-icon"><Icon name="info" size={18} /></span>
            <p><strong>Demo schedule:</strong> These example times are not live utility data. Always confirm your area's real schedule with your electricity provider.</p>
          </div>

          <div className="panel schedule-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Location</p>
                <h2>Where's home?</h2>
              </div>
              <span className="panel-icon"><Icon name="pin" size={19} /></span>
            </div>

            <div className="field-row">
              <label className="field">
                <span>City</span>
                <select value={home.city} onChange={(event) => changeCity(event.target.value)}>
                  {Object.keys(AREA_DATA).map((city) => <option value={city} key={city}>{city}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Area</span>
                <select
                  value={AREA_DATA[home.city].includes(home.area) ? home.area : AREA_DATA[home.city][0]}
                  onChange={(event) => changeArea(event.target.value)}
                >
                  {AREA_DATA[home.city].map((area) => <option value={area} key={area}>{area}</option>)}
                </select>
              </label>
            </div>

            <div className="schedule-subhead">
              <div>
                <h3>This week's sample timings</h3>
                <span>{`${scheduleFormat(scheduleDays[0].date, { month: "short", day: "numeric" })} – ${scheduleFormat(scheduleDays[6].date, { month: "short", day: "numeric", year: "numeric" })}`}</span>
              </div>
              <button className="button button-outline" type="button" onClick={setReminder}>
                <Icon name="bell" size={16} /> Remind me
              </button>
            </div>

            {reminderStatus && <div className="inline-status" role="status">{reminderStatus}</div>}

            <div className="table-wrap">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Date</th>
                    <th>Power off</th>
                    <th>Power back</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleDays.map((slot) => {
                    const isNext = nextOutage && slot.dayOffset === nextOutage.dayOffset;
                    return (
                      <tr key={slot.dayOffset} className={isNext ? "row-next" : ""}>
                        <td data-label="Day">
                          <span className="day-cell">
                            {scheduleFormat(slot.date, { weekday: "long" })}
                            {isNext && <span className="next-chip">Next up</span>}
                          </span>
                        </td>
                        <td data-label="Date">{scheduleFormat(slot.date, { month: "short", day: "numeric" })}</td>
                        <td data-label="Power off" className="time-off">{slot.start}</td>
                        <td data-label="Power back">{slot.end}</td>
                        <td data-label="Status">
                          <span className={`schedule-state${isNext ? " is-next" : ""}`}>
                            {isNext ? "Upcoming sample" : "Sample outage"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="table-footnote">All times are shown in Pakistan Standard Time (PKT). Sample data for demonstration only.</p>
          </div>
        </section>

        <section className={`view${activeView === "calculator" ? " active" : ""}`} id="view-calculator" aria-labelledby="calculator-title">
          <div className="page-heading">
            <p className="eyebrow">Understand your usage</p>
            <h1 id="calculator-title">Bill <span>calculator</span></h1>
            <p className="page-intro">Add the appliances you run at home to see estimated monthly units, top energy users, and expected cost.</p>
          </div>

          <div className="notice notice-blue">
            <span className="notice-icon"><Icon name="sparkle" size={18} /></span>
            <p>Your estimate multiplies total monthly kWh by the per-unit rate below. Real bills include tariff slabs, taxes, and fixed fees.</p>
          </div>

          <div className="calculator-layout">
            <div className="panel appliance-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Appliances</p>
                  <h2>What's at home?</h2>
                </div>
                {home.appliances.length > 0 && (
                  <button className="clear-link" type="button" onClick={clearAllAppliances}>
                    <Icon name="trash" size={14} /> Clear all
                  </button>
                )}
              </div>

              <div className="quick-add" aria-label="Quick add common appliances">
                <span className="quick-add-label">Quick add:</span>
                <div className="quick-chips">
                  {quickPresets.map((preset) => (
                    <button
                      type="button"
                      className="quick-chip"
                      key={preset.name}
                      onClick={() => addPreset(preset)}
                    >
                      <Icon name={preset.icon} size={14} />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-row add-row">
                <label className="field">
                  <span>All appliances</span>
                  <select id="preset-select" value={selectedAppliance} onChange={(event) => setSelectedAppliance(event.target.value)}>
                    {APPLIANCES.map((item, index) => (
                      <option value={index} key={item.name}>
                        {item.name} ({item.watts} W)
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button button-primary add-button" type="button" onClick={addAppliance}>
                  <Icon name="plus" size={16} /> Add appliance
                </button>
              </div>

              <div className="appliance-list">
                {home.appliances.length === 0 ? (
                  <div className="empty-appliances">
                    <span className="empty-icon-wrap"><Icon name="calculator" size={24} /></span>
                    <strong>No appliances added yet</strong>
                    <p>Tap a quick-add button above or pick an appliance to start building your estimate.</p>
                  </div>
                ) : (
                  home.appliances.map((item) => {
                    const itemUsage = applianceStats(item);
                    const itemCost = itemUsage.monthlyKwh * home.rate;
                    const share = stats.monthlyKwh > 0 ? (itemUsage.monthlyKwh / stats.monthlyKwh) * 100 : 0;
                    return (
                      <div className="appliance-item" key={item.id}>
                        <div className="appliance-head">
                          <span className="appliance-icon" aria-hidden="true">
                            <Icon name={applianceIconName(item.name)} size={17} />
                          </span>
                          <div className="appliance-name">
                            <strong>{item.name}</strong>
                            <small className="tabular-nums">
                              {KWH.format(itemUsage.monthlyKwh)} kWh/mo · {money(itemCost)}
                            </small>
                          </div>
                          <button
                            className="remove-appliance"
                            type="button"
                            onClick={() => removeAppliance(item.id)}
                            aria-label={`Remove ${item.name}`}
                            title="Remove"
                          >
                            <Icon name="close" size={15} />
                          </button>
                        </div>

                        <div className="appliance-controls">
                          <label className="compact-field">
                            <span>Quantity</span>
                            <input
                              data-appliance-field="quantity"
                              type="number"
                              min="1"
                              max="100"
                              step="1"
                              value={applianceInputValue(item, "quantity")}
                              onChange={(event) => changeAppliance(item.id, "quantity", event.target.value)}
                              onBlur={() => blurApplianceField(item.id, "quantity")}
                              aria-label={`${item.name} quantity`}
                            />
                          </label>
                          <label className="compact-field">
                            <span>Watts</span>
                            <input
                              data-appliance-field="watts"
                              type="number"
                              min="1"
                              max="20000"
                              step="1"
                              value={applianceInputValue(item, "watts")}
                              onChange={(event) => changeAppliance(item.id, "watts", event.target.value)}
                              onBlur={() => blurApplianceField(item.id, "watts")}
                              aria-label={`${item.name} watts`}
                            />
                          </label>
                          <label className="compact-field">
                            <span>Hrs / day</span>
                            <input
                              data-appliance-field="hours"
                              type="number"
                              min="0"
                              max="24"
                              step="0.5"
                              value={applianceInputValue(item, "hours")}
                              onChange={(event) => changeAppliance(item.id, "hours", event.target.value)}
                              onBlur={() => blurApplianceField(item.id, "hours")}
                              aria-label={`${item.name} hours per day`}
                            />
                          </label>
                        </div>

                        <div className="appliance-bar-track" aria-hidden="true">
                          <div className="appliance-bar-fill" style={{ width: `${Math.min(100, Math.max(share, 2))}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="tariff-row">
                <label className="field tariff-field">
                  <span>Estimated rate per unit (PKR / kWh)</span>
                  <div className="input-with-prefix">
                    <span>₨</span>
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      step="1"
                      value={rateInput}
                      onChange={(event) => changeRate(event.target.value)}
                      onBlur={() => {
                        if (!Number.isFinite(Number(rateInput)) || Number(rateInput) <= 0 || Number(rateInput) > 1000) {
                          setRateInput(String(home.rate));
                        }
                      }}
                    />
                  </div>
                </label>
                <p>
                  Adjust this rate to match your latest bill.{" "}
                  <button className="inline-link" type="button" onClick={() => showView("bill-reader")}>
                    Need help finding it?
                  </button>
                </p>
              </div>
            </div>

            <aside className="estimate-panel" aria-label="Monthly estimate summary">
              <div className="estimate-top">
                <p className="eyebrow">Monthly estimate</p>
                <span className="estimate-spark" aria-hidden="true"><Icon name="sparkle" size={19} /></span>
              </div>
              <h2 className="tabular-nums">{money(monthlyBill)}</h2>
              <p className="estimate-caption">estimated energy cost / month</p>

              <div className="estimate-divider" />

              <div className="metric-row"><span>Monthly energy use</span><strong className="tabular-nums">{estimatedUnits}</strong></div>
              <div className="metric-row"><span>Daily energy use</span><strong className="tabular-nums">{dailyUnits}</strong></div>
              <div className="metric-row"><span>Appliances added</span><strong className="tabular-nums">{home.appliances.length}</strong></div>

              {topAppliances.length > 0 && (
                <div className="top-users">
                  <p className="top-users-label">Top energy users</p>
                  {topAppliances.map((item) => {
                    const share = stats.monthlyKwh > 0 ? Math.round((item.monthlyKwh / stats.monthlyKwh) * 100) : 0;
                    return (
                      <div className="top-user-row" key={item.id}>
                        <div className="top-user-meta">
                          <span>{item.name}</span>
                          <strong className="tabular-nums">{share}%</strong>
                        </div>
                        <div className="top-user-track">
                          <div className="top-user-fill" style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="estimate-disclaimer">Illustrative estimate only. Taxes, fixed charges, and official tariff slabs are not included.</p>
              <button className="button button-yellow" type="button" onClick={() => showView("savings")}>
                See how to save <Icon name="arrow-right" size={16} />
              </button>
            </aside>
          </div>

          <div className="formula-note">
            <span>HOW WE ESTIMATE</span>
            Watts × hours per day × 30 days ÷ 1,000 = monthly kWh, multiplied by your rate per unit.
          </div>
        </section>

        <section className={`view${activeView === "savings" ? " active" : ""}`} id="view-savings" aria-labelledby="savings-title">
          <div className="page-heading">
            <p className="eyebrow">Smarter habits, lower bills</p>
            <h1 id="savings-title">Save more, <span>stress less.</span></h1>
            <p className="page-intro">Recommendations are prioritized using your highest-cost appliances so you can focus on what matters most.</p>
          </div>

          <div className="savings-summary">
            <div className="summary-icon"><Icon name="trend" size={22} /></div>
            <div className="summary-body">
              <p className="eyebrow">Based on your calculator</p>
              <h2>
                {home.appliances.length
                  ? `${money(monthlyBill)} estimated monthly energy cost`
                  : "Add appliances to unlock personalized estimates."}
              </h2>
              <p>
                {home.appliances.length
                  ? `${estimatedUnits} across ${home.appliances.length} appliance${home.appliances.length === 1 ? "" : "s"} · Up to ~${money(totalTipSavings > 0 ? totalTipSavings : monthlyBill * 0.1)}/mo (${money((totalTipSavings > 0 ? totalTipSavings : monthlyBill * 0.1) * 12)}/yr) in illustrative savings`
                  : "We'll estimate how much each habit could save once you add your appliances."}
              </p>
            </div>
            <button className="button button-primary" type="button" onClick={() => showView("calculator")}>
              {home.appliances.length ? "Update appliances" : "Add appliances"} <Icon name="arrow-right" size={16} />
            </button>
          </div>

          <div className="section-heading savings-list-heading">
            <div>
              <p className="eyebrow">Good places to start</p>
              <h2>Ideas for your home</h2>
            </div>
            <span className="tag tag-sage">
              {completedCount}/{recommendations.length} TRACKED
            </span>
          </div>

          <div className="recommendations">
            {recommendations.map((tip) => {
              const isDone = doneHabits.includes(tip.title);
              return (
                <article className={`recommendation${isDone ? " is-done" : ""}`} key={tip.title}>
                  <div className="rec-head">
                    <span className="recommendation-icon"><Icon name={tip.icon} size={19} /></span>
                    <span className="rec-category">{tip.category}</span>
                    <button
                      type="button"
                      className={`habit-toggle${isDone ? " active" : ""}`}
                      onClick={() => toggleHabit(tip.title)}
                      aria-pressed={isDone}
                      aria-label={isDone ? `Unmark ${tip.title}` : `Mark ${tip.title} as trying`}
                    >
                      <Icon name="check" size={13} />
                      <span>{isDone ? "Doing" : "Try"}</span>
                    </button>
                  </div>
                  <h3>{tip.title}</h3>
                  <p>{tip.text}</p>
                  <div className="rec-footer">
                    <span className="saving-badge">
                      {tip.saving ? `~${tip.saving} / mo` : "Practical habit"}
                    </span>
                    {tip.yearlySaving && (
                      <span className="saving-yearly">~{tip.yearlySaving} / year</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <p className="disclaimer">Potential savings vary by household, appliance efficiency, usage, and electricity tariff. Figures shown are illustrative.</p>
        </section>

        <section className={`view${activeView === "bill-reader" ? " active" : ""}`} id="view-bill-reader" aria-labelledby="reader-title">
          <div className="page-heading">
            <p className="eyebrow">The small print, made simple</p>
            <h1 id="reader-title">Let's read your <span>bill.</span></h1>
            <p className="page-intro">Upload a clear photo of your electricity bill and get a plain-language breakdown in English, Roman Urdu, or Urdu.</p>
          </div>

          <div className="notice notice-amber">
            <span className="notice-icon"><Icon name="info" size={18} /></span>
            <p>Your bill image is sent to Google's Gemini API for analysis. Avoid uploading sensitive documents you don't want processed, or crop personal details first.</p>
          </div>

          <div className="reader-layout">
            <div className="panel upload-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Bill photo</p>
                  <h2>Upload an image</h2>
                </div>
                <span className="panel-icon"><Icon name="scan" size={19} /></span>
              </div>

              <label
                className={`upload-zone${isDragging ? " dragover" : ""}${previewUrl ? " has-preview" : ""}`}
                id="upload-zone"
                htmlFor="bill-file"
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  chooseBillFile(event.dataTransfer.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  id="bill-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => chooseBillFile(event.target.files?.[0])}
                />
                {previewUrl ? (
                  <div className="upload-preview-wrap">
                    <img src={previewUrl} alt="Selected electricity bill preview" className="upload-preview-img" />
                    <span className="upload-replace">Click or drop to replace image</span>
                  </div>
                ) : (
                  <>
                    <span className="upload-icon"><Icon name="upload" size={22} /></span>
                    <strong>Drop your bill photo here</strong>
                    <span>or <span className="upload-browse">browse files</span></span>
                    <small>JPG, PNG or WebP · up to 3 MB</small>
                  </>
                )}
              </label>

              {selectedFile && (
                <div className="file-preview">
                  <span className="file-icon"><Icon name="scan" size={16} /></span>
                  <span className="file-name">{selectedFile.name} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                  <button type="button" onClick={resetBillReader} aria-label="Remove uploaded image">
                    <Icon name="close" size={14} />
                  </button>
                </div>
              )}

              <label className="field language-field">
                <span>Explain it in</span>
                <select id="explanation-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
                  <option value="simple English">Simple English</option>
                  <option value="Roman Urdu">Roman Urdu</option>
                  <option value="Urdu">Urdu</option>
                </select>
              </label>

              <button
                className="button button-primary analyze-button"
                type="button"
                onClick={analyzeBill}
                disabled={!selectedFile || isAnalyzingBill}
                aria-busy={isAnalyzingBill}
              >
                {isAnalyzingBill
                  ? <><span className="loading-spinner" aria-hidden="true" /> Reading your bill…</>
                  : <>Explain my bill <Icon name="arrow-right" size={16} /></>}
              </button>

              {billError && <p className="form-error" role="alert">{billError}</p>}
            </div>

            <div className="panel result-panel" id="bill-result-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Bill summary</p>
                  <h2>What it says</h2>
                </div>
                <span className="panel-icon"><Icon name="sparkle" size={19} /></span>
              </div>

              {!billResult ? (
                <div className="empty-result">
                  {analysisStatus === "loading" ? (
                    <div className="result-skeleton" aria-live="polite">
                      <div className="skeleton-box skeleton-hero" />
                      <div className="skeleton-grid">
                        <div className="skeleton-box" />
                        <div className="skeleton-box" />
                        <div className="skeleton-box" />
                        <div className="skeleton-box" />
                      </div>
                      <div className="skeleton-line" />
                      <div className="skeleton-line short" />
                      <small>Reading your bill photo…</small>
                    </div>
                  ) : analysisStatus === "error" ? (
                    <>
                      <span className="empty-icon-wrap error"><Icon name="info" size={24} /></span>
                      <p>We couldn't read this bill.</p>
                      <small>Check that the photo is clear and well-lit, then try again.</small>
                    </>
                  ) : (
                    <>
                      <span className="empty-icon-wrap"><Icon name="sparkle" size={24} /></span>
                      <p>Your explanation will appear here.</p>
                      <small>Upload a bill photo and choose your preferred language.</small>
                    </>
                  )}
                </div>
              ) : (
                <BillResult
                  result={billResult}
                  onCopied={() => showToast("Summary copied to clipboard.")}
                  onCopyFailed={() => showToast("Couldn't copy automatically in this browser.")}
                />
              )}
            </div>
          </div>

          <p className="disclaimer">AI can make mistakes. Always verify amounts, dates, and account details against your original bill. Your API key stays on the server.</p>
        </section>

        <footer className="main-footer">
          <span className="footer-brand"><Icon name="bolt" size={14} /> Bijli Buddy</span>
          <span>Made for your home · Estimates are for guidance only</span>
        </footer>
      </main>

      {toast && (
        <div className="toast show" role="status" aria-live="polite">
          <Icon name="check" size={15} />
          <span>{toast}</span>
        </div>
      )}

      {accountOpen && (
        <div className="account-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeAccountDialog();
        }}>
          <section className="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-title">
            <button className="account-close" type="button" onClick={closeAccountDialog} aria-label="Close account dialog">×</button>
            {user ? (
              <>
                <p className="eyebrow">Browser-only demo account</p>
                <h2 id="account-title">Your account</h2>
                <p className="account-user-name">{user.name}</p>
                <p className="account-user-email">{user.email}</p>
                <div className="notice notice-amber account-warning">
                  This demo account and its data are stored only in this browser. It is not secure authentication and will not sync to other devices.
                </div>
                <button className="button button-primary account-submit" type="button" onClick={signOutDemoAccount}>Sign out</button>
              </>
            ) : (
              <>
                <p className="eyebrow">Personalize this browser</p>
                <h2 id="account-title">{authMode === "signup" ? "Create a demo account" : "Welcome back"}</h2>
                <p className="account-intro">Demo only: account details and app data stay in this browser and are not synced.</p>
                <form className="account-form" onSubmit={submitAccountForm}>
                  {authMode === "signup" && (
                    <label className="field">
                      <span>Name</span>
                      <input autoComplete="name" value={authName} onChange={(event) => setAuthName(event.target.value)} required minLength="2" maxLength="60" />
                    </label>
                  )}
                  <label className="field">
                    <span>Email</span>
                    <input type="email" autoComplete="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required maxLength="254" />
                  </label>
                  <label className="field">
                    <span>Password</span>
                    <input
                      type="password"
                      autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                      value={authPassword}
                      onChange={(event) => setAuthPassword(event.target.value)}
                      required
                      minLength={authMode === "signup" ? "8" : undefined}
                    />
                  </label>
                  {authError && <p className="form-error" role="alert">{authError}</p>}
                  <button className="button button-primary account-submit" type="submit" disabled={authBusy}>
                    {authBusy ? "Please wait…" : authMode === "signup" ? "Create demo account" : "Sign in"}
                  </button>
                </form>
                <button className="account-mode-toggle" type="button" onClick={() => {
                  setAuthMode(authMode === "signup" ? "login" : "signup");
                  setAuthError("");
                }}>
                  {authMode === "signup" ? "Already have a demo account? Sign in" : "New here? Create a demo account"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function BillResult({ result, onCopied, onCopyFailed }) {
  const safe = (value) => typeof value === "string" && value.trim() ? value.trim() : "Not found";
  const amount = typeof result.total_bill === "number" && Number.isFinite(result.total_bill)
    ? money(result.total_bill)
    : safe(result.total_bill);
  const units = typeof result.units === "number" && Number.isFinite(result.units)
    ? `${PKR.format(result.units)} units`
    : safe(result.units);
  const breakdown = Array.isArray(result.breakdown)
    ? result.breakdown.filter((item) => typeof item === "string" && item.trim()).slice(0, 8)
    : [];
  const explanation = Array.isArray(result.explanation)
    ? result.explanation.filter((item) => typeof item === "string" && item.trim()).map((item) => `• ${item.trim()}`).join("\n") || "No explanation was provided."
    : typeof result.explanation === "string" && result.explanation.trim() ? result.explanation : "No explanation was provided.";

  async function copySummary() {
    const text = [
      `Total bill: ${amount}`,
      `Units used: ${units}`,
      `Billing period: ${safe(result.billing_month)}`,
      `Due date: ${safe(result.due_date)}`,
      `Provider: ${safe(result.provider)}`,
      "",
      explanation
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      onCopied();
    } catch {
      onCopyFailed?.();
    }
  }

  return (
    <div className="result-content" id="bill-result">
      <div className="result-amount">
        <div>
          <span>TOTAL BILL</span>
          <strong className="tabular-nums">{amount}</strong>
        </div>
        <button type="button" className="copy-button" onClick={copySummary} aria-label="Copy bill summary">
          <Icon name="copy" size={15} />
          <span>Copy</span>
        </button>
      </div>

      <div className="result-meta">
        <div><span>UNITS USED</span><strong className="tabular-nums">{units}</strong></div>
        <div><span>BILLING PERIOD</span><strong>{safe(result.billing_month)}</strong></div>
        <div><span>DUE DATE</span><strong>{safe(result.due_date)}</strong></div>
        <div><span>ACCOUNT / PROVIDER</span><strong>{safe(result.provider)}</strong></div>
      </div>

      <div className="result-explain-block">
        <p className="eyebrow">In simple words</p>
        <div className="result-explanation" dir="auto">{explanation}</div>
      </div>

      {breakdown.length > 0 && (
        <ul className="result-breakdown" dir="auto">
          {breakdown.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
        </ul>
      )}

      <p className="result-note">AI may misread a bill. Verify these details on the original document.</p>
    </div>
  );
}

export default App;
