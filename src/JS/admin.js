/**
 * Admin Panel Logic
 */
function initAdminModule() {
    loadAdminUsers();
    setupAdminForm();
}

function loadAdminUsers() {
    const tableBody = document.getElementById('adminUserTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading users...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderAdminUsers)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetUsers();
    }
}

function renderAdminUsers(jsonString) {
    const tableBody = document.getElementById('adminUserTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">No users found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            const statusColor = item.Status === 'Active' ? 'bg-success' : 'bg-danger';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold">${Validation.sanitizeInput(item.Email)}</td>
                    <td><span class="badge bg-primary rounded-pill">${Validation.sanitizeInput(item.Role)}</span></td>
                    <td><span class="badge ${statusColor} rounded-pill">${Validation.sanitizeInput(item.Status)}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-icon text-primary"><span class="material-icons fs-6">edit</span></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
    }
}

function setupAdminForm() {
    const btnSave = document.getElementById('btnSaveUser');
    const form = document.getElementById('addUserForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);
        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Access Rights');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addUserModal');
                                bootstrap.Modal.getInstance(modalEl).hide();
                                form.reset();
                                Utils.showToast(`User permissions updated`, 'success');
                                loadAdminUsers();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveUser(validation.data);
            }
        }
    });
}
