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
	root.toggleAttribute("data-theme", !isDark);
	storage.set("theme", isDark ? "light" : "dark");
});

const clock = document.getElementById("clock");
const date = document.getElementById("date");
const updateTime = () => {
	const now = new Date();
	clock.textContent = now.toLocaleTimeString("ja-JP");
	date.textContent = now.toLocaleDateString("ja-JP");
};
updateTime();
setInterval(updateTime, 1000);

const countUp = document.getElementById("countUp");
const countReset = document.getElementById("countReset");
const countValue = document.getElementById("countValue");
let count = storage.get("count", 0);
countValue.textContent = String(count);

countUp.addEventListener("click", () => {
	count += 1;
	countValue.textContent = String(count);
	storage.set("count", count);
});

countReset.addEventListener("click", () => {
	count = 0;
	countValue.textContent = "0";
	storage.set("count", count);
});

const memo = document.getElementById("memo");
memo.value = storage.get("memo", "");
memo.addEventListener("input", () => storage.set("memo", memo.value));

const todoInput = document.getElementById("todoInput");
const addTodo = document.getElementById("addTodo");
const todoList = document.getElementById("todoList");
let todos = storage.get("todos", []);

const renderTodos = () => {
	todoList.innerHTML = "";
	if (todos.length === 0) {
		const empty = document.createElement("li");
		empty.className = "muted";
		empty.textContent = "まだタスクがありません。";
		todoList.append(empty);
		return;
	}
	todos.forEach((todo, index) => {
		const li = document.createElement("li");
		const text = document.createElement("span");
		text.textContent = todo;

		const remove = document.createElement("button");
		remove.type = "button";
		remove.className = "secondary";
		remove.textContent = "削除";
		remove.addEventListener("click", () => {
			todos = todos.filter((_, i) => i !== index);
			storage.set("todos", todos);
			renderTodos();
		});

		li.append(text, " ", remove);
		todoList.append(li);
	});
};

const addTodoItem = () => {
	const value = todoInput.value.trim();
	if (!value) return;
	todos = [value, ...todos].slice(0, 20);
	storage.set("todos", todos);
	todoInput.value = "";
	renderTodos();
};

addTodo.addEventListener("click", addTodoItem);
todoInput.addEventListener("keydown", (event) => {
	if (event.key === "Enter") {
		addTodoItem();
	}
});

renderTodos();
