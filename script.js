const storage = {
	get(key, fallback) {
		try {
			const raw = localStorage.getItem(key);
			return raw === null ? fallback : JSON.parse(raw);
		} catch {
			return fallback;
		}
	},
	set(key, value) {
		localStorage.setItem(key, JSON.stringify(value));
	},
};

const themeToggle = document.getElementById("themeToggle");
const root = document.documentElement;
const savedTheme = storage.get("theme", "light");
if (savedTheme === "dark") {
	root.setAttribute("data-theme", "dark");
}
themeToggle.addEventListener("click", () => {
	const isDark = root.getAttribute("data-theme") === "dark";
	if (isDark) {
		root.removeAttribute("data-theme");
		storage.set("theme", "light");
		return;
	}
	root.setAttribute("data-theme", "dark");
	storage.set("theme", "dark");
});

const weekdayRow = document.getElementById("weekdayRow");
const calendarGrid = document.getElementById("calendarGrid");
const monthLabel = document.getElementById("monthLabel");
const monthSub = document.getElementById("monthSub");
const prevMonth = document.getElementById("prevMonth");
const nextMonth = document.getElementById("nextMonth");

const selectedLabel = document.getElementById("selectedLabel");
const scheduleList = document.getElementById("scheduleList");
const openAdd = document.getElementById("openAdd");
const scheduleForm = document.getElementById("scheduleForm");
const scheduleTitle = document.getElementById("scheduleTitle");
const scheduleTime = document.getElementById("scheduleTime");
const scheduleNote = document.getElementById("scheduleNote");
const cancelSchedule = document.getElementById("cancelSchedule");

const exportMonth = document.getElementById("exportMonth");
const exportYear = document.getElementById("exportYear");
const importFile = document.getElementById("importFile");
const importStatus = document.getElementById("importStatus");

const SCHEDULE_KEY = "schedules";
let schedules = storage.get(SCHEDULE_KEY, {});
if (!schedules || typeof schedules !== "object") {
	schedules = {};
}

const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
weekdayRow.innerHTML = "";
weekdays.forEach((day) => {
	const span = document.createElement("div");
	span.className = "weekday";
	span.textContent = day;
	if (day === "日") {
		span.classList.add("sunday");
	}
	if (day === "土") {
		span.classList.add("saturday");
	}
	weekdayRow.append(span);
});

const today = new Date();
let currentYear = today.getFullYear();
let currentMonth = today.getMonth();
let selectedDate = formatDate(currentYear, currentMonth, today.getDate());
let holidayMap = {};
let holidayLoaded = false;

function formatDate(year, month, day) {
	const m = String(month + 1).padStart(2, "0");
	const d = String(day).padStart(2, "0");
	return `${year}-${m}-${d}`;
}

function prettyDate(dateStr) {
	const [y, m, d] = dateStr.split("-");
	return `${y}年${Number(m)}月${Number(d)}日`;
}

function saveSchedules() {
	storage.set(SCHEDULE_KEY, schedules);
}

function getEventsCount(dateStr) {
	return schedules[dateStr]?.length ?? 0;
}

async function ensureHolidays() {
	if (holidayLoaded) return;
	try {
		const response = await fetch("holidays-1950-2050.json");
		if (!response.ok) throw new Error("Holiday fetch failed");
		const data = await response.json();
		holidayMap = data && typeof data === "object" ? data : {};
		holidayLoaded = true;
	} catch {
		holidayMap = {};
		holidayLoaded = false;
	}
}

async function renderCalendar() {
	calendarGrid.innerHTML = "";
	const firstDay = new Date(currentYear, currentMonth, 1).getDay();
	const lastDate = new Date(currentYear, currentMonth + 1, 0).getDate();
	monthLabel.textContent = `${currentYear}年 ${currentMonth + 1}月`;
	monthSub.textContent = "日付をタップして予定を表示";

	for (let i = 0; i < firstDay; i += 1) {
		const empty = document.createElement("div");
		empty.className = "day is-empty";
		calendarGrid.append(empty);
	}

	for (let day = 1; day <= lastDate; day += 1) {
		const dateStr = formatDate(currentYear, currentMonth, day);
		const dayOfWeek = new Date(currentYear, currentMonth, day).getDay();
		const button = document.createElement("button");
		button.type = "button";
		button.className = "day";
		button.textContent = String(day);
		button.dataset.date = dateStr;

		if (dateStr === formatDate(today.getFullYear(), today.getMonth(), today.getDate())) {
			button.classList.add("is-today");
		}
		if (dateStr === selectedDate) {
			button.classList.add("is-selected");
		}
		if (dayOfWeek === 0) {
			button.classList.add("is-sunday");
		}
		if (dayOfWeek === 6) {
			button.classList.add("is-saturday");
		}
		if (holidayMap && holidayMap[dateStr]) {
			button.classList.add("is-holiday");
			button.title = holidayMap[dateStr];
		}
		if (getEventsCount(dateStr) > 0) {
			button.classList.add("has-events");
		}

		button.addEventListener("click", () => {
			selectedDate = dateStr;
			renderCalendar();
			renderScheduleList();
		});
		calendarGrid.append(button);
	}
}

function renderScheduleList() {
	selectedLabel.textContent = prettyDate(selectedDate);
	scheduleList.innerHTML = "";
	const items = schedules[selectedDate] ?? [];
	if (items.length === 0) {
		const empty = document.createElement("li");
		empty.className = "muted";
		empty.textContent = "予定がありません。";
		scheduleList.append(empty);
		return;
	}
	items.forEach((item) => {
		const li = document.createElement("li");
		li.className = "schedule-item";

		const title = document.createElement("strong");
		title.textContent = item.title;

		const meta = document.createElement("div");
		meta.className = "meta";
		if (item.time) {
			const time = document.createElement("span");
			time.textContent = item.time;
			meta.append(time);
		}
		if (item.note) {
			const note = document.createElement("span");
			note.textContent = item.note;
			meta.append(note);
		}

		const remove = document.createElement("button");
		remove.type = "button";
		remove.className = "secondary";
		remove.textContent = "削除";
		remove.addEventListener("click", () => {
			schedules[selectedDate] = items.filter((current) => current.id !== item.id);
			if (schedules[selectedDate].length === 0) {
				delete schedules[selectedDate];
			}
			saveSchedules();
			renderCalendar();
			renderScheduleList();
		});

		li.append(title, meta, remove);
		scheduleList.append(li);
	});
}

function resetForm() {
	scheduleTitle.value = "";
	scheduleTime.value = "";
	scheduleNote.value = "";
}

openAdd.addEventListener("click", () => {
	scheduleForm.hidden = false;
	scheduleTitle.focus();
});

cancelSchedule.addEventListener("click", () => {
	scheduleForm.hidden = true;
	resetForm();
});

scheduleForm.addEventListener("submit", (event) => {
	event.preventDefault();
	const title = scheduleTitle.value.trim();
	if (!title) return;
	const item = {
		id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
		title,
		time: scheduleTime.value,
		note: scheduleNote.value.trim(),
	};

	if (!schedules[selectedDate]) {
		schedules[selectedDate] = [];
	}
	schedules[selectedDate].push(item);
	saveSchedules();
	renderCalendar();
	renderScheduleList();
	scheduleForm.hidden = true;
	resetForm();
});

prevMonth.addEventListener("click", async () => {
	currentMonth -= 1;
	if (currentMonth < 0) {
		currentMonth = 11;
		currentYear -= 1;
	}
	await ensureHolidays();
	renderCalendar();
});

nextMonth.addEventListener("click", async () => {
	currentMonth += 1;
	if (currentMonth > 11) {
		currentMonth = 0;
		currentYear += 1;
	}
	await ensureHolidays();
	renderCalendar();
});

function getScopedItems(scope) {
	const items = {};
	Object.entries(schedules).forEach(([date, list]) => {
		if (scope === "month") {
			const prefix = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-`;
			if (!date.startsWith(prefix)) return;
		}
		if (scope === "year") {
			const prefix = `${currentYear}-`;
			if (!date.startsWith(prefix)) return;
		}
		items[date] = list.map((item) => ({
			title: item.title,
			time: item.time,
			note: item.note,
		}));
	});
	return items;
}

function downloadJson(data, filename) {
	const blob = new Blob([JSON.stringify(data, null, 2)], {
		type: "application/json",
	});
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
}

exportMonth.addEventListener("click", () => {
	const data = {
		version: 1,
		scope: "month",
		year: currentYear,
		month: currentMonth + 1,
		generatedAt: new Date().toISOString(),
		items: getScopedItems("month"),
	};
	const filename = `schedule-${currentYear}-${String(currentMonth + 1).padStart(2, "0")}.json`;
	downloadJson(data, filename);
});

exportYear.addEventListener("click", () => {
	const data = {
		version: 1,
		scope: "year",
		year: currentYear,
		generatedAt: new Date().toISOString(),
		items: getScopedItems("year"),
	};
	const filename = `schedule-${currentYear}.json`;
	downloadJson(data, filename);
});

function normalizeItem(item) {
	const title = String(item.title ?? "").trim();
	const time = String(item.time ?? "").trim();
	const note = String(item.note ?? "").trim();
	return `${title}||${time}||${note}`;
}

function extractItems(data) {
	if (data && typeof data === "object" && data.items && typeof data.items === "object") {
		return data.items;
	}
	return data;
}

importFile.addEventListener("change", async (event) => {
	const file = event.target.files?.[0];
	if (!file) return;
	try {
		const text = await file.text();
		const data = JSON.parse(text);
		const items = extractItems(data);
		let added = 0;
		let skipped = 0;

		Object.entries(items ?? {}).forEach(([date, list]) => {
			if (!Array.isArray(list)) return;
			const cleanDate = String(date).slice(0, 10);
			if (!/\d{4}-\d{2}-\d{2}/.test(cleanDate)) return;

			if (!schedules[cleanDate]) {
				schedules[cleanDate] = [];
			}

			const existing = new Set(schedules[cleanDate].map(normalizeItem));
			list.forEach((entry) => {
				const itemObj = typeof entry === "string" ? { title: entry } : entry;
				const key = normalizeItem(itemObj);
				if (existing.has(key)) {
					skipped += 1;
					return;
				}
				schedules[cleanDate].push({
					id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
					title: String(itemObj.title ?? "").trim(),
					time: String(itemObj.time ?? "").trim(),
					note: String(itemObj.note ?? "").trim(),
				});
				existing.add(key);
				added += 1;
			});
		});

		saveSchedules();
		renderCalendar();
		renderScheduleList();
		importStatus.textContent = `インポート完了: 追加 ${added} 件 / 重複 ${skipped} 件`;
	} catch {
		importStatus.textContent = "インポートに失敗しました。JSONファイルを確認してください。";
	} finally {
		importFile.value = "";
	}
});

ensureHolidays().then(() => {
	renderCalendar();
	renderScheduleList();
});
