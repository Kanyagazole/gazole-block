/**
 * Visitor Module Logic
 */
function initVisitorModule() {
    loadVisitors();
    setupVisitorForm();
}

function loadVisitors() {
    const tableBody = document.getElementById('visitorTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderVisitors)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetVisitors();
    }
}

function renderVisitors(jsonString) {
    const tableBody = document.getElementById('visitorTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">No visitors found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            const statusColor = item.Status === 'In Premises' ? 'bg-warning text-dark' : 'bg-success';
            const inTimeStr = item.Timestamp ? new Date(item.Timestamp).toLocaleString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Name)}</td>
                    <td>${Validation.sanitizeInput(item.Contact)}</td>
                    <td>${Validation.sanitizeInput(item.Purpose)}</td>
                    <td>${Validation.sanitizeInput(item.ToMeet)}</td>
                    <td>${inTimeStr}</td>
                    <td><span class="badge ${statusColor} rounded-pill">${Validation.sanitizeInput(item.Status)}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-icon text-primary"><span class="material-icons fs-6">edit</span></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
    }
}

function setupVisitorForm() {
    const btnSave = document.getElementById('btnSaveVisitor');
    const form = document.getElementById('addVisitorForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);
        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Visitor Log');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addVisitorModal');
                                bootstrap.Modal.getInstance(modalEl).hide();
                                form.reset();
                                Utils.showToast(`Visitor logged (ID: ${res.id})`, 'success');
                                loadVisitors();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveVisitor(validation.data);
            }
        }
    });
}
