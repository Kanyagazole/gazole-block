/**
 * Complaint Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initComplaintModule() {
    loadComplaints();
    setupComplaintForm();
}

function loadComplaints() {
    const tableBody = document.getElementById('complaintTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderComplaints)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetComplaints();
    }
}

function renderComplaints(jsonString) {
    const tableBody = document.getElementById('complaintTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No complaints found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let statusColor = 'bg-danger';
            if(item.Status === 'Resolved') statusColor = 'bg-success';
            if(item.Status === 'In Progress') statusColor = 'bg-warning text-dark';

            const dateStr = item.DateFiled ? new Date(item.DateFiled).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Complainant)}</td>
                    <td>${Validation.sanitizeInput(item.Subject)}</td>
                    <td>${Validation.sanitizeInput(item.Category)}</td>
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

function setupComplaintForm() {
    const btnSave = document.getElementById('btnSaveComplaint');
    const form = document.getElementById('addComplaintForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Registering...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Register Complaint');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addComplaintModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Complaint registered (ID: ${res.id})`, 'success');
                                loadComplaints();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveComplaint(validation.data);
            }
        }
    });
