/**
 * Employee Management Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initEmployeeModule() {
    loadEmployees();
    setupEmployeeForm();
}

/**
 * Fetches employee data from GAS backend.
 */
function loadEmployees() {
    const tableBody = document.getElementById('employeeTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2"></span>Loading data...</td></tr>';

    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(renderEmployees)
            .withFailureHandler(err => {
                tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`;
            })
            .apiGetEmployees();
    } else {
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-warning">Running locally. Backend disconnected.</td></tr>';
    }
}

/**
 * Renders employee data into the table.
 * @param {string} jsonString - The API response.
 */
function renderEmployees(jsonString) {
    const tableBody = document.getElementById('employeeTableBody');
    try {
        const response = JSON.parse(jsonString);
        if (!response.success) throw new Error(response.error);

        const employees = response.data;
        if (!employees || employees.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No employees found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        employees.forEach(emp => {
            const statusClass = emp.Status === 'Active' ? 'bg-success' : 'bg-secondary';
            tableBody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${Validation.sanitizeInput(emp.ID)}</td>
                    <td>${Validation.sanitizeInput(emp.Name)}</td>
                    <td>${Validation.sanitizeInput(emp.Designation)}</td>
                    <td>${Validation.sanitizeInput(emp.Department)}</td>
                    <td>${Validation.sanitizeInput(emp.Phone)}</td>
                    <td><span class="badge ${statusClass} rounded-pill">${Validation.sanitizeInput(emp.Status)}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-icon text-primary"><span class="material-icons fs-6">edit</span></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error parsing data.</td></tr>`;
        Utils.showToast("Failed to load employees.", "error");
    }
}

/**
 * Sets up event listeners and validation for the Add Employee form.
 */
function setupEmployeeForm() {
    const btnSave = document.getElementById('btnSaveEmployee');
    const form = document.getElementById('addEmployeeForm');

    if (!btnSave || !form) return;

    btnSave.addEventListener('click', () => {
        const validation = Validation.validateForm(form);

        if (validation.isValid) {
            Utils.setButtonLoading(btnSave, true, 'Saving...');

            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(resStr => {
                        Utils.setButtonLoading(btnSave, false, 'Save Employee');
                        try {
                            const res = JSON.parse(resStr);
                            if (res.success) {
                                // Close modal
                                const modalEl = document.getElementById('addEmployeeModal');
                                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                                if(modalInstance) modalInstance.hide();

                                form.reset();
                                Utils.showToast(`Employee added successfully (ID: ${res.id})`, 'success');
                                loadEmployees();
                            } else {
                                Utils.showToast(res.error, 'error');
                            }
                        } catch(e) {
                            Utils.showToast("Error parsing response", 'error');
                        }
                    })
                    .withFailureHandler(err => {
                        Utils.setButtonLoading(btnSave, false, 'Save Employee');
                        Utils.showToast(err.message, 'error');
                    })
                    .apiSaveEmployee(validation.data);
            }
        }
    });
}
