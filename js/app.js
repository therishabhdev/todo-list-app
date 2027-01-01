import { $, todayISO, escapeHTML, makeId, formatDate, downloadBlob, toast, fileToDataURL } from "./utils.js";
import { loadTasks, saveTasks, normalizeTask } from "./storage.js";
import { MAX_FILES, MAX_FILE_BYTES, ALLOWED_EXTENSIONS, PRIORITY_WEIGHT, BACKUP_VERSION } from "./constants.js";

let tasks = loadTasks();
let editingId = null;
let toastTimer = null;
const form = $("#task-form");

function persistAndRender() {
  if (!saveTasks(tasks)) toast("Storage limit reached. Remove large attachments or export a backup.");
  render();
}
function isOverdue(task) { return !task.completed && task.dueDate && task.dueDate < todayISO(); }
function reminderStatus(task) {
  if (!task.reminderAt) return "none";
  if (task.completed) return "completed";
  const time = new Date(task.reminderAt).getTime();
  if (time > Date.now()) return "upcoming";
  return Date.now() - time <= 24*60*60*1000 ? "due" : "missed";
}
function filteredTasks() {
  const q = $("#search-input").value.trim().toLowerCase();
  const status = $("#filter-status").value, priority = $("#filter-priority").value;
  const category = $("#filter-category").value, reminder = $("#filter-reminder").value;
  const sort = $("#sort-select").value;
  const result = tasks.filter(t => {
    const haystack = [t.title,t.description,t.category,...t.tags].join(" ").toLowerCase();
    return (!q || haystack.includes(q))
      && (status === "all" || (status === "completed" ? t.completed : !t.completed))
      && (priority === "all" || t.priority === priority)
      && (category === "all" || t.category === category)
      && (reminder === "all" || reminderStatus(t) === reminder);
  });
  const copy = [...result];
  copy.sort((a,b) => {
    if (sort === "oldest") return a.createdAt-b.createdAt;
    if (sort === "priority") return PRIORITY_WEIGHT[b.priority]-PRIORITY_WEIGHT[a.priority] || b.createdAt-a.createdAt;
    if (sort === "due") return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
    if (sort === "alphabetical") return a.title.localeCompare(b.title);
    return b.createdAt-a.createdAt;
  });
  return copy;
}
function renderTask(task) {
  const card = document.createElement("article");
  card.className = `task-card${task.completed ? " is-completed" : ""}`;
  card.dataset.id = task.id;
  const check = document.createElement("input");
  check.type = "checkbox"; check.className = "task-check"; check.checked = task.completed;
  check.setAttribute("aria-label", `Mark ${task.title} ${task.completed ? "active" : "completed"}`);
  check.addEventListener("change", () => { task.completed = check.checked; task.updatedAt = Date.now(); persistAndRender(); });
  const content = document.createElement("div");
  const title = document.createElement("div"); title.className = "task-title"; title.textContent = task.title;
  content.append(title);
  if (task.description) { const desc = document.createElement("p"); desc.className = "task-description"; desc.textContent = task.description; content.append(desc); }
  const meta = document.createElement("div"); meta.className = "task-meta";
  const pill = (text, cls="") => { const el=document.createElement("span"); el.className=`pill ${cls}`; el.textContent=text; meta.append(el); };
  pill(task.priority, `priority-${task.priority}`); pill(task.category);
  if (task.dueDate) pill(`${isOverdue(task) ? "Overdue · " : "Due · "}${formatDate(task.dueDate)}`, isOverdue(task) ? "overdue" : "");
  if (task.reminderAt) pill(`Reminder · ${new Date(task.reminderAt).toLocaleString()}`);
  task.tags.forEach(tag => pill(`#${tag}`));
  if (task.attachments.length) pill(`${task.attachments.length} attachment(s)`);
  content.append(meta);
  if (task.attachments.length) {
    const list = document.createElement("div"); list.className = "attachment-list";
    task.attachments.forEach((file,index) => {
      const chip = document.createElement("span"); chip.className="attachment-chip"; chip.textContent=file.name;
      const actions = document.createElement("span"); actions.className="attachment-actions";
      const download = document.createElement("button"); download.type="button"; download.textContent="Download";
      download.addEventListener("click", () => {
        const a=document.createElement("a"); a.href=file.dataUrl; a.download=file.name; a.click();
      });
      const remove = document.createElement("button"); remove.type="button"; remove.textContent="Remove";
      remove.addEventListener("click", () => { task.attachments.splice(index,1); persistAndRender(); });
      actions.append(download,remove); chip.append(actions); list.append(chip);
    });
    content.append(list);
  }
  const actions = document.createElement("div"); actions.className="task-actions";
  const edit = document.createElement("button"); edit.className="icon-button"; edit.type="button"; edit.textContent="Edit"; edit.setAttribute("aria-label",`Edit ${task.title}`);
  edit.addEventListener("click",()=>startEdit(task.id));
  const del = document.createElement("button"); del.className="icon-button"; del.type="button"; del.textContent="Delete"; del.setAttribute("aria-label",`Delete ${task.title}`);
  del.addEventListener("click",()=>{ if(confirm(`Delete "${task.title}"?`)){tasks=tasks.filter(t=>t.id!==task.id); if(editingId===task.id) resetForm(); persistAndRender();} });
  actions.append(edit,del); card.append(check,content,actions);
  return card;
}
function render() {
  const total=tasks.length, completed=tasks.filter(t=>t.completed).length, active=total-completed;
  const overdue=tasks.filter(isOverdue).length, percent=total ? Math.round(completed/total*100) : 0;
  $("#total-count").textContent=total; $("#completed-count").textContent=completed; $("#active-count").textContent=active; $("#overdue-count").textContent=overdue;
  $("#progress-percent").textContent=`${percent}%`; $("#progress-label").textContent=`${completed} of ${total} tasks completed`;
  $("#progress-fill").style.width=`${percent}%`;
  $("#high-count").textContent=tasks.filter(t=>t.priority==="high"&&!t.completed).length;
  $("#due-today-count").textContent=tasks.filter(t=>t.dueDate===todayISO()&&!t.completed).length;
  $("#reminder-count").textContent=tasks.filter(t=>t.reminderAt).length;
  $("#attachment-count").textContent=tasks.reduce((n,t)=>n+t.attachments.length,0);
  const list=$("#task-list"); list.replaceChildren();
  const visible=filteredTasks(); visible.forEach(t=>list.append(renderTask(t)));
  $("#visible-count").textContent=`${visible.length} shown`;
  $("#empty-state").classList.toggle("hidden",visible.length>0);
  $("#clear-completed-btn").disabled=completed===0;
  renderCategoryChart(); renderReminders();
}
function renderCategoryChart() {
  const categories=["Study","Work","Personal","Shopping","Other"];
  const counts=categories.map(c=>[c,tasks.filter(t=>t.category===c).length]);
  const max=Math.max(1,...counts.map(x=>x[1]));
  const chart=$("#category-chart"); chart.replaceChildren();
  counts.forEach(([name,count])=>{
    const row=document.createElement("div"); row.className="chart-row";
    const label=document.createElement("span"); label.textContent=name;
    const track=document.createElement("div"); track.className="chart-track";
    const bar=document.createElement("div"); bar.className="chart-bar"; bar.style.width=`${count/max*100}%`; track.append(bar);
    const number=document.createElement("strong"); number.textContent=count;
    row.append(label,track,number); chart.append(row);
  });
}
function renderReminders() {
  const container=$("#reminder-list"); container.replaceChildren();
  const upcoming=tasks.filter(t=>t.reminderAt&&!t.completed).sort((a,b)=>a.reminderAt.localeCompare(b.reminderAt)).slice(0,5);
  if(!upcoming.length){const p=document.createElement("p");p.className="muted small";p.textContent="No upcoming reminders.";container.append(p);return;}
  upcoming.forEach(t=>{
    const item=document.createElement("div");item.className="reminder-item";
    const title=document.createElement("strong");title.textContent=t.title;
    const when=document.createElement("span");when.textContent=new Date(t.reminderAt).toLocaleString();
    const snooze=document.createElement("button");snooze.className="text-button";snooze.type="button";snooze.textContent="Snooze 10 min";
    snooze.addEventListener("click",()=>{const old=t.reminderAt;t.reminderAt=new Date(Date.now()+10*60000).toISOString().slice(0,16);t.notifiedFor="";t.snoozeCount++;t.snoozeHistory.push({from:old,to:t.reminderAt,at:new Date().toISOString()});persistAndRender();});
    item.append(title,when,snooze);container.append(item);
  });
}
function resetForm() {
  form.reset(); editingId=null; $("#task-id").value=""; $("#form-title").textContent="Add a task";
  $("#submit-task-btn").textContent="Add task"; $("#cancel-edit-btn").classList.add("hidden");
  $("#existing-attachments").replaceChildren(); $("#form-message").textContent="";
}
function startEdit(id) {
  const t=tasks.find(x=>x.id===id); if(!t)return;
  editingId=id; $("#task-title").value=t.title; $("#task-description").value=t.description;
  $("#task-due").value=t.dueDate; $("#task-priority").value=t.priority; $("#task-category").value=t.category;
  $("#task-tags").value=t.tags.join(","); $("#reminder-date").value=t.reminderAt ? t.reminderAt.slice(0,10) : "";
  $("#reminder-time").value=t.reminderAt ? t.reminderAt.slice(11,16) : "";
  $("#task-files").value=""; $("#form-title").textContent="Edit task"; $("#submit-task-btn").textContent="Save changes";
  $("#cancel-edit-btn").classList.remove("hidden");
  const existing=$("#existing-attachments"); existing.replaceChildren();
  t.attachments.forEach(f=>{const chip=document.createElement("span");chip.className="attachment-chip";chip.textContent=`Existing: ${f.name}`;existing.append(chip);});
  $("#task-form-panel").scrollIntoView({behavior:"smooth",block:"start"});
}
form.addEventListener("submit",async event=>{
  event.preventDefault();
  const title=$("#task-title").value.trim();
  if(!title){$("#form-message").textContent="Please enter a task title.";return;}
  const selected=[...$("#task-files").files];
  if(selected.length>MAX_FILES){$("#form-message").textContent=`Choose no more than ${MAX_FILES} new files.`;return;}
  for(const f of selected){
    const ext=f.name.split(".").pop().toLowerCase();
    if(!ALLOWED_EXTENSIONS.includes(ext)){$("#form-message").textContent=`File type not allowed: ${f.name}`;return;}
    if(f.size>MAX_FILE_BYTES){$("#form-message").textContent=`File exceeds 5 MB: ${f.name}`;return;}
  }
  const dueDate=$("#task-due").value;
  const rd=$("#reminder-date").value, rt=$("#reminder-time").value;
  if(Boolean(rd)!==Boolean(rt)){$("#form-message").textContent="Select both reminder date and time, or leave both empty.";return;}
  const reminderAt=rd&&rt?`${rd}T${rt}`:"";
  const old=editingId ? tasks.find(t=>t.id===editingId) : null;
  const message=$("#form-message"); message.textContent="Processing...";
  try{
    const newFiles=await Promise.all(selected.map(fileToDataURL));
    const task={
      id:old?.id||makeId(),title,description:$("#task-description").value.trim(),
      completed:old?.completed||false,createdAt:old?.createdAt||Date.now(),updatedAt:Date.now(),
      dueDate,priority:$("#task-priority").value,category:$("#task-category").value,
      tags:[...new Set($("#task-tags").value.split(",").map(x=>x.trim()).filter(Boolean))].slice(0,20),
      attachments:[...(old?.attachments||[]),...newFiles],reminderAt,
      notifiedFor:old?.reminderAt===reminderAt?(old.notifiedFor||""):"",
      snoozeCount:old?.snoozeCount||0,snoozeHistory:old?.snoozeHistory||[]
    };
    if(old) tasks=tasks.map(t=>t.id===old.id?task:t); else tasks.unshift(task);
    resetForm(); persistAndRender(); toast(old?"Task updated":"Task added");
  }catch(error){message.textContent=error.message;}
});
$("#cancel-edit-btn").addEventListener("click",resetForm);
["search-input","filter-status","filter-priority","filter-category","filter-reminder","sort-select"].forEach(id=>{
  $(`#${id}`).addEventListener(id==="search-input"?"input":"change",render);
});
$("#clear-completed-btn").addEventListener("click",()=>{
  const count=tasks.filter(t=>t.completed).length;
  if(count&&confirm(`Delete ${count} completed task(s)?`)){tasks=tasks.filter(t=>!t.completed);persistAndRender();toast("Completed tasks cleared");}
});
$("#clear-filters-btn").addEventListener("click",()=>{
  $("#search-input").value="";$("#filter-status").value="all";$("#filter-priority").value="all";$("#filter-category").value="all";$("#filter-reminder").value="all";$("#sort-select").value="newest";render();
});
function exportJSON(){
  const backup={appName:"TaskFlow",backupVersion:BACKUP_VERSION,exportedAt:new Date().toISOString(),totalTasks:tasks.length,tasks};
  downloadBlob(new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}),`taskflow-backup-${todayISO()}.json`);
  toast("JSON backup downloaded");
}
$("#export-json-btn").addEventListener("click",exportJSON);
$("#export-json-side-btn").addEventListener("click",exportJSON);
$("#import-json-input").addEventListener("change",async event=>{
  const file=event.target.files[0]; if(!file)return;
  try{
    const data=JSON.parse(await file.text()); const incoming=Array.isArray(data)?data:data.tasks;
    if(!Array.isArray(incoming))throw new Error("Backup must contain a tasks array.");
    if(incoming.length>10000)throw new Error("Backup contains too many tasks.");
    const clean=incoming.map(raw=>{
      if(!raw||typeof raw!=="object"||typeof (raw.title||raw.text)!=="string")throw new Error("Invalid task record.");
      const t=normalizeTask(raw);
      if(!["low","medium","high"].includes(t.priority))throw new Error("Invalid priority value.");
      return t;
    });
    const byId=new Map(tasks.map(t=>[t.id,t]));
    clean.forEach(t=>byId.set(t.id,t));
    tasks=[...byId.values()];persistAndRender();toast(`${clean.length} task(s) imported`);
  }catch(error){alert(`Import failed: ${error.message}`);}
  finally{event.target.value="";}
});
function csvCell(value){
  let s=String(value??"");
  if(/^[=+\-@]/.test(s))s="'"+s;
  return `"${s.replace(/"/g,'""')}"`;
}
$("#export-csv-btn").addEventListener("click",()=>{
  const headers=["id","title","description","completed","createdAt","dueDate","priority","category","tags","reminderAt","attachmentNames","snoozeCount"];
  const rows=[headers,...tasks.map(t=>[t.id,t.title,t.description,t.completed,t.createdAt,t.dueDate,t.priority,t.category,t.tags.join("|"),t.reminderAt,t.attachments.map(a=>a.name).join("|"),t.snoozeCount])];
  const csv=rows.map(row=>row.map(csvCell).join(",")).join("\r\n");
  downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),`taskflow-report-${todayISO()}.csv`);
  toast("CSV report downloaded");
});
$("#notify-btn").addEventListener("click",async()=>{
  if(!("Notification" in window)){toast("Notifications are not supported in this browser");return;}
  const permission=await Notification.requestPermission();
  toast(permission==="granted"?"Notifications enabled":`Notification permission: ${permission}`);
});
function checkReminders(){
  if(!("Notification" in window)||Notification.permission!=="granted")return;
  const now=Date.now();
  tasks.forEach(t=>{
    if(t.completed||!t.reminderAt||t.notifiedFor===t.reminderAt)return;
    const time=new Date(t.reminderAt).getTime();
    if(time<=now&&now-time<24*60*60*1000){
      new Notification("TaskFlow reminder",{body:t.title});
      t.notifiedFor=t.reminderAt;
      saveTasks(tasks);
    }
  });
}
$("#today-label").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
render();
checkReminders();
setInterval(checkReminders,15000);
