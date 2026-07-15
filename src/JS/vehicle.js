/**
 * Vehicle Log Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initVehicleModule() {
    loadVehicles();
    setupVehicleForm();
}

function loadVehicles() {
    const tableBody = document.getElementById('vehicleTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderVehicles)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetVehicles();
    }
}

function renderVehicles(jsonString) {
    const tableBody = document.getElementById('vehicleTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No vehicle logs found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            const dateStr = item.Date ? new Date(item.Date).toLocaleDateString() : '';
            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td><span class="badge bg-secondary">${Validation.sanitizeInput(item.VehicleNo)}</span></td>
                    <td>${Validation.sanitizeInput(item.Driver)}</td>
                    <td>${dateStr}</td>
                    <td>${Validation.sanitizeInput(item.Purpose)}</td>
                    <td>${Validation.sanitizeInput(item.Distance)} km</td>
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

function setupVehicleForm() {
    const btnSave = document.getElementById('btnSaveVehicle');
    const form = document.getElementById('addVehicleForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Log');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addVehicleLogModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Log saved successfully (ID: ${res.id})`, 'success');
                                loadVehicles();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveVehicle(validation.data);
            }
        }
    });
}
