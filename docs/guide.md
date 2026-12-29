# Exam Seat Finder

**Implementation and demonstration guide**

[Open the live website](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/) · [Project overview](../README.md) · [Sample students](../samples/students.csv)

Use this guide to run an exam from start to finish. If you only have a few minutes, start with the ready-made example. For a full presentation, create the three-student exam and follow it through all three portals.

| I want to… | Go to |
| --- | --- |
| Show a working slip immediately | [Quick demonstration](#quick-demonstration) |
| Create an exam, assign students and choose a hall | [Admin walkthrough](#admin-walkthrough) |
| Find a desk, print a slip or add a calendar event | [Student walkthrough](#student-walkthrough) |
| Scan a slip, check ID and record attendance | [Invigilator walkthrough](#invigilator-walkthrough) |
| Scan a QR code between two devices | [Phone and laptop demo](#qr-scanning-with-a-phone-and-laptop) |
| Change a seat, close a hall or export reports | [Managing exam day](#managing-exam-day) |
| Use notifications, help, backups and offline access | [Shared tools](#shared-tools) |
| Install, understand, test or deploy the code | [Implementation](#implementation) |
| Solve a problem during the demo | [Troubleshooting](#troubleshooting) |

## Before you start

- For the walkthrough, use **one browser profile and the same website address** so the three portals share one workspace. For a camera demonstration, follow the [phone and laptop setup](#qr-scanning-with-a-phone-and-laptop).
- Use fictional data. Anyone using the workspace can switch roles. There are no passwords or real institutional accounts.
- The menu showing **Student**, **Admin** or **Invigilator** changes roles. **Find a profile** lets you choose an individual student or invigilator. The initials at the top right open the account menu.
- A **session** is one exam time slot. It can include several subjects, also called **papers**. A **USN** is the student's unique ID. A **hall** is a room. **C04** means row C, column 4.
- Times follow the device's local clock. Sample dates are set when the workspace is first created. On an older workspace use **My exams → All** or [back up your edits](#backups-and-reset) before starting fresh.

## Quick demonstration

![Aryan’s student dashboard, with the next exam, seat, upcoming papers and calendar](student-dashboard.jpg)

1. Open the [website](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/) as **Aryan Kumar** (`DEMO-CS001`). On a fresh workspace the next paper is **Data Structures & Algorithms** (`CS501`).
2. Select **View seat map**. Point out **Aryabhata Block → A-101 → C04**. Tap the information icon beside **Accessible** to explain the reserved desks.
3. Go back to **Overview → Seat slip**. Note the date and start time. Copy the complete reference beside the QR code.
4. Close the slip. Switch to **Invigilator**. The first sample invigilator is **Dr. Arjun Rao** (`INV101`). Check that the heading says **Hall A-101** and select the matching date and time.
5. Open **Verify slip**, paste the reference into **Verification reference** and press **Verify seat**. You should see **Matches this session and hall**, Aryan's name, USN, paper and seat.
6. Compare the ID, then choose **Present**. Open **Attendance** and search for `DEMO-CS001`. The row now shows **Present**. Select **Pending** to undo the demonstration mark.
7. Switch to **Admin → More → Reports**. Select the same exam and choose **Attendance**. Filter by room to show the record the invigilator just updated.

## Admin walkthrough

This example creates a new session for **three students, two papers and one hall**. It uses the provided CSV so you can repeat the steps with predictable results.

### 1. Check the campus and student list

Switch to **Admin**. The **Overview** shows students, halls, assigned and unassigned counts, occupancy, upcoming sessions, open issues and recent activity. The date menu chooses the session for the seating figures.

1. Save the [sample CSV](../samples/students.csv) using GitHub's **Download raw file** button.
2. Open **Students → Import → Choose file**. Select `students.csv`. Check for **3 rows · 0 errors** and select **Import 3 students**. If they already exist, use the existing records.
3. Search for `DEMO00`. Check that the three students below appear. Importing adds them to the directory. You will register them for a specific paper in step 2.

| USN | Student | Department | Accessible desk | Paper to assign |
| --- | --- | --- | --- | --- |
| `DEMO001` | Ritika Rao | CSE | No | Data Structures & Algorithms (`CS501`) |
| `DEMO002` | Devika Menon | ECE | Yes | Digital Electronics (`EC501`) |
| `DEMO003` | Ved Kumar | ISE | No | Data Structures & Algorithms (`CS501`) |

<details>
<summary>How to add your own students, subjects, buildings, halls and staff</summary>

- **Students → Departments** lets you add a department or remove an unused one. **Add student** needs a full name, unique USN, department, semester (1–12) and section. Tick **Requires accessible seating** where needed and select **Save student**.
- For bulk entry use **Import → Download template**. CSV and the first sheet of an XLSX file are supported up to 3 MB. Keep the columns in the order below. Use existing departments and **Yes** or **No**. Correct errors in the source file and choose it again.

```csv
USN,Name,Department,Semester,Section,Accessible
DEMO004,Meera Das,CSE,5,A,No
```

- Search by name or USN, filter by department, semester and section, and use the page arrows. Select a name to see registrations and open a seating plan. The pencil edits the record. **Deleting a student removes their registrations, seats and attendance across sessions.** Back up first.
- **More → Subjects → Add subject** takes a unique code and name. **More → Invigilators → Add invigilator** takes a staff code and name. Use the pencil to edit a name. Scheduled records cannot be removed while in use.
- **More → Halls → Buildings** manages buildings. Use **Add hall** to enter a hall ID, building, floor (0 means ground floor), rows and columns. A hall can have up to 20 rows and 20 columns. Select each desk to cycle through standard, accessible and blocked, then choose **Save hall**.
- Set dimensions before marking desks. Resizing clears markings. Use the building filter and **Edit floor plan** to review a room. Once seats are assigned, location and dimensions are locked. Move students before marking their desks unavailable.
- Use uppercase letters, digits and hyphens for IDs. Start with a letter or digit and keep IDs within 30 characters. Staff and student IDs must be distinct.

</details>

### 2. Create the exam and register students

1. Open **Exams → New session**. Pick an unused date, for example 30 days from today. Enter **10:00 AM** and **90** minutes. The session finishes at **11:30 AM**. Durations must be 15–480 minutes and finish on the same day.
2. Under **Register students by paper**, leave the department and semester filters open to everyone. Search for `DEMO001`. Choose **Data Structures & Algorithms**. Confirm that the button says **Assign 1**, then press it.
3. Replace the search with `DEMO002`, choose **Digital Electronics**, and press **Assign 1**. Repeat for `DEMO003` with **Data Structures & Algorithms**.
4. Clear the search and expand **3 registered**. Check each student's paper. Under **Select halls**, tick **A-101** and choose **Save draft**.
5. Return to **Exams → Drafts**. Find the date and time you entered. Check that the session card lists **3 students** and **1 hall**.

**For a whole class**, filter by department and semester, choose a subject and press **Assign** with the matching count. You can also expand the registration list and tick individual names. **Remove matches** unregisters the entire filtered group. Assigning a different subject to the same student replaces that student's paper in this session.

You can select multiple halls. Check the usable desk count and make sure the rooms have enough of each desk type. An overlapping session cannot use the same student, hall or invigilator. Back-to-back sessions are allowed.

### 3. Assign the invigilator

1. Go to **More → Invigilators → Assign hall duties**.
2. Choose the new **draft** by date and time, then **Hall A-101**.
3. Choose **Dr. Arjun Rao**. Changes save immediately. Check that every hall is covered. For a second hall choose a different invigilator.
4. To correct a duty, choose a replacement or **Unassigned**. The newly assigned invigilator receives a notification. They can open the roster once the session is published.

### 4. Allocate desks and publish

Open **Exams → Drafts** and select **Allocate seats** on the new session. Alternatively, open **Seating** and select that session. Use **Compare plans** if the comparison is hidden.

| Plan | What it does | When to use it |
| --- | --- | --- |
| Sequential | Fills suitable desks in order by group | A simple ordered layout |
| Alternate | Tries to separate papers and departments | Mixed groups where some adjacent pairs are acceptable |
| Strict | Keeps identical papers apart directly left, right, front and back | Exams requiring separation, with space for gaps |

1. Compare halls used, empty desks, same-paper pairs and unassigned students. Select **Preview** next to **Strict**.
2. Check **Room layout** for A-101. With the original hall and sample CSV, the expected result is **Devika at A01**, **Ritika at A02** and **Ved at A04**. A01 is accessible. The gap at A03 keeps the two CS501 students apart.
3. Confirm **0 unassigned**, **0 adjacent same-paper pairs** and no uncovered halls. **Save draft** keeps work private to planning. **Discard preview** returns to the last saved plan.
4. Select **Publish plan → Confirm**. Verify the **Published** badge. Students now see their seats and the assigned invigilator can check slips.

If anyone is unassigned, expand the warning to see the USNs. Use **Add another hall**, preview again or [move a student](#move-or-swap-a-seat). Strict placement can leave gaps. A missing invigilator is a warning, so check duties yourself before publishing.

**Draft changes** are available under **Exams → Drafts** using the pencil or bin. Saving a schedule edit clears draft placements. Allocate again. Published sessions use **View seating** for changes. Completed seating plans are read-only.

## Student walkthrough

To follow the new exam, open the portal menu → **Find a profile → Student**. Search for `DEMO001` and choose **Ritika Rao**. Simply choosing **Student** from the menu returns to the first student, Aryan.

1. **Overview** shows the next published exam, countdown, time, block, hall and desk. On the calendar, change the month with the arrows, choose an exam day, then select the start time. **Clear** removes the date selection.
2. **My exams** lists **Upcoming**, **Past** and **All**. Select the paper you created. If you used the example above, check **CS501**, **A-101**, **A02**. Only published sessions with a seat for the selected student appear here.
3. **Seat map** shows the front board, entrance and exit. Find **Your seat**. **Available** desks are empty, **Assigned** desks belong to other students, and **Blocked** desks cannot be used. **Accessible** desks are reserved for students needing easier access or wheelchair space. Hover over or tap the information icon for the explanation. Students cannot move their own seats.
4. **Directions** highlights the building and shows the path from the main gate, floor, hall and desk. This is an illustration of a fictional campus. Use the date menu to change exams.
5. Open the **Seat slip** from Overview or select an exam in **My exams**. Show the QR code and student ID at the entrance. The reference is printed beside the QR. Use **Save QR image** for the scanner or **Download PDF** for a printable slip. The download icon in **My exams** also saves the PDF.
6. **Add to calendar** downloads an `.ics` file. Open it in your calendar app to import the exam. If the location changes, update the calendar entry and download a fresh slip.
7. Check the bell for room changes before leaving. If the information is wrong, send a report from **Help & support**.

**Demo checkpoint** — Save Ritika's QR image now. You will use it in the next step. To show an accessible desk, look up Devika (`DEMO002`) and point out A01 on her seat map.

## Invigilator walkthrough

Use the portal menu → **Find a profile → Invigilator**. Search for `INV101` or **Dr. Arjun Rao**. Switch back to the date and time of the session you created. The first item can be a different exam.

### Check the duty

1. On **Overview**, confirm the hall, building, floor and exam time. The hall map shows the desk layout. **Upcoming duties** opens the roster for another assignment.
2. Check the **Assigned**, **Present**, **Absent** and **Pending** totals. Before marking attendance in the example, expect **3 assigned** and **3 pending**.
3. Select **Verify seat slip** or open **Verify slip** in the navigation.

### Verify a student

Choose one of these methods. All three check the selected session and the invigilator's own hall.

| Method | Steps |
| --- | --- |
| QR image | Select **QR image** and choose the PNG saved by the student. A clear screenshot cropped around the QR also works. The file limit is 10 MB. Use an image file for this control. |
| Camera | Open the student's saved QR on another screen or print the slip. On the invigilator's device select **Start camera** and allow camera access. Keep the whole square in view with a light border and steady lighting. The camera stops when it reads a code. Use **Stop camera** to cancel. |
| Reference | Copy the complete reference printed on the slip, including its prefix. Paste it into **Verification reference** and select **Verify seat**. |

A match shows the **name, USN, paper and desk**. For Ritika, expect `DEMO001 · CS501 · Seat A02`. Compare these details with the student's ID. Scanning alone leaves attendance unchanged.

For **No match**, check the date, time, assigned hall and latest slip. A readable code for another exam or an old seat must fail. For **No QR code found**, crop the picture or use the original PNG.

### QR scanning with a phone and laptop

**How can I demonstrate QR scanning if my phone and laptop have different data in local storage?**

Each browser creates its own workspace in `localStorage`. Even when the student name and desk match, the QR reference can differ. The scanning device needs the same reference as the slip. Choose the setup that fits your demo.

#### Option 1 — Scan with the laptop webcam

This is the easiest setup. You only transfer an image.

1. On the **laptop**, open **Student → My exams**, select the exam and choose **Save QR image**. Note the date, start time and hall.
2. Transfer the saved PNG to your **phone** and open it full screen in the gallery. You can leave the website closed on the phone.
3. Back on the **laptop**, use the same browser profile and switch to the invigilator assigned to that hall. Select the matching session, open **Verify slip → Start camera** and allow camera access.
4. Hold the phone screen up to the webcam with the entire QR code visible.

#### Option 2 — Scan with the phone camera

Use this setup to keep the student portal open on the laptop and the invigilator portal open on the phone.

> **Restoring a backup replaces the phone browser's workspace.** If you want to keep its records, [back them up first](#backups-and-reset). Use fictional data for the demo.

1. On the **laptop**, publish the seats and go to **Admin → initials → Settings → Back up data**. Transfer the downloaded JSON file to your phone.
2. On the **phone**, open the [live site](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/). Go to **Admin → initials → Settings → Restore backup**, select the laptop's JSON file, review the counts and confirm.
3. On the **laptop**, switch to **Student**, open **My exams** and select the exam to display the QR slip.
4. On the **phone**, switch to the assigned invigilator. Check the hall, date and start time. Open **Verify slip → Start camera**, allow camera access and point the phone at the laptop screen.

**Expected result** — Both setups should show **Matches this session and hall**. Compare the name, USN, paper and desk with the student's ID before marking attendance.

The backup is a one-time copy. Attendance stays on the device where you record it. If the laptop admin moves a student after the transfer, preserve any phone edits before restoring a fresh backup and use the student's latest slip.

### Record attendance and incidents

1. After checking ID, select **Present** from the result. Open **Attendance** to review the roster. Search by name, USN or desk and use the status filter.
2. Use **Absent** for a student who did not attend. **Pending** clears a previous mark. Each change saves immediately. With only Ritika marked present the totals are **1 present, 0 absent, 2 pending**.
3. Use **Export** to save the filtered roster as Excel, CSV or PDF. Clear search and filters first for the entire hall.
4. Select **Report an incident** on Overview or open **Help & support**. Include the session, hall, desk and a short description. The admin can review it in **More → Issues**.

## Managing exam day

### Move or swap a seat

1. In **Admin → Seating**, choose a session. Select an occupied desk or use **Student lookup** to search by name or USN. Select another desk to see its occupant. To clear the selection, tap blank space, tap the same desk again, press **Esc** or use **×**.
2. Choose **Move or swap**. To change rooms, switch **Preview hall** now. Choose an empty desk to move the student or an occupied desk to swap seats. Both students must have the right desk type. For an unassigned student, choose **Assign seat** and an empty desk.
3. Check the names and old and new desks. Choose **Preview move**, **Preview swap** or **Preview assignment** to update the preview. **Cancel** leaves it unchanged.
4. Review the changed seat count and warnings. **Discard preview** returns to the saved plan. **Publish plan → Confirm** makes the changes visible to students. Completed sessions are read-only.

Try moving Ritika from A02 to B02 in the example. Open her new slip and compare it with the saved PNG. The old code should fail and the new one should match. Unchanged desks keep their original references.

### Close a hall

1. Open an active seating plan, choose **Close a hall** and select the **Unavailable hall**.
2. Select **Preview reallocation**. The app keeps unaffected students in place and looks for suitable desks in the remaining rooms and free halls.
3. Check missing students, accessibility and same-paper conflicts. Add a hall or move students if needed. Review the new room layout and publish only when every student has a valid desk.
4. Recheck **More → Invigilators**. A displaced duty can follow the first replacement hall. Assign coverage for any additional rooms. Ask moved students to use their latest slips.

### Reports and issue resolution

Open **Admin → More → Reports**, select the session and choose a report. Check any room, department or paper filters before exporting. Both saved drafts and published plans can be inspected. Draft exports are labelled accordingly.

| Report | Use it for |
| --- | --- |
| Seating plan | Student, paper, room and desk assignments |
| Attendance | Status and a signature column for a paper register |
| Door notice | Hall, desk, USN and paper for the entrance |
| Duty roster | Building, hall, invigilator and assigned count |
| Department summary | Student records arranged by department |
| Unassigned | Registered students still waiting for a desk |

Under **More → Issues**, review the reporter, time and message. Fix the underlying problem, then select **Resolve**. **Reopen** reverses the status. Both actions notify the reporter.

## Shared tools

- **Bell** shows updates for the current profile. Use **Mark all read** after reviewing them.
- **Initials → Help & support** contains common questions and **Report an issue**. Enter up to 500 characters and choose **Submit report**. Check **Open** or **Resolved** below the form. Reports stay in the demo workspace.
- **Initials → Settings** shows the profile, theme, approximate storage usage, offline status and record counts. Use **Switch theme**, or choose light or dark mode directly from the account menu.
- **Log out** opens the portal chooser. Your saved records remain. On another tab of the same site you can use a different profile. Save or discard previews before editing elsewhere because a change in another tab refreshes the workspace.

### Backups and reset

In **Admin → initials → Settings**, choose **Back up data** to download a JSON copy before a demonstration, reset or browser change. To transfer the workspace, open **Restore backup** in the destination browser, choose the JSON file (up to 5 MB), check the record counts and confirm. The app validates the data first.

**Restoring replaces the destination workspace.** Back it up first if you need it. **Reset demo data** replaces local changes with a fresh example and recalculates exam dates. Clearing site data also removes local edits. If the workspace cannot load, try **Download stored data** before resetting.

### Offline demonstration

1. Open the [live website](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/) online. Go to **initials → Settings** and wait for **Ready for offline use**. Keep a PDF copy of the slip as a backup.
2. In Chrome or Edge, open the browser's developer tools for this tab. In **Network**, select **Offline** in the throttling menu. Use a normal reload at the same URL.
3. Open **Seat slip** and save the QR image and PDF. Switch to the matching invigilator, verify the PNG and mark the demo student present.
4. Reload again. Open **Attendance** and check the saved status. Return the network menu to **No throttling** when finished.

The service worker stores the app files after the first online visit. Records are saved separately in the browser. A first visit without internet, cleared caches or browser storage restrictions can prevent offline use. Reconnecting does not sync records to a server.

## Implementation

### Set up the project

Install Node.js 22 and npm, then run these commands in a terminal.

```sh
git clone https://github.com/AyushKumar-FSD/Exam-Seat-Finder.git
cd Exam-Seat-Finder
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No hosted database, API keys or environment file are required. The development server is for editing. Use the production build below to test the service worker.

### How a seating plan becomes a verified slip

1. **Load the workspace.** The first visit creates a fictional campus with 500 students, six departments, 15 halls, 20 staff, 48 subjects and 12 exam sessions. Later visits read saved records and validate them. All portal screens run in the browser.
2. **Register students.** A session stores the date, time, duration, selected halls and a mapping from each USN to one paper code. Invigilator duties map a hall to a staff ID.
3. **Allocate desks.** The allocator groups students by paper, department and seating need. It visits desks in order, skips blocked desks and checks accessibility. The selected rule determines which group gets the next desk. Strict checks the four neighbouring positions. This process can leave gaps, so the admin reviews the preview.
4. **Validate and publish.** The app checks registrations, desk numbers, duplicate assignments, accessibility, schedule conflicts and required seats. It saves a validated copy of the workspace. Students receive a local notification when a seat is published or changed.
5. **Generate the slip.** A seat stores its hall, desk number and a randomly generated reference token. The QR contains the reference. Names and seat details come from the workspace. Moving a student creates a new reference. Unchanged placements keep theirs.
6. **Verify and record.** The scanner reads camera frames or a selected image into a browser canvas. The QR decoder extracts the reference. Manual entry uses the same lookup. The app searches only the selected published session and the invigilator's hall. After an ID check, the invigilator records attendance against the student's USN.
7. **Persist changes.** The workspace and theme use `localStorage`. The current role and profile use `sessionStorage` for each tab. Backup files carry the workspace, including seat references. The service worker caches application files separately. A QR match is a check against the local roster, so this demo is unsuitable for real exam authentication.

### Where to find the code

| File | Responsibility |
| --- | --- |
| [app/page.tsx](../app/page.tsx) and [app/shared.tsx](../app/shared.tsx) | Navigation, persistence, notifications, settings, help and recovery |
| [lib/seed.ts](../lib/seed.ts) and [lib/model.ts](../lib/model.ts) | Sample records, validation, seating rules and conflict checks |
| [app/people.tsx](../app/people.tsx) and [app/schedule.tsx](../app/schedule.tsx) | Registers, imports, hall layouts, staff duties and sessions |
| [app/allocate.tsx](../app/allocate.tsx) and [app/admin.tsx](../app/admin.tsx) | Plan comparison, moves, publication, admin overview and reports |
| [app/student.tsx](../app/student.tsx) and [app/map.tsx](../app/map.tsx) | Student calendar, seat slip, directions and shared hall map |
| [app/invigilator.tsx](../app/invigilator.tsx) | Camera, image upload, reference verification and attendance |
| [lib/files.ts](../lib/files.ts) | QR creation, PDF, calendar events and spreadsheet handling |
| [scripts/offline.mjs](../scripts/offline.mjs) and [scripts/worker.js](../scripts/worker.js) | Build the asset list and serve cached files offline |

The interface uses Next.js, React, TypeScript, Tailwind CSS and Radix controls. Zod validates workspace data. The app uses `qrcode` to draw the QR, `jsqr` to read it, jsPDF for PDFs, Papa Parse for CSV and ExcelJS for workbooks.

### Test and deploy

Run these commands in the project folder. Stop the development server first if it is using the same build folder.

```sh
npm test
npm run check
npm run build
npm start
```

- [Unit tests](../tests/seatfinder.test.ts) check seating, imports, schedule rules, data upgrades and references. The type check validates TypeScript. The build exports the site to `out/` and generates `sw.js` with the assets needed offline.
- `npm start` uses Python 3 to serve the export at [127.0.0.1:4173](http://127.0.0.1:4173/). Use the same address before and after disconnecting.
- To run the [browser checks](../tests/live.spec.ts) against the live demo, run `npx playwright install chromium --only-shell` once, then `npm run test:live`. The tests use temporary browser data and a virtual camera. Set `SITE_URL` to the full URL including the trailing slash to test another production build.
- The [GitHub Actions workflow](../.github/workflows/check.yml) installs locked dependencies, runs tests and type checks, then exports the app. On `main` it publishes `out/` and checks tab alignment, seat selection, moves, swaps, QR scanning and offline use on the deployed site. The repository name supplies `NEXT_PUBLIC_BASE_PATH` so assets use the correct subfolder.
- For your own fork, select **Settings → Pages → Build and deployment → Source → GitHub Actions**. Run **Exam Seat Finder** on `main`. Check **build**, **deploy** and **verify** in Actions. Open the Pages link from the deployment and repeat the quick demonstration.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| The example dates or seats differ | Use the intended profile and session. Existing edits persist. Back up before resetting the demo. |
| The draft will not save | Register at least one student and select a hall. Check the end time and overlapping students, halls or staff. |
| A student has no desk despite empty seats | Check the desk type, blocked desks and Strict spacing. Preview another plan or add a suitable hall. |
| A student cannot see an exam | Check their USN, registration, seat and **Published** badge. Choose **All** in My exams. |
| An invigilator sees no roster | Check **More → Invigilators**, the selected account, hall duty and publication status. |
| The camera will not open | Use the live HTTPS site or localhost. Check browser permission and close other camera apps. Try a PNG or the reference instead. |
| The correct-looking QR fails | Match the workspace, session and hall. Use the latest slip. A reset or seat move changes references. |
| Offline reload fails | Reconnect, open the exact Pages URL with its final slash, and wait for the offline status. Check browser storage permissions and available space. Avoid a hard refresh while offline. |
| Changes disappear across devices | Download a JSON backup from the source browser and restore it in the destination after saving any existing work there. |

[Back to the quick demonstration](#quick-demonstration) · [Open Exam Seat Finder](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/)
