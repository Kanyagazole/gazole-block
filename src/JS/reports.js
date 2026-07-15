/**
 * Reports Module Logic
 * Gazole Block Digital Office Ecosystem
 */

function initReportsModule() {
    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(url => {
                const btn = document.getElementById('btnExportExcel');
                if(btn && url) {
                    btn.href = url;
                }
            })
            .apiGetSpreadsheetUrl();
    }
}
