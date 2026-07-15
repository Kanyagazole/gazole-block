/**
 * Scheme Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initSchemeModule() {
    loadSchemes();
    setupSchemeForm();
}

function loadSchemes() {
    const tableBody = document.getElementById('schemeTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderSchemes)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetSchemes();
    }
}

function renderSchemes(jsonString) {
    const tableBody = document.getElementById('schemeTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No schemes found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let statusColor = 'bg-primary';
            if(item.Status === 'Completed') statusColor = 'bg-success';
            if(item.Status === 'On Hold') statusColor = 'bg-warning text-dark';

            // Format dates
            const start = item.StartDate ? new Date(item.StartDate).toLocaleDateString() : '';
            const end = item.EndDate ? new Date(item.EndDate).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Name)}</td>
                    <td>₹${Validation.sanitizeInput(item.Budget)}</td>
                    <td>${start}</td>
                    <td>${end}</td>
                    <td><span class="badge ${statusColor} rounded-pill">${Validation.sanitizeInput(item.Status)}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-icon text-primary"><span class="material-icons fs-6">edit</span></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
        Utils.showToast("Failed to load schemes.", "error");
    }
}

function setupSchemeForm() {
    const btnSave = document.getElementById('btnSaveScheme');
    const form = document.getElementById('addSchemeForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Scheme');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addSchemeModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Scheme added successfully (ID: ${res.id})`, 'success');
                                loadSchemes();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveScheme(validation.data);
            }
        }
    });
