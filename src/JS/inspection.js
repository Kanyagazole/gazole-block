/**
 * Inspection Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initInspectionModule() {
    loadInspections();
    setupInspectionForm();
}

function loadInspections() {
    const tableBody = document.getElementById('inspectionTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderInspections)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetInspections();
    }
}

function renderInspections(jsonString) {
    const tableBody = document.getElementById('inspectionTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No inspections scheduled.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let statusColor = 'bg-info';
            if(item.Status === 'Completed') statusColor = 'bg-success';
            if(item.Status === 'Cancelled') statusColor = 'bg-danger';

            const dateStr = item.Date ? new Date(item.Date).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Title)}</td>
                    <td>${Validation.sanitizeInput(item.Location)}</td>
                    <td>${dateStr}</td>
                    <td>${Validation.sanitizeInput(item.Inspector)}</td>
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

function setupInspectionForm() {
    const btnSave = document.getElementById('btnSaveInspection');
    const form = document.getElementById('addInspectionForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Inspection');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addInspectionModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Inspection saved (ID: ${res.id})`, 'success');
                                loadInspections();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveInspection(validation.data);
            }
        }
    });
