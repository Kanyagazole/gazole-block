/**
 * Task Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initTaskModule() {
    loadTasks();
    setupTaskForm();
}

function loadTasks() {
    const tableBody = document.getElementById('taskTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderTasks)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetTasks();
    }
}

function renderTasks(jsonString) {
    const tableBody = document.getElementById('taskTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No tasks found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let statusColor = 'bg-secondary';
            if(item.Status === 'Completed') statusColor = 'bg-success';
            if(item.Status === 'In Progress') statusColor = 'bg-primary';

            let priorityColor = 'text-success';
            if(item.Priority === 'High') priorityColor = 'text-danger fw-bold';
            if(item.Priority === 'Medium') priorityColor = 'text-warning text-dark';

            const dateStr = item.DueDate ? new Date(item.DueDate).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Name)}</td>
                    <td>${Validation.sanitizeInput(item.Assignee)}</td>
                    <td>${dateStr}</td>
                    <td class="${priorityColor}">${Validation.sanitizeInput(item.Priority)}</td>
                    <td><span class="badge ${statusColor} rounded-pill">${Validation.sanitizeInput(item.Status)}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-icon text-primary"><span class="material-icons fs-6">edit</span></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
    }
}

function setupTaskForm() {
    const btnSave = document.getElementById('btnSaveTask');
    const form = document.getElementById('addTaskForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Assign Task');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addTaskModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Task assigned successfully (ID: ${res.id})`, 'success');
                                loadTasks();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveTask(validation.data);
            }
        }
    });
}
