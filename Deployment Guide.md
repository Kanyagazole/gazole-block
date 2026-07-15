# Deployment Guide: Gazole Block Digital Office Ecosystem

This guide explains how to deploy the ecosystem using Google Apps Script (GAS).

## Prerequisites
1. A Google Account with access to Google Drive and Google Sheets.
2. Node.js installed on your local machine (if using `clasp` for advanced deployment).

## Option 1: Manual Deployment (Using GAS Editor)

Since GAS natively only supports `.gs` and `.html` files, you must convert the `.css` and `.js` files provided in this repository into `.html` files in the GAS editor.

1. Go to [script.google.com](https://script.google.com/) and click **New Project**.
2. Name the project `Gazole Block Digital Office`.
3. Copy the contents of `Code.gs` into the default `Code.gs` file.
4. For every other file (HTML, CSS, JS):
   - Click the `+` next to Files -> Add **HTML file**.
   - Name it exactly as the folder structure implies, but replace slashes. For example: `HTML/index.html` becomes just `index`.
   - **Crucial Step for CSS/JS:** If adding a CSS or JS file, you MUST wrap the contents in `<style>` or `<script>` tags respectively, because GAS expects HTML.
     - For `CSS/style.css`: Create `style.html` and paste `<style> [CSS CONTENT HERE] </style>`.
     - For `JS/main.js`: Create `main.html` and paste `<script> [JS CONTENT HERE] </script>`.
5. Update `Code.gs` `CONFIG` object with your actual Google Spreadsheet ID.
6. Click **Deploy** -> **New Deployment**.
   - Select type: **Web App**.
   - Execute as: **User accessing the web app**.
   - Who has access: **Anyone within domain** (or Anyone for testing).
7. Click Deploy, authorize the script, and copy the Web App URL.

## Option 2: Automated Deployment (Using Clasp)

If you prefer to maintain the folder structure locally and push to GAS:

1. Install clasp globally: `npm install -g @google/clasp`
2. Login to clasp: `clasp login`
3. Create a `.claspignore` file to exclude unnecessary local files.
4. Initialize a clasp project in this directory: `clasp create --type webapp --title "Gazole Digital Office"`
5. **Note:** Clasp automatically converts local `.html` files to GAS HTML. However, it *does not* automatically wrap `.css` or `.js` in script/style tags if you push them directly. You will need a build step (like Webpack or a custom script) to inline the CSS/JS into the HTML before pushing, OR follow the GAS convention of naming them `.html` locally as described in Option 1.
6. Push code: `clasp push`
7. Deploy: `clasp deploy`

## Database Setup
1. Create a new Google Spreadsheet.
2. Note the ID from the URL: `https://docs.google.com/spreadsheets/d/[THIS_IS_THE_ID]/edit`
3. Paste this ID into `Code.gs` under `CONFIG.SPREADSHEET_ID`.
4. Create a sheet tab named `Users`. Add columns: `Email`, `Role`, `Status`.
5. Add your email, assign role `Admin`, and status `Active`.
