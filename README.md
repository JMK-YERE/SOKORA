# ElimuSmartSystem

ElimuSmartSystem is an offline-first school results and administration workspace for Tanzanian primary schools, secondary schools (O-Level and A-Level), and teacher colleges. It is being developed in the existing SOKORA repository and keeps the existing Cloudflare Workers deployment target.

## Current frontend milestone
- Student register with local browser persistence
- Examination marks entry, subject analysis, class ranking, Best Ten and Last Ten
- Fee and contribution balances
- Lesson plan creation and local export
- Timetable starter generator and teacher load summary
- Loan register with configurable percentage interest and repayment tracking
- JSON backup and restore; CSV result export; print view
- Installable PWA shell with service-worker caching for offline reopening

## Run locally
```bash
npm install
npm run dev
npm run build
```

## Deploy
The existing Cloudflare Worker name and Hyperdrive binding are deliberately retained to avoid changing the current hosting endpoint or touching the existing Neon database. Deploy using the repository's configured Cloudflare workflow after the build is verified.

## Offline and data notes
This is a browser-based offline-first application. Records entered in a browser are saved in that browser's local storage on that device. Use Backup regularly and keep the JSON file somewhere safe. A backup does not automatically synchronize between devices. SMS, remote parent access, multi-device synchronization, production authentication, and full-school timetable optimization require later backend work and internet connectivity.

## Important
The timetable generator currently creates a draft for one class at a time. It does not yet claim a globally collision-free timetable across all classes, teachers, rooms and lab resources. The full constraint solver is a planned next milestone.
