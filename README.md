<<<<<<< HEAD
# TaskFlow — Complete Frontend To-Do List

A browser-based task manager built with HTML, CSS and vanilla JavaScript ES modules.

## Included features

- Add, edit, complete and delete tasks
- Task descriptions / notes
- Due dates and overdue highlighting
- Low, medium and high priorities
- Categories and comma-separated tags
- Search, status / priority / category / reminder filters
- Newest, oldest, priority, due-date and alphabetical sorting
- Task statistics, completion progress and category chart
- File attachments with extension and size checks, download and remove
- Reminder date/time, browser notifications and 10-minute snooze
- Snooze count and history stored with each task
- Local Storage persistence and recovery backup
- JSON backup and import/merge by task ID
- CSV report export
- Responsive layout and accessible labels / live regions

## Run on Windows

Because this project uses JavaScript ES modules, run it through a local server rather than opening `index.html` directly.

1. Extract the ZIP.
2. Open the extracted `todo-list-complete` folder in VS Code or IntelliJ.
3. Open a terminal in that folder.
4. Run:

   ```powershell
   py -m http.server 5500
   ```

   If `py` is unavailable, try:

   ```powershell
   python -m http.server 5500
   ```

5. Open `http://localhost:5500` in your browser.

Stop the server with `Ctrl + C`.

## Important limitations

- Data is stored in the current browser's Local Storage. It does not sync across devices.
- Attachments are stored as Data URLs in Local Storage. Large files can exhaust browser storage; export backups and avoid storing many large attachments.
- Browser notifications work only while this page is open and the browser permits notifications. Closed-browser or push notifications require a service worker and a push backend.
- The import routine merges tasks by ID. Review imported data before relying on it.
- Client-side file checks are convenience checks, not a security boundary. File extensions and MIME types can be spoofed.
- This is a frontend learning project, not a production-secure cloud task service.
- The UI uses Google Fonts when internet access is available and falls back to system fonts offline.

## Suggested manual verification

1. Add a task with title, notes, due date, priority, category and tags.
2. Refresh the page. Confirm the task remains.
3. Complete and uncomplete the task. Check counts and progress.
4. Search by title, note and tag.
5. Try each status, priority, category and reminder filter.
6. Try all sort options.
7. Edit a task and verify its other properties remain.
8. Delete one task and clear completed tasks.
9. Add an allowed small attachment, download it and remove it.
10. Set a reminder a minute ahead, allow notifications and keep the page open.
11. Snooze a reminder and inspect its updated time.
12. Export JSON, clear test tasks, import the JSON and verify restoration.
13. Export CSV and inspect it in a spreadsheet.
14. Test at mobile, tablet and desktop viewport widths.
15. Open DevTools Console and confirm there are no uncaught errors.

## Project structure

```text
todo-list-complete/
├── index.html
├── style.css
├── README.md
└── js/
    ├── app.js
    ├── constants.js
    ├── storage.js
    └── utils.js
```

## Data privacy

Tasks and attachment contents stay in this browser's Local Storage unless you export them. Do not store passwords, confidential documents or sensitive personal information in this demo.
=======
# todo-list-app
>>>>>>> c30f3fdeb19b94a18f32c43bf1e22c504a1fea45
