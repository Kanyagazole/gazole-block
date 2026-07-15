/**
 * Gazole Block Digital Office Ecosystem
 * Code.gs - Backend Controller and API for Google Apps Script
 *
 * This file contains the server-side logic, routing, authentication,
 * and CRUD operations for the various modules using Google Sheets as a database.
 */

const CONFIG = {
  // Use PropertiesService to store these in production, fallback to a string for testing
  SPREADSHEET_ID: PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || 'YOUR_SPREADSHEET_ID_HERE',
  ROOT_DRIVE_FOLDER_ID: PropertiesService.getScriptProperties().getProperty('ROOT_DRIVE_FOLDER_ID') || 'YOUR_DRIVE_FOLDER_ID_HERE'
};

/**
 * Entry point for the Web App.
 * Serves the initial SPA shell (index.html).
 * @param {Object} e - Event object passed by Google Apps Script.
 * @returns {HtmlOutput} The evaluated HTML template.
 */
function doGet(e) {
  // Setup database structure if it doesn't exist
  setupDatabase();

  const role = getUserRole();

  if (!role) {
    let template = HtmlService.createTemplateFromFile('HTML_login');
    return template.evaluate()
        .setTitle('Gazole Block Digital Office - Login')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  let template = HtmlService.createTemplateFromFile('HTML_index');
  template.userRole = role;

  return template.evaluate()
      .setTitle('Gazole Block Digital Office')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Utility function to include external HTML/CSS/JS files into the main template.
 * @param {string} filename - The name of the file to include.
 * @returns {string} The raw content of the requested file.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Fetches HTML template content for SPA routing.
 * @param {string} filename - The name of the HTML file to load.
 * @returns {string} The HTML content.
 */
function fetchTemplate(filename) {
  try {
    return HtmlService.createHtmlOutputFromFile(filename).getContent();
  } catch (error) {
    throw new Error("Template not found: " + filename);
  }
}

/**
 * Retrieves the email of the currently active Google user.
 * @returns {string|null} The user's email.
 */
function getUserEmail() {
  try {
    return Session.getActiveUser().getEmail() || null;
  } catch(e) {
    return null;
  }
}

/**
 * Retrieves the role of the currently active Google user.
 * @returns {string|null} The user's role or null if unauthorized.
 */
function getUserRole() {
  const email = getUserEmail();
  if (!email) return null;

  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Users');
    if (!sheet) return null;

    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === email && data[i][2] === 'Active') {
        return data[i][1];
      }
    }

    // Auto-setup first user as Admin if Users sheet is completely empty
    if (data.length <= 1) {
       sheet.appendRow([email, 'Admin', 'Active']);
       return 'Admin';
    }
  } catch (error) {
    console.error("Error fetching user role: " + error.toString());
  }

  return null;
}

/**
 * Initializes required sheets if they do not exist.
 */
function setupDatabase() {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const requiredSheets = {
      'Users': ['Email', 'Role', 'Status'],
      'Employees': ['ID', 'Name', 'Designation', 'Department', 'Phone', 'Email', 'Status', 'Timestamp'],
      'Schemes': ['ID', 'Name', 'Budget', 'Status', 'StartDate', 'EndDate', 'Beneficiaries', 'Timestamp'],
      'Inspections': ['ID', 'Title', 'Location', 'Date', 'Inspector', 'Status', 'Remarks', 'Timestamp'],
      'Complaints': ['ID', 'Complainant', 'Subject', 'Category', 'Status', 'DateFiled', 'Resolution', 'Timestamp'],
      'Meetings': ['ID', 'Title', 'Date', 'Time', 'Location', 'Status', 'Minutes', 'Timestamp'],
      'Letters': ['ID', 'Subject', 'Recipient', 'Date', 'Type', 'Status', 'Link', 'Timestamp'],
      'Tasks': ['ID', 'Name', 'Assignee', 'DueDate', 'Priority', 'Status', 'Timestamp'],
      'Assets': ['ID', 'Name', 'Category', 'Quantity', 'Condition', 'AssignedTo', 'Timestamp'],
      'Vehicles': ['ID', 'VehicleNo', 'Driver', 'Date', 'Distance', 'Purpose', 'Timestamp'],
      'Visitors': ['ID', 'Name', 'Contact', 'Purpose', 'ToMeet', 'Status', 'Timestamp'],
      'FileMovement': ['ID', 'Subject', 'FromDept', 'ToDept', 'DateSent', 'Status', 'Timestamp'],
      'Documents': ['ID', 'Title', 'Category', 'Link', 'UploadedBy', 'Timestamp']
    };

    for (const [sheetName, headers] of Object.entries(requiredSheets)) {
      let sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        sheet.appendRow(headers);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
        sheet.setFrozenRows(1);
      }
    }
  } catch(e) {
    console.error("Setup failed, verify SPREADSHEET_ID. Error: " + e.message);
  }
}

/**
 * Reusable function to fetch records from a given sheet as an array of objects.
 * @param {string} sheetName - The sheet to read from.
 * @returns {Array<Object>} Array of record objects.
 */
function getRecords(sheetName) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  const headers = data[0];
  const records = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let record = {};
    for (let j = 0; j < headers.length; j++) {
      record[headers[j]] = row[j];
    }
    records.push(record);
  }
  return records;
}

/**
 * Reusable function to add a record.
 * @param {string} sheetName - The sheet to write to.
 * @param {string} prefix - The ID prefix (e.g., 'EMP' for Employees).
 * @param {Object} record - The data to insert.
 * @returns {string} The newly generated ID.
 */
function addRecord(sheetName, prefix, record) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(sheetName);

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  // Generate ID
  const lastRow = sheet.getLastRow();
  const newId = prefix + lastRow.toString().padStart(4, '0');

  const rowData = [];
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    if (header === 'ID') rowData.push(newId);
    else if (header === 'Timestamp') rowData.push(new Date().toISOString());
    else if (header === 'Status' && !record['Status']) rowData.push('Active');
    else rowData.push(record[header] || '');
  }

  sheet.appendRow(rowData);
  return newId;
}

/**
 * Reusable function to update a record.
 */
function updateRecord(sheetName, id, record) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) { // Assuming ID is first column
      for (let j = 0; j < headers.length; j++) {
        const header = headers[j];
        if (header !== 'ID' && header !== 'Timestamp' && record[header] !== undefined) {
          sheet.getRange(i + 1, j + 1).setValue(record[header]);
        }
      }
      sheet.getRange(i + 1, headers.indexOf('Timestamp') + 1).setValue(new Date().toISOString());
      return true;
    }
  }
  throw new Error("Record not found.");
}


// --- MODULE SPECIFIC API ENDPOINTS (Called via google.script.run) ---

/**
 * Fetches dashboard summary data based on user role.
 * @returns {string} JSON string containing dashboard statistics.
 */
function getDashboardData() {
  try {
    const role = getUserRole();
    if (!role) throw new Error("Unauthorized");

    const employees = getRecords('Employees');
    const schemes = getRecords('Schemes');
    const complaints = getRecords('Complaints');
    const meetings = getRecords('Meetings');

    const activeSchemesCount = schemes.filter(s => s.Status === 'Active' || s.Status === 'Ongoing').length;
    const pendingComplaintsCount = complaints.filter(c => c.Status === 'Pending' || c.Status === 'Open').length;

    const today = new Date().toISOString().split('T')[0];
    const todayMeetingsCount = meetings.filter(m => {
       try { return new Date(m.Date).toISOString().split('T')[0] === today; } catch(e) { return false; }
    }).length;

    const data = {
      totalEmployees: employees.length,
      activeSchemes: activeSchemesCount,
      pendingComplaints: pendingComplaintsCount,
      todayMeetings: todayMeetingsCount,
      recentActivities: []
    };

    // Simple logic to grab recent items based on timestamp
    let allActivities = [];
    ['Employees', 'Schemes', 'Complaints'].forEach(type => {
        let recs = getRecords(type);
        recs.forEach(r => {
            if(r.Timestamp) {
                allActivities.push({
                   time: new Date(r.Timestamp).getTime(),
                   text: `New ${type.slice(0,-1)} added: ${r.Name || r.Subject || r.Title || r.ID}`
                });
            }
        });
    });

    allActivities.sort((a,b) => b.time - a.time);
    data.recentActivities = allActivities.slice(0, 5).map(a => a.text);

    return JSON.stringify({ success: true, data: data });
  } catch (error) {
    return JSON.stringify({ success: false, error: error.message });
  }
}

// Employees
function apiGetEmployees() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Employees") }); }
function apiSaveEmployee(data) {
  try {
    if(!['Admin', 'BDO'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Employees', 'EMP', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Visitors
function apiGetVisitors() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Visitors") }); }
function apiSaveVisitor(data) {
  try {
    if(!['Admin', 'BDO', 'Operator'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Visitors', 'VST', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// File Movement
function apiGetFiles() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("FileMovement") }); }
function apiSaveFile(data) {
  try {
    if(!['Admin', 'BDO', 'Data Manager', 'Operator'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('FileMovement', 'FIL', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Documents
function apiGetDocuments() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Documents") }); }
function apiSaveDocument(data) {
  try {
    if(!['Admin', 'BDO', 'Data Manager'].includes(getUserRole())) throw new Error("Unauthorized");
    data.UploadedBy = getUserEmail() || 'Unknown';
    const id = addRecord('Documents', 'DOC', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Users (Admin Panel)
function apiGetUsers() {
  try {
    if(getUserRole() !== 'Admin') throw new Error("Unauthorized");
    return JSON.stringify({ success: true, data: getRecords('Users') });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}
function apiSaveUser(data) {
  try {
    if(getUserRole() !== 'Admin') throw new Error("Unauthorized");

    // Check if user exists to update, else add
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Users');
    const existingData = sheet.getDataRange().getValues();

    for (let i = 1; i < existingData.length; i++) {
       if(existingData[i][0] === data.Email) {
          sheet.getRange(i+1, 2).setValue(data.Role);
          sheet.getRange(i+1, 3).setValue(data.Status);
          return JSON.stringify({ success: true, id: data.Email });
       }
    }

    sheet.appendRow([data.Email, data.Role, data.Status]);
    return JSON.stringify({ success: true, id: data.Email });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Helper to get Sheet URL for Reports
function apiGetSpreadsheetUrl() {
  try {
    return 'https://docs.google.com/spreadsheets/d/' + CONFIG.SPREADSHEET_ID;
  } catch(e) {
    return '#';
  }
}

// Tasks
function apiGetTasks() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Tasks") }); }
function apiSaveTask(data) {
  try {
    if(!['Admin', 'BDO', 'Data Manager'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Tasks', 'TSK', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Assets
function apiGetAssets() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Assets") }); }
function apiSaveAsset(data) {
  try {
    if(!['Admin', 'BDO', 'Data Manager'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Assets', 'AST', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Vehicles
function apiGetVehicles() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Vehicles") }); }
function apiSaveVehicle(data) {
  try {
    if(!['Admin', 'BDO', 'Operator'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Vehicles', 'VEH', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Schemes
function apiGetSchemes() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Schemes") }); }
function apiSaveScheme(data) {
  try {
    if(!['Admin', 'BDO', 'Data Manager'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Schemes', 'SCH', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Inspections
function apiGetInspections() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Inspections") }); }
function apiSaveInspection(data) {
  try {
    if(!['Admin', 'BDO', 'Data Manager', 'Operator'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Inspections', 'INS', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Complaints
function apiGetComplaints() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Complaints") }); }
function apiSaveComplaint(data) {
  try {
    // Anyone registered can file a complaint conceptually, but we secure it anyway
    if(!getUserRole()) throw new Error("Unauthorized");
    const id = addRecord('Complaints', 'CMP', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Meetings
function apiGetMeetings() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Meetings") }); }
function apiSaveMeeting(data) {
  try {
    if(!['Admin', 'BDO', 'Operator'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Meetings', 'MTG', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}

// Letters
function apiGetLetters() { if(!getUserRole()) return JSON.stringify({success:false, error:"Unauthorized"}); return JSON.stringify({ success: true, data: getRecords("Letters") }); }
function apiSaveLetter(data) {
  try {
    if(!['Admin', 'BDO', 'Operator'].includes(getUserRole())) throw new Error("Unauthorized");
    const id = addRecord('Letters', 'LTR', data);
    return JSON.stringify({ success: true, id: id });
  } catch(e) { return JSON.stringify({ success: false, error: e.message }); }
}
