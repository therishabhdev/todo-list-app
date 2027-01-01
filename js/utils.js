export const $ = (selector) => document.querySelector(selector);
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
export const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const makeId = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
export const formatDate = (iso) => iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}) : "";
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
export const toast = (message) => {
  const el = $("#toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
};
export const fileToDataURL = file => new Promise((resolve,reject) => {
  const reader = new FileReader(); reader.onload = () => resolve({name:file.name,type:file.type,size:file.size,dataUrl:reader.result});
  reader.onerror = () => reject(new Error(`Could not read ${file.name}`)); reader.readAsDataURL(file);
});
