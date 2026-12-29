# Exam Seat Finder

[![Build and deploy](https://github.com/AyushKumar-FSD/Exam-Seat-Finder/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/AyushKumar-FSD/Exam-Seat-Finder/actions/workflows/check.yml)

Organize exam seating, find your desk and verify QR slips at the door. The app runs in your browser, including offline after setup.

**[Open the demo](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/)** · [Step-by-step guide](docs/guide.md) · [Sample CSV](samples/students.csv) · [Run locally](#run-locally)

[![Student dashboard showing Aryan’s next exam in hall A-101, seat C04, with upcoming papers and a calendar](docs/student-dashboard.jpg)](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/)

## Quick demo

Switch roles from the top right in one browser. Use **Find a profile** to search by name or ID. The sample campus has 500 students, 20 invigilators, 15 halls and 12 sessions.

1. **Student** — Open **View seat map** as Aryan Kumar (`DEMO-CS001`). Find **C04** in hall **A-101**. Copy the reference from **Overview → Seat slip**.
2. **Invigilator** — Match the date, time and hall. Paste the reference in **Verify slip**, choose **Verify seat**, check Aryan’s ID and mark him **Present**.
3. **Admin** — Open **Seating** for the same session. Click C04, then another desk to see each student. Click blank space, reselect the desk or press **Esc** to clear.

## How it works

### [Admin](docs/guide.md#admin-walkthrough)

1. **Set up the campus** with departments, subjects, staff, buildings and halls. Add students individually or import [CSV](samples/students.csv) or XLSX files up to 3 MB.
2. In **Exams → New session**, set the date, time and duration. Assign papers by student or group, select halls and save a draft. Assign duties under **More → Invigilators**. The app flags scheduling clashes.
3. **Compare plans** for capacity, unassigned students, adjacent students taking the same paper and halls without staff. The planner skips blocked desks and reserves accessible desks for students who need them.

   | Plan | Seating rule |
   | --- | --- |
   | Sequential | Fill suitable desks in order by group. |
   | Alternate | Try to seat students from different papers and departments next to each other. |
   | Strict | Keep students taking the same paper apart horizontally and vertically. This may leave gaps. |

4. **[Adjust seats](docs/guide.md#move-or-swap-a-seat)** by desk, name or student ID (USN). Choose **Move or swap**, then an empty desk to move or an occupied one to swap. Check the names and desks before previewing. For unassigned students, choose **Assign seat**.
5. **Publish the plan** after resolving conflicts and missing seats. Students receive notifications and changed seats get new QR codes. If a [hall closes](docs/guide.md#close-a-hall), relocate affected students, check duties and republish.
6. **Track occupancy and activity**, resolve or reopen issues and [export reports](docs/guide.md#reports-and-issue-resolution). Excel, CSV and PDF exports cover students, seating, attendance, door notices, duties, department summaries and unassigned students.

### [Student](docs/guide.md#student-walkthrough)

- Check the countdown, calendar and upcoming or past exams. Add an exam to your calendar with an `.ics` file.
- Follow campus directions to the hall. Find your desk, entrance and exit on the seat map.
- Show your latest slip and student ID. Save the QR as a PNG or download the printable PDF.

### [Invigilator](docs/guide.md#invigilator-walkthrough)

- Check duties and hall layouts. Scan a QR, upload its image or enter the reference. Verification checks the latest slip against the assigned hall and session.
- Check ID, then mark **Present** or **Absent**. **Pending** clears a mark. Search, filter or export attendance and report incidents through **Help & support**.

## Offline use and data

> **Use fictional records only.** Anyone can switch roles. Records stay in this browser’s `localStorage`. Each tab keeps its profile in `sessionStorage`. Devices do not sync.

- **Account menu** — Select your initials to switch themes, read FAQs, report issues or log out. Check the bell for updates. Before disconnecting, wait for **Ready for offline use** in **Settings**.
- **Backups** — Use **Admin → initials → Settings → Back up data** before restoring, resetting or clearing site data. Restoring a JSON backup replaces the destination workspace.
- **[How do I scan between a phone and laptop?](docs/guide.md#qr-scanning-with-a-phone-and-laptop)** Show the PNG on your phone and scan with the original laptop browser. To scan with your phone, restore the laptop backup there first. Allow camera access on HTTPS or localhost.

## Run locally

Use Node.js 22 and npm. No database or API keys are required.

```sh
git clone https://github.com/AyushKumar-FSD/Exam-Seat-Finder.git
cd Exam-Seat-Finder
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Built with Next.js, React, TypeScript and Tailwind CSS. [Explore the code](docs/guide.md#where-to-find-the-code).

| Command | Purpose |
| --- | --- |
| `npm test` | Test seating rules, scheduling, imports and saved data |
| `npm run check` | Check TypeScript |
| `npm run build` | Export the site and offline assets to `out/` |
| `npm start` | Serve the build at [127.0.0.1:4173](http://127.0.0.1:4173/) with Python 3 |
| `npm run test:live` | [Check navigation, seat changes, QR scanning and offline use](docs/guide.md#test-and-deploy) in Chromium |

## GitHub Pages

[GitHub Actions](.github/workflows/check.yml) checks pushes and pull requests. Successful builds on `main` deploy to [GitHub Pages](https://ayushkumar-fsd.github.io/Exam-Seat-Finder/) and run the browser tests. For a fork, choose **Settings → Pages → Source → GitHub Actions** and run the **Exam Seat Finder** workflow.

[Three-student walkthrough](docs/guide.md#admin-walkthrough) · [Troubleshooting](docs/guide.md#troubleshooting) · [Original prototype](legacy/) · [MIT License](LICENSE)

Built by [Ayush Kumar](https://github.com/AyushKumar-FSD) with a fictional campus.
