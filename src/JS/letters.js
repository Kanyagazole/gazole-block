/**
 * Letter Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initLettersModule() {
    loadLetters();
    setupLetterForm();
}

function loadLetters() {
    const tableBody = document.getElementById('letterTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderLetters)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetLetters();
    }
}

function renderLetters(jsonString) {
    const tableBody = document.getElementById('letterTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No letters found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            let statusColor = 'bg-secondary';
            if(item.Status === 'Dispatched') statusColor = 'bg-success';
            if(item.Status === 'Draft') statusColor = 'bg-warning text-dark';

            const dateStr = item.Date ? new Date(item.Date).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Subject)}</td>
                    <td>${Validation.sanitizeInput(item.Recipient)}</td>
                    <td>${dateStr}</td>
                    <td>${Validation.sanitizeInput(item.Type)}</td>
                    <td><span class="badge ${statusColor} rounded-pill">${Validation.sanitizeInput(item.Status)}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-icon text-primary"><span class="material-icons fs-6">edit</span></button>
                        <button class="btn btn-sm btn-icon text-secondary" title="Export PDF"><span class="material-icons fs-6">picture_as_pdf</span></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
    }
}

function setupLetterForm() {
    const btnSave = document.getElementById('btnSaveLetter');
    const form = document.getElementById('addLetterForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Letter');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                const modalEl = document.getElementById('addLetterModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();
                                form.reset();
                                Utils.showToast(`Letter drafted successfully (Ref: ${res.id})`, 'success');
                                loadLetters();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveLetter(validation.data);
            }
        }
    });
