/**
 * Asset Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initAssetModule() {
    loadAssets();
    setupAssetForm();
}

function loadAssets() {
    const tableBody = document.getElementById('assetTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderAssets)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetAssets();
    }
}

function renderAssets(jsonString) {
    const tableBody = document.getElementById('assetTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No assets found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let condColor = 'bg-success';
            if(item.Condition === 'Fair') condColor = 'bg-warning text-dark';
            if(item.Condition === 'Poor') condColor = 'bg-danger';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Name)}</td>
                    <td>${Validation.sanitizeInput(item.Category)}</td>
                    <td>${Validation.sanitizeInput(item.Quantity)}</td>
                    <td><span class="badge ${condColor} rounded-pill">${Validation.sanitizeInput(item.Condition)}</span></td>
                    <td>${Validation.sanitizeInput(item.AssignedTo)}</td>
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

function setupAssetForm() {
    const btnSave = document.getElementById('btnSaveAsset');
    const form = document.getElementById('addAssetForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Asset');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addAssetModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Asset registered successfully (ID: ${res.id})`, 'success');
                                loadAssets();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveAsset(validation.data);
            }
        }
    });
}
