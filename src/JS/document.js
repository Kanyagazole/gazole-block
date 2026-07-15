/**
 * Document Vault Module Logic
 */
function initDocumentModule() {
    loadDocuments();
    setupDocForm();
}

function loadDocuments() {
    const tableBody = document.getElementById('docTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderDocuments)
            .withFailureHandler(err => { tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-danger">Error: ${err.message}</td></tr>`; })
            .apiGetDocuments();
    }
}

function renderDocuments(jsonString) {
    const tableBody = document.getElementById('docTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const data = response.data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No documents found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(item => {
            const dateStr = item.Timestamp ? new Date(item.Timestamp).toLocaleDateString() : '';

            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(item.ID)}</td>
                    <td>${Validation.sanitizeInput(item.Title)}</td>
                    <td><span class="badge bg-secondary rounded-pill">${Validation.sanitizeInput(item.Category)}</span></td>
                    <td>${Validation.sanitizeInput(item.UploadedBy)}</td>
                    <td>${dateStr}</td>
                    <td class="text-end">
                        <a href="${Validation.sanitizeInput(item.Link)}" target="_blank" class="btn btn-sm btn-icon text-success"><span class="material-icons fs-6">open_in_new</span></a>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
    }
}

function setupDocForm() {
    const btnSave = document.getElementById('btnSaveDoc');
    const form = document.getElementById('uploadDocForm');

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
                                const modalEl = document.getElementById('uploadDocModal');
                                bootstrap.Modal.getInstance(modalEl).hide();
                                form.reset();
                                Utils.showToast(`Document logged (ID: ${res.id})`, 'success');
                                loadDocuments();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {}
                    })
                    .apiSaveDocument(validation.data);
            }
        }
    });
}
