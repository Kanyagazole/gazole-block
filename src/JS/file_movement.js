/**
 * File Movement Module Logic
 */
function initFile_movementModule() {
    loadFiles();
    setupFileForm();
}

function loadFiles() {
    const tableBody = document.getElementById('fileTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderFiles)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetFiles();
    }
}

function renderFiles(jsonString) {
    const tableBody = document.getElementById('fileTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No file records found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let statusColor = 'bg-primary';
            if(item.Status === 'Received') statusColor = 'bg-info';
            if(item.Status === 'Action Taken') statusColor = 'bg-success';
            if(item.Status === 'Archived') statusColor = 'bg-secondary';

            const dateStr = item.DateSent ? new Date(item.DateSent).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Subject)}</td>
                    <td>${Validation.sanitizeInput(item.FromDept)}</td>
                    <td>${Validation.sanitizeInput(item.ToDept)}</td>
                    <td>${dateStr}</td>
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

function setupFileForm() {
    const btnSave = document.getElementById('btnSaveFile');
    const form = document.getElementById('addFileMovementForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);
        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Record');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addFileMovementModal');
                                bootstrap.Modal.getInstance(modalEl).hide();
                                form.reset();
                                Utils.showToast(`File logged (ID: ${res.id})`, 'success');
                                loadFiles();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveFile(validation.data);
            }
        }
    });
}
