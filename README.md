# ElimuSmartSystem

ElimuSmartSystem is an offline-first school and business management application for Tanzania.

## Included modules
- Student registration and local student records
- Examination marks entry, subject analysis, Best Ten and Last Ten ranking
- School fees and contributions, payments, balances and payment history
- Lesson plan creation and printing
- Timetable period entry with teacher, class and room collision checks
- Teacher teaching-load summary
- Loan principal, configurable percentage interest, repayment tracking
- Local JSON backup and restore
- PWA shell caching for reopening the application offline after the first successful visit

## Run locally
```bash
npm install
npm run dev
```

## Build and deploy
```bash
npm run build
npx wrangler deploy
```

## Data and offline behaviour
The current milestone stores operational records in the browser's localStorage on the device in use. It does not require an internet connection after the application has been loaded and cached once. Use Backup/Restore to move data between devices. Data does not automatically synchronize between computers. Do not clear browser site data before exporting a backup.

The existing Cloudflare Worker name, URL, and Hyperdrive binding are intentionally retained to keep the current hosting endpoint and infrastructure. The Neon database is not dropped or modified by this frontend milestone.

## Important
This milestone is an offline-capable application foundation. Authentication, multi-school tenancy, audited server-side storage, SMS, and synchronization are separate production milestones and are not represented as completed.
