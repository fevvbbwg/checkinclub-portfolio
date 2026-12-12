const windows = [...document.querySelectorAll(".window")];
const dockApps = [...document.querySelectorAll(".dock-app[data-open]")];
const activeAppLabel = document.querySelector("#activeApp");
let highestZ = 2;

function openWindow(app) {
  const window = document.querySelector(`#window-${app}`);
  if (!window) return;
  windows.forEach((item) => item.classList.remove("active"));
  window.classList.add("active");
  window.style.zIndex = String(++highestZ);
  activeAppLabel.textContent = window.getAttribute("aria-label") || app;
  dockApps.forEach((item) => item.classList.toggle("selected", item.dataset.open === app));
}

dockApps.forEach((item) => item.addEventListener("click", () => openWindow(item.dataset.open)));
document.querySelectorAll("[data-open].btn").forEach((item) => item.addEventListener("click", () => openWindow(item.dataset.open)));

windows.forEach((window) => {
  const app = window.dataset.app;
  const titlebar = window.querySelector(".titlebar");
  window.addEventListener("pointerdown", () => { window.style.zIndex = String(++highestZ); });
  window.querySelector(".close")?.addEventListener("click", (event) => {
    event.stopPropagation();
    window.classList.remove("active");
    dockApps.find((item) => item.dataset.open === app)?.classList.remove("selected");
    activeAppLabel.textContent = "Desktop";
  });
  window.querySelector(".minimize")?.addEventListener("click", (event) => {
    event.stopPropagation();
    window.classList.remove("active");
    activeAppLabel.textContent = "Desktop";
  });
  window.querySelector(".maximize")?.addEventListener("click", (event) => {
    event.stopPropagation();
    window.classList.toggle("maximized");
  });

  titlebar?.addEventListener("dblclick", (event) => {
    if (event.target.closest("button")) return;
    window.classList.toggle("maximized");
  });

  titlebar?.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button") || window.classList.contains("maximized") || event.button !== 0) return;
    const rect = window.getBoundingClientRect();
    const areaRect = document.querySelector(".desktop-area").getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    window.style.transform = "none";
    window.style.left = `${rect.left - areaRect.left}px`;
    window.style.top = `${rect.top - areaRect.top}px`;
    titlebar.setPointerCapture(event.pointerId);
    const move = (moveEvent) => {
      const left = Math.max(0, Math.min(areaRect.width - window.offsetWidth, moveEvent.clientX - areaRect.left - offsetX));
      const top = Math.max(0, Math.min(areaRect.height - 50, moveEvent.clientY - areaRect.top - offsetY));
      window.style.left = `${left}px`;
      window.style.top = `${top}px`;
    };
    const stop = () => {
      titlebar.removeEventListener("pointermove", move);
      titlebar.removeEventListener("pointerup", stop);
      titlebar.removeEventListener("pointercancel", stop);
    };
    titlebar.addEventListener("pointermove", move);
    titlebar.addEventListener("pointerup", stop, { once: true });
    titlebar.addEventListener("pointercancel", stop, { once: true });
  });
});

document.querySelectorAll("[data-close-all]").forEach((item) => item.addEventListener("click", () => {
  windows.forEach((window) => window.classList.remove("active"));
  dockApps.forEach((app) => app.classList.remove("selected"));
  activeAppLabel.textContent = "Desktop";
}));

document.querySelector("#themeToggle")?.addEventListener("click", (event) => {
  const light = document.body.classList.toggle("light-theme");
  event.currentTarget.textContent = light ? "☀" : "☾";
});

function updateClock() {
  const now = new Date();
  document.querySelector("#clock").textContent = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(now);
}
updateClock();
setInterval(updateClock, 30_000);
