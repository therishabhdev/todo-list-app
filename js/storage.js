import { STORAGE_KEY, BACKUP_KEY } from "./constants.js";
export function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Stored task data is not an array");
    return parsed.map(normalizeTask);
  } catch (error) {
    console.error("Could not load tasks:", error);
    try {
      const backup = JSON.parse(localStorage.getItem(BACKUP_KEY) || "[]");
      if (Array.isArray(backup)) return backup.map(normalizeTask);
    } catch (backupError) { console.error("Backup recovery failed:", backupError); }
    return [];
  }
}
export function normalizeTask(task) {
  return {
    id: String(task.id || crypto.randomUUID?.() || Date.now()),
    title: String(task.title || task.text || "Untitled task"),
    description: String(task.description || ""),
    completed: Boolean(task.completed),
    createdAt: Number(task.createdAt) || Date.now(),
    updatedAt: Number(task.updatedAt) || Date.now(),
    dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
    priority: ["low","medium","high"].includes(task.priority) ? task.priority : "medium",
    category: String(task.category || "Study"),
    tags: Array.isArray(task.tags) ? task.tags.filter(x => typeof x === "string").slice(0,20) : [],
    attachments: Array.isArray(task.attachments) ? task.attachments : [],
    reminderAt: typeof task.reminderAt === "string" ? task.reminderAt : "",
    notifiedFor: String(task.notifiedFor || ""),
    snoozeCount: Number(task.snoozeCount) || 0,
    snoozeHistory: Array.isArray(task.snoozeHistory) ? task.snoozeHistory : []
  };
}
export function saveTasks(tasks) {
  try {
    const previous = localStorage.getItem(STORAGE_KEY);
    if (previous) localStorage.setItem(BACKUP_KEY, previous);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error("Saving failed:", error);
    return false;
  }
}
