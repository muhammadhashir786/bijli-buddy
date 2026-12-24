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
let toastTimer;
let reminderTimer;
let state = loadState();
let selectedFile = null;
let billAnalysisVersion = 0;
let isAnalyzingBill = false;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const appliances = Array.isArray(saved.appliances) ? saved.appliances : [];
    return {
      city: AREA_DATA[saved.city] ? saved.city : "Karachi",
      area: typeof saved.area === "string" ? saved.area : "Gulshan-e-Iqbal",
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

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Bijli Buddy settings could not be saved.", error);
    showToast("Your browser couldn't save these changes. Check storage permissions.");
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function money(amount) {
  return `₨ ${PKR.format(Math.round(amount))}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function applianceStats(appliance) {
  const dailyKwh = appliance.watts * appliance.hours * appliance.quantity / 1000;
  return { dailyKwh, monthlyKwh: dailyKwh * 30 };
}

function totalStats() {
  return state.appliances.reduce((total, appliance) => {
    const stats = applianceStats(appliance);
    total.dailyKwh += stats.dailyKwh;
    total.monthlyKwh += stats.monthlyKwh;
    return total;
  }, { dailyKwh: 0, monthlyKwh: 0 });
}

function init() {
  const today = new Date();
  document.getElementById("today-label").textContent = new Intl.DateTimeFormat("en", {
    weekday: "short", month: "short", day: "numeric", timeZone: PAKISTAN_TIME_ZONE
  }).format(today);
  setupNavigation();
  setupLocation();
  setupCalculator();
  setupBillReader();
  renderSchedule();
  renderCalculator();
  renderSavings();
  renderOverview();
}

function setupNavigation() {
  document.querySelectorAll(".nav-link").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.view));
  });
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.go));
  });
  window.addEventListener("hashchange", () => {
    const view = window.location.hash.slice(1);
    if (SECTION_LABELS[view]) showView(view, false);
  });
  const initialView = window.location.hash.slice(1);
  if (SECTION_LABELS[initialView]) showView(initialView, false);
}

function showView(name, updateHash = true) {
  if (!SECTION_LABELS[name]) return;
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
  document.getElementById("current-section").textContent = SECTION_LABELS[name];
  if (updateHash && window.location.hash !== `#${name}`) history.replaceState(null, "", `#${name}`);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setupLocation() {
  const city = document.getElementById("city-select");
  const area = document.getElementById("area-select");
  city.value = state.city;
  populateAreas();
  area.value = AREA_DATA[state.city].includes(state.area) ? state.area : AREA_DATA[state.city][0];
  state.area = area.value;

  city.addEventListener("change", () => {
    state.city = city.value;
    populateAreas();
    state.area = area.value;
    saveState();
    renderSchedule();
    renderOverview();
  });
  area.addEventListener("change", () => {
    state.area = area.value;
    saveState();
    renderSchedule();
    renderOverview();
  });
  document.getElementById("reminder-button").addEventListener("click", setReminder);
}

function populateAreas() {
  const area = document.getElementById("area-select");
  area.replaceChildren(...AREA_DATA[state.city].map((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    return option;
  }));
}

function getScheduleDays() {
  const pakistanDate = new Intl.DateTimeFormat("en-US", {
    timeZone: PAKISTAN_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).formatToParts(new Date()).reduce((parts, part) => {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
    return parts;
  }, {});
  const today = new Date(Date.UTC(pakistanDate.year, pakistanDate.month - 1, pakistanDate.day));
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - mondayOffset));
  const cityIndex = Object.keys(AREA_DATA).indexOf(state.city);
  const areaIndex = AREA_DATA[state.city].indexOf(state.area);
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

function renderSchedule() {
  const days = getScheduleDays();
  const formatDate = (date, options) => new Intl.DateTimeFormat("en", {
    ...options,
    timeZone: "UTC"
  }).format(date);
  const first = days[0].date;
  const last = days[days.length - 1].date;
  document.getElementById("schedule-week-label").textContent =
    `${formatDate(first, { month: "short", day: "numeric" })} – ${formatDate(last, { month: "short", day: "numeric", year: "numeric" })}`;
  document.getElementById("schedule-rows").innerHTML = days.map((slot) => `
    <tr>
      <td>${formatDate(slot.date, { weekday: "long" })}</td>
      <td>${formatDate(slot.date, { month: "short", day: "numeric" })}</td>
      <td>${slot.start}</td>
      <td>${slot.end}</td>
      <td><span class="schedule-state">Sample outage</span></td>
    </tr>
  `).join("");
  const now = new Date();
  const next = days.map((slot) => ({ ...slot, startsAt: scheduleDateTime(slot.date, slot.start) }))
    .find((slot) => slot.startsAt > now);
  const nextDay = next && next.date.toDateString() === now.toDateString()
    ? "Today"
    : next && formatDate(next.date, { weekday: "short" });
  document.getElementById("home-next-outage").textContent = next ? `${nextDay}, ${next.start} – ${next.end}` : "No sample times";
  document.getElementById("home-outage-detail").textContent = `${state.area} · Example schedule`;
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

async function setReminder() {
  const status = document.getElementById("reminder-status");
  if (!("Notification" in window)) {
    status.textContent = "This browser does not support notifications. Please check the schedule here.";
    return;
  }
  try {
    const permission = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (permission !== "granted") {
      status.textContent = "Notifications are blocked. You can enable them in your browser settings.";
      return;
    }
    const next = getScheduleDays().map((slot) => ({
      ...slot,
      startsAt: scheduleDateTime(slot.date, slot.start)
    })).find((slot) => slot.startsAt > new Date());
    if (!next) {
      status.textContent = "There are no upcoming sample outages to remind you about this week.";
      return;
    }
    clearTimeout(reminderTimer);
    const notifyAt = Math.max(Date.now() + 1000, next.startsAt.getTime() - 15 * 60 * 1000);
    reminderTimer = setTimeout(() => {
      new Notification("Bijli Buddy power reminder", {
        body: `Sample power outage for ${state.area} is scheduled at ${next.start}. Times are illustrative; confirm with your provider.`,
        tag: "bijli-buddy-reminder"
      });
      status.textContent = "Reminder sent. Set another reminder for the next sample outage if needed.";
    }, notifyAt - Date.now());
    status.textContent = `Reminder set for 15 minutes before the sample outage on ${new Intl.DateTimeFormat("en", {
      weekday: "long",
      hour: "numeric",
      minute: "2-digit",
      timeZone: PAKISTAN_TIME_ZONE
    }).format(next.startsAt)}. Keep this page open.`;
  } catch (error) {
    console.error("Browser notification permission could not be requested.", error);
    status.textContent = "Couldn't set a reminder. Please check your browser's notification settings.";
  }
}

function setupCalculator() {
  const select = document.getElementById("preset-select");
  select.innerHTML = APPLIANCES.map((item, index) => `<option value="${index}">${escapeHtml(item.name)} (${item.watts} W)</option>`).join("");
  document.getElementById("add-appliance").addEventListener("click", addSelectedAppliance);
  document.getElementById("add-another").addEventListener("click", addSelectedAppliance);
  document.getElementById("unit-rate").value = state.rate;
  document.getElementById("unit-rate").addEventListener("input", (event) => {
    const rate = Number(event.target.value);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 1000) return;
    state.rate = rate;
    saveState();
    renderCalculator();
    renderSavings();
    renderOverview();
  });
  document.getElementById("appliance-list").addEventListener("input", (event) => {
    const input = event.target.closest("[data-appliance-field]");
    if (!input) return;
    const appliance = state.appliances.find((item) => item.id === input.dataset.id);
    if (!appliance) return;
    const key = input.dataset.applianceField;
    const value = Number(input.value);
    const max = key === "hours" ? 24 : key === "quantity" ? 100 : 20000;
    if (!Number.isFinite(value) || value < (key === "hours" ? 0 : 1) || value > max) return;
    appliance[key] = key === "quantity" ? Math.round(value) : value;
    if (key === "quantity" && appliance[key] !== value) input.value = String(appliance[key]);
    saveState();
    renderCalculatorTotals();
    renderSavings();
    renderOverview();
  });
  document.getElementById("appliance-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove]");
    if (!button) return;
    state.appliances = state.appliances.filter((item) => item.id !== button.dataset.remove);
    saveState();
    renderCalculator();
    renderSavings();
    renderOverview();
  });
}

function addSelectedAppliance() {
  const preset = APPLIANCES[Number(document.getElementById("preset-select").value)];
  if (!preset) return;
  state.appliances.push({ id: createId(), name: preset.name, watts: preset.watts, hours: preset.hours, quantity: 1 });
  saveState();
  renderCalculator();
  renderSavings();
  renderOverview();
  const list = document.getElementById("appliance-list");
  const lastField = list.querySelector(".appliance-item:last-child [data-appliance-field='quantity']");
  if (lastField) lastField.focus();
}

function renderCalculator() {
  const list = document.getElementById("appliance-list");
  if (!state.appliances.length) {
    list.innerHTML = '<div class="empty-appliances">No appliances yet. Choose one above to get started.</div>';
  } else {
    list.innerHTML = state.appliances.map((item) => `
      <div class="appliance-item">
        <div class="appliance-name"><strong>${escapeHtml(item.name)}</strong><small>${PKR.format(item.watts)} watts each</small></div>
        <label class="compact-field">QUANTITY<input data-id="${escapeHtml(item.id)}" data-appliance-field="quantity" type="number" min="1" max="100" step="1" value="${item.quantity}" aria-label="${escapeHtml(item.name)} quantity"></label>
        <label class="compact-field">WATTS<input data-id="${escapeHtml(item.id)}" data-appliance-field="watts" type="number" min="1" max="20000" step="1" value="${item.watts}" aria-label="${escapeHtml(item.name)} watts"></label>
        <label class="compact-field">HRS / DAY<input data-id="${escapeHtml(item.id)}" data-appliance-field="hours" type="number" min="0" max="24" step="0.5" value="${item.hours}" aria-label="${escapeHtml(item.name)} hours per day"></label>
        <button class="remove-appliance" data-remove="${escapeHtml(item.id)}" type="button" aria-label="Remove ${escapeHtml(item.name)}">×</button>
      </div>
    `).join("");
  }
  renderCalculatorTotals();
}

function renderCalculatorTotals() {
  const stats = totalStats();
  const bill = stats.monthlyKwh * state.rate;
  document.getElementById("estimated-total").textContent = money(bill);
  document.getElementById("estimated-units").textContent = `${KWH.format(stats.monthlyKwh)} kWh`;
  document.getElementById("estimated-daily").textContent = `${KWH.format(stats.dailyKwh)} kWh`;
  document.getElementById("estimated-count").textContent = state.appliances.length;
}

function renderOverview() {
  document.getElementById("home-area-label").textContent = `${state.city}, ${state.area}`;
  const stats = totalStats();
  document.getElementById("home-bill-total").innerHTML = `${money(stats.monthlyKwh * state.rate)} <small>/ month</small>`;
  document.getElementById("home-usage-summary").textContent = state.appliances.length
    ? `${KWH.format(stats.monthlyKwh)} kWh estimated from ${state.appliances.length} appliance${state.appliances.length === 1 ? "" : "s"}`
    : "Add appliances to get your estimate.";
}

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

function renderSavings() {
  const stats = totalStats();
  const monthlyBill = stats.monthlyKwh * state.rate;
  const summary = document.getElementById("savings-summary-text");
  const detail = document.getElementById("savings-summary-detail");
  if (state.appliances.length) {
    summary.textContent = `${money(monthlyBill)} estimated monthly energy cost`;
    detail.textContent = `${KWH.format(stats.monthlyKwh)} kWh across ${state.appliances.length} appliance${state.appliances.length === 1 ? "" : "s"} · ${money(monthlyBill * 0.1)} illustrative savings at 10%`;
  } else {
    summary.textContent = "Add appliances to get personal tips.";
    detail.textContent = "Your estimate will help us prioritize where to start.";
  }
  const usedTips = [];
  for (const appliance of [...state.appliances].sort((a, b) => applianceStats(b).monthlyKwh - applianceStats(a).monthlyKwh)) {
    const key = appliance.name.toLowerCase();
    const tip = BASE_TIPS.find((item) => item.match.some((word) => key.includes(word)) && !usedTips.some((existing) => existing.title === item.title));
    if (tip) usedTips.push({ ...tip, appliance });
    if (usedTips.length >= 3) break;
  }
  for (const tip of BASE_TIPS) {
    if (usedTips.length >= 4) break;
    if (!usedTips.some((existing) => existing.title === tip.title)) usedTips.push({ ...tip, appliance: null });
  }
  document.getElementById("recommendations-list").innerHTML = usedTips.map((tip) => `
    <article class="recommendation">
      <span class="recommendation-icon">${tip.icon}</span>
      <div><h3>${tip.title}</h3><p>${tip.text}</p><span class="saving-badge">${tip.appliance ? `Potential saving: ~${money(applianceStats(tip.appliance).monthlyKwh * state.rate * tip.percent)} / month` : "A good habit to try"}</span></div>
    </article>
  `).join("");
}

function setupBillReader() {
  const input = document.getElementById("bill-file");
  const zone = document.getElementById("upload-zone");
  input.addEventListener("change", () => selectBillFile(input.files?.[0]));
  document.getElementById("remove-file").addEventListener("click", clearBillFile);
  document.getElementById("analyze-bill").addEventListener("click", analyzeBill);
  zone.addEventListener("dragover", (event) => {
    event.preventDefault();
    zone.classList.add("dragover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
  zone.addEventListener("drop", (event) => {
    event.preventDefault();
    zone.classList.remove("dragover");
    selectBillFile(event.dataTransfer.files?.[0]);
  });
}

function selectBillFile(file) {
  const error = document.getElementById("bill-error");
  error.textContent = "";
  if (!file) return;
  clearBillFile();
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    error.textContent = "Choose a JPG, PNG, or WebP image.";
    return;
  }
  if (file.size > 3 * 1024 * 1024) {
    error.textContent = "This image is over 3 MB. Choose a smaller file.";
    return;
  }
  selectedFile = file;
  document.getElementById("file-name").textContent = `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB`;
  document.getElementById("file-preview").hidden = false;
  document.getElementById("analyze-bill").disabled = isAnalyzingBill;
  resetBillResult();
}

function clearBillFile() {
  billAnalysisVersion += 1;
  selectedFile = null;
  document.getElementById("bill-file").value = "";
  document.getElementById("file-preview").hidden = true;
  document.getElementById("analyze-bill").disabled = true;
  document.getElementById("bill-error").textContent = "";
  resetBillResult();
}

function resetBillResult() {
  const emptyResult = document.getElementById("empty-result");
  emptyResult.innerHTML = "<span>✧</span><p>Your explanation will appear here.</p><small>Upload a bill photo to get started.</small>";
  emptyResult.hidden = false;
  const result = document.getElementById("bill-result");
  result.replaceChildren();
  result.hidden = true;
}

async function analyzeBill() {
  if (!selectedFile || isAnalyzingBill) return;
  const button = document.getElementById("analyze-bill");
  const error = document.getElementById("bill-error");
  const fileAtStart = selectedFile;
  const requestVersion = ++billAnalysisVersion;
  isAnalyzingBill = true;
  error.textContent = "";
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.innerHTML = '<span class="loading-spinner" aria-hidden="true"></span> Reading your bill…';
  document.getElementById("empty-result").hidden = false;
  document.getElementById("bill-result").hidden = true;
  document.getElementById("empty-result").innerHTML = '<span>✦</span><p>Reading your bill…</p><small>This can take a few seconds.</small>';
  try {
    const imageBase64 = await fileToBase64(fileAtStart);
    const response = await fetch("/api/analyze-bill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mimeType: fileAtStart.type,
        imageBase64,
        language: document.getElementById("explanation-language").value
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `The bill could not be analyzed (HTTP ${response.status}).`);
    if (requestVersion !== billAnalysisVersion || selectedFile !== fileAtStart) return;
    renderBillResult(result);
  } catch (caught) {
    if (requestVersion !== billAnalysisVersion || selectedFile !== fileAtStart) return;
    const message = caught instanceof TypeError
      ? "Couldn't reach the app server. Start it with npm start, then try again."
      : caught.message || "The bill could not be analyzed. Please try again.";
    error.textContent = message;
    document.getElementById("empty-result").innerHTML = "<span>✧</span><p>We couldn't read this bill.</p><small>Check the image and try again.</small>";
  } finally {
    isAnalyzingBill = false;
    button.disabled = !selectedFile;
    button.removeAttribute("aria-busy");
    button.innerHTML = 'Explain my bill <span>→</span>';
  }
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

function renderBillResult(result) {
  const safe = (value) => typeof value === "string" && value.trim() ? escapeHtml(value.trim()) : "Not found";
  const amount = typeof result.total_bill === "number" && Number.isFinite(result.total_bill) ? money(result.total_bill) : safe(result.total_bill);
  const units = typeof result.units === "number" && Number.isFinite(result.units) ? `${PKR.format(result.units)} units` : safe(result.units);
  const breakdown = Array.isArray(result.breakdown)
    ? `<ul class="result-breakdown">${result.breakdown.filter((item) => typeof item === "string").slice(0, 8).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
    : "";
  const explanation = Array.isArray(result.explanation)
    ? result.explanation.filter((item) => typeof item === "string").map((item) => `• ${item}`).join("\n")
    : typeof result.explanation === "string" ? result.explanation : "No explanation was provided.";
  const root = document.getElementById("bill-result");
  root.innerHTML = `
    <div class="result-content">
      <div class="result-amount"><span>TOTAL BILL</span><strong>${amount}</strong></div>
      <div class="result-meta">
        <div><span>UNITS USED</span><strong>${units}</strong></div>
        <div><span>BILLING PERIOD</span><strong>${safe(result.billing_month)}</strong></div>
        <div><span>DUE DATE</span><strong>${safe(result.due_date)}</strong></div>
        <div><span>ACCOUNT / PROVIDER</span><strong>${safe(result.provider)}</strong></div>
      </div>
      <div><p class="eyebrow">IN SIMPLE WORDS</p><div class="result-explanation">${escapeHtml(explanation)}</div></div>
      ${breakdown}
      <p class="disclaimer">AI may misread a bill. Verify these details on the original document.</p>
    </div>
  `;
  document.getElementById("empty-result").hidden = true;
  root.hidden = false;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3400);
}

init();
