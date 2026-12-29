# Exam Seat Finder

[![Build and deploy](https://github.com/AyushKumar-FSD/Exam-Seat-Finder/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/AyushKumar-FSD/Exam-Seat-Finder/actions/workflows/check.yml)

Find your desk on a hall map, download a QR seat slip and check your exam schedule. Switch portals to plan seating, handle a hall closure or verify a student at the door.

**[Open the live demo](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/)** · **[Implementation and demonstration guide](docs/guide.md)** · [Run locally](#run-locally) · [Sample CSV](samples/students.csv)

[![Student dashboard showing Aryan’s next exam in hall A-101, seat C04, with upcoming papers and a calendar](docs/student-dashboard.jpg)](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/)

## Try all three portals

For a complete walkthrough, [create a three-student exam](docs/guide.md#admin-walkthrough), [find a desk](docs/guide.md#student-walkthrough) and [verify a slip](docs/guide.md#invigilator-walkthrough).

The demo opens as **Aryan Kumar** (`DEMO-CS001`). Use the portal menu in the top right to change roles. Stay in the same browser profile so all three portals see the same records.

| Portal | Try this on a fresh demo |
| --- | --- |
| **Student** | Open **View seat map** for Data Structures & Algorithms. Find **C04** in hall **A-101**. Return to **Overview**, open **Seat slip** and copy the reference beside the QR code. |
| **Invigilator** | Switch to **Invigilator** and open **Verify slip**. Select the same date and time, paste the reference and choose **Verify seat**. Check that Aryan and C04 appear together. |
| **Admin** | Under **Seating**, select the same session and choose **Close a hall**. Select A-101, preview the changes and resolve any conflicts before publishing. Switch back to **Student** to see the new seat. The old slip expires. |

Use **Find a profile** to look up another student or invigilator by name or ID. The sample campus includes 500 students, 20 invigilators, 15 halls and 12 sessions. Dates are relative to the day the demo starts.

**[How can I demonstrate QR scanning with a phone and laptop if their local storage is different?](docs/guide.md#qr-scanning-with-a-phone-and-laptop)**

The simplest setup is to generate and scan the slip on the laptop. The phone only needs to display the saved QR image. The guide also explains how to use the phone as the scanner.

## Planning an exam

1. **Import students** under **Admin → Students → Import**. Use the [sample CSV](samples/students.csv) or the first sheet of an XLSX workbook up to 3 MB. Keep the six columns in order and use existing departments. Review validation errors before importing.
2. **Create a session** under **Exams → New session**. Assign one paper per student, select halls and save a draft. Assign hall duties under **More → Invigilators**.
3. **Preview the plan** under **Seating**. The app checks for blocked desks, missing assignments and clashes involving students, rooms or staff. Accessible desks are reserved for students who need easier access or extra space.
4. **Publish and export**. Students can download PDF slips, add exams to their calendars and follow campus directions. Invigilators can scan a QR code, upload an image or enter a reference, then record attendance. Admins can export rosters and door notices from **More → Reports**.

<details>
<summary>How the three seating rules work</summary>

- **Sequential** fills desks in hall order, one group at a time.
- **Alternate** prioritizes larger groups and tries to separate neighbouring students by paper and department.
- **Strict** prevents students taking the same paper from sitting directly beside, in front of or behind each other. It places one student at a time, so some students may remain unassigned even when another arrangement would fit. Try a manual move or add a hall and preview again.

When a hall closes, students in unaffected halls keep their seats and slip references. See the [allocation logic](lib/model.ts) and [tests](tests/seatfinder.test.ts).

</details>

## Where the data lives

> **Use fictional records only.** This is a browser demo. The portal switcher simulates roles, and anyone with access to the workspace can view or change its data.

The app stores records in `localStorage`. Each tab keeps its selected profile in `sessionStorage`. The live site and a local development server have separate workspaces. Changes stay in that browser profile and do not sync across devices.

- **Keep your edits** with **Admin → account menu → Settings → Back up data**. Use **Restore backup** to load a saved JSON file. Clearing site data or choosing **Reset demo data** removes local edits.
- **Prepare for offline use** by opening the deployed app online first. Under your initials → **Settings**, wait for **Ready for offline use**. Save the QR image for scanning or download the PDF for printing. Camera scanning requires HTTPS or localhost and camera permission.

## Run locally

Use Node.js 22 and npm. The demo runs without a database or API keys.

```sh
git clone https://github.com/AyushKumar-FSD/Exam-Seat-Finder.git
cd Exam-Seat-Finder
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The app uses Next.js, React, TypeScript and Tailwind CSS. Start with the [portal switcher](app/page.tsx), [sample data](lib/seed.ts) or [import and export helpers](lib/files.ts). The [original prototype](legacy/) is archived separately.

| Command | Purpose |
| --- | --- |
| `npm test` | Test seating, schedule conflicts, imports and saved data |
| `npm run test:live` | [Test camera scanning and offline use](docs/guide.md#test-and-deploy) on the deployed site with Chromium |
| `npm run check` | Check TypeScript types |
| `npm run build` | Export the site to `out/` and prepare the offline cache |
| `npm start` | Serve the build at [127.0.0.1:4173](http://127.0.0.1:4173/) using Python 3 |

## GitHub Pages

The [GitHub Actions workflow](.github/workflows/check.yml) runs tests, type checks and a production build on pushes and pull requests. Successful builds on `main` publish `out/` to [GitHub Pages](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/). The workflow sets `NEXT_PUBLIC_BASE_PATH` from the repository name so scripts, fonts and offline assets load under the project URL.

For a fork, select **Settings → Pages → Build and deployment → Source → GitHub Actions** and run the **Exam Seat Finder** workflow on `main`.

---

Built by [Ayush Kumar](https://github.com/AyushKumar-FSD) as an independent project with a fictional campus. [MIT License](LICENSE)
