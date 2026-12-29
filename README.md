# Exam Seat Finder

Students can check their exam schedule, find their desk on a hall map and download a seat slip. Administrators can assign seats and invigilators can verify slips and record attendance.

Built by Ayush Kumar as an independent project with no institutional affiliation. The app uses fictional campus data and saves changes in your browser.

![Illustration of the sample campus](public/campus.svg)

## Run locally

Use Node.js 22 and npm. Clone the repository, install locked dependencies and start development.

```sh
git clone https://github.com/AyushKumar-FSD/Exam-Seat-Finder.git
cd Exam-Seat-Finder
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). No API keys, account creation, database or environment variables are required. The original static prototype is preserved under [legacy](legacy/).

## Try all three portals

The app opens with the student profile for Aryan Kumar (USN `DEMO-CS001`). The top-right portal menu switches between the three demo roles. Choose **Find a profile** to search by name, USN or staff ID. Select your initials for settings, help, dark mode or logout.

1. **Student** — Open the next exam, view the highlighted desk, follow the campus guide and save a PDF. Select **Seat slip** on the overview or open any entry in **My exams** for its QR code, reference and calendar file.
2. **Invigilator** — Choose the first sample invigilator and the same exam. In **Verify slip**, paste the reference, upload a QR image or use the camera. Check the student ID, then open **Attendance** to see the roster and mark students present or absent.
3. **Admin** — Open **Seating** and choose **Close a hall**. Review the number of moved students, resolve any remaining conflicts and publish. Switch back to the student to see the revised seat and notification. Previous references for moved seats expire.
4. **Create an exam** — Select **Exams → New session**. Filter by department or semester, select a paper and assign the matching group. Repeat to register other papers at the same time. Select halls and save a draft. Assign staff in **More → Invigilators**, then preview and publish the plan in **Seating**. Open **More → Reports** to export room sheets, duty lists, attendance, department records, unassigned students and door notices.
5. **Admin → Initials → Settings** — Download a JSON backup, restore a validated backup or reset the workspace. Resetting replaces all demo edits with fresh dates relative to today.

The sample workspace contains 500 students, 6 departments, 3 buildings, 15 halls, 48 subjects, 12 sessions and 20 staff. Each student has a different paper in every sample session. Times use the browser's local time zone. Campus directions are an illustrative diagram. The camera requires localhost or HTTPS and browser permission.

## Spreadsheet import

Use [the example file](samples/students.csv) or the template under Admin → Students → Import. CSV and the first sheet of an XLSX workbook are accepted up to 3 MB. Use the six columns in the order shown. The department must already exist. Correct errors in the preview before importing. Importing new students leaves existing exam registrations unchanged.

## Allocation rules

- **Sequential** fills hall desks in order by group.
- **Alternate** prefers larger waiting groups while avoiding matching papers and departments at adjacent desks.
- **Strict** skips any placement with the same subject immediately to the left, right, front or back. The algorithm is greedy and can leave students unassigned even when a different layout would fit. Add another hall, move students, or change the rule and preview again.
- Blocked desks are excluded. Accessible desks are reserved for students who need them. Each student gets one paper per session. Overlapping sessions cannot share students, halls or staff. Manual swaps and bulk plans pass through the same validation.
- Emergency moves retain existing seats in unaffected halls. Publication checks for missing assignments and collisions, then saves the complete plan in one local write.

## Data, testing and offline access

The Next.js and TypeScript app renders entirely in the browser. [lib/model.ts](lib/model.ts) holds validation and seating logic, [lib/seed.ts](lib/seed.ts) supplies fixtures and [lib/files.ts](lib/files.ts) handles QR, ICS, CSV, Excel and PDF output. The interface uses Tailwind CSS, Radix dialogs, Lucide icons, local Inter fonts and original SVG artwork.

```sh
npm test
npm run check
npm run build
npm start
```

The production build exports a static site to `out/`. The optional `npm start` preview uses Python 3 at [127.0.0.1 on port 4173](http://127.0.0.1:4173/). Any static host serving `out/` at the site root works. The production service worker caches the interface and export libraries after the first successful online load. Offline support depends on browser caching. Download a seat slip for an independent copy.

All three portals share one workspace in localStorage. Theme preference is stored separately. Session storage keeps each tab’s demo identity. Port, hostname and browser profile determine which data you see. Clearing site data deletes the workspace. Back up before changing origins or resetting. Keep only fictional records here. The role picker simulates permissions and anyone with local access can read or change the data. There is no remote authentication, cross-device sync, or production privacy guarantee.

[MIT License](LICENSE)
