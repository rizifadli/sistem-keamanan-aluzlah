# Changelog v7.1.1

## Dashboard percentage tabs
- Combined the Permission Percentage and Violation Percentage filters into one dashboard card with separate tabs.
- Each tab has its own month and year selection; switching tabs preserves the other tab's selected period.
- The displayed percentage updates when the selected month or year changes.
- Kept the Permissions Statistics year filter and both statistics charts unchanged.
- No backend or Google Sheets changes are required for this UI adjustment.

## Deployment notes
- Replace the frontend files from this release in the existing GitHub repository.
- Vercel will deploy the frontend after the changes are pushed to the connected branch.
