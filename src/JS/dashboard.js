/**
 * Dashboard Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initDashboardModule() {
    loadDashboardData();
}

/**
 * Fetches dashboard summary statistics from the server.
 */
function loadDashboardData() {
    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderDashboardData)
            .withFailureHandler(err => Utils.showToast("Failed to load dashboard data: " + err.message, "error"))
            .getDashboardData();
    } else {
        // Only for local non-GAS testing environment safety
        console.warn("GAS environment not detected. Dashboard data won't load.");
        document.getElementById('dash-total-emp').innerHTML = '0';
        document.getElementById('dash-active-schemes').innerHTML = '0';
        document.getElementById('dash-pending-complaints').innerHTML = '0';
        document.getElementById('dash-today-meetings').innerHTML = '0';
        document.getElementById('dash-recent-activity').innerHTML = '<li class="list-group-item">Running locally without DB</li>';
    }
}

/**
 * Renders the fetched data into the DOM elements.
 * @param {string} jsonString - The JSON response from the server.
 */
function renderDashboardData(jsonString) {
    try {
        const response = JSON.parse(jsonString);

        if (!response.success) {
            Utils.showToast(response.error, "error");
            return;
        }

        const data = response.data;

        // Update Stat Cards safely
        const setHtml = (id, val) => {
            const el = document.getElementById(id);
            if(el) el.innerHTML = val;
        };

        setHtml('dash-total-emp', data.totalEmployees || 0);
        setHtml('dash-active-schemes', data.activeSchemes || 0);
        setHtml('dash-pending-complaints', data.pendingComplaints || 0);
        setHtml('dash-today-meetings', data.todayMeetings || 0);

        // Update Recent Activity List
        const activityList = document.getElementById('dash-recent-activity');
        if (activityList) {
            if (data.recentActivities && data.recentActivities.length > 0) {
                activityList.innerHTML = '';
                data.recentActivities.forEach(activity => {
                    const li = document.createElement('li');
                    li.className = 'list-group-item px-0 border-bottom d-flex align-items-center py-3';
                    li.innerHTML = `
                        <span class="material-icons text-primary me-3 fs-5">history</span>
                        <span class="text-truncate">${Validation.sanitizeInput(activity)}</span>
                    `;
                    activityList.appendChild(li);
                });
                if(activityList.lastChild) activityList.lastChild.classList.remove('border-bottom');
            } else {
                activityList.innerHTML = '<li class="list-group-item px-0 border-0 text-center text-muted">No recent activity found.</li>';
            }
        }

    } catch (error) {
        console.error("Error parsing dashboard data:", error);
        Utils.showToast("Error processing data", "error");
    }
