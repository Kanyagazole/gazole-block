const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, 'src');
const DIST_DIR = path.join(__dirname, 'dist');

// Create or clear the dist directory
if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
}
fs.mkdirSync(DIST_DIR, { recursive: true });

/**
 * Recursively copies and processes files from src to dist.
 * GAS ignores folders, so we flatten them into underscore-separated filenames,
 * and we wrap native CSS/JS into HTML files.
 */
function processDirectory(dir, relativePath = '') {
    const files = fs.readdirSync(dir);

    for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            // Recursively process subdirectories
            processDirectory(fullPath, path.join(relativePath, file));
        } else {
            // Flatten the path structure (e.g., HTML/dashboard.html -> HTML_dashboard.html)
            let newFilename = file;
            if (relativePath) {
                // Replace path separators with underscores
                newFilename = relativePath.split(path.sep).join('_') + '_' + file;
            }

            const ext = path.extname(file);
            let content = fs.readFileSync(fullPath, 'utf8');

            // Handle specific GAS wrappers
            if (ext === '.css') {
                newFilename = newFilename.replace('.css', '.html');
                content = `<style>\n${content}\n</style>`;
            } else if (ext === '.js') {
                newFilename = newFilename.replace('.js', '.html');
                content = `<script>\n${content}\n</script>`;
            } else if (ext === '.json' && file !== 'appsscript.json') {
                // Only appsscript.json should go to root untouched
                continue;
            }

            // In HTML and Code.gs files, update the includes to match the flattened names
            if (ext === '.html' || ext === '.gs' || ext === '.js') {
                // Replace include('Folder/File') with include('Folder_File')
                content = content.replace(/include\(['"]([^'"]+)['"]\)/g, (match, p1) => {
                    const flattened = p1.replace(/\//g, '_');
                    return `include('${flattened}')`;
                });

                // Replace fetchTemplate('Folder/File') with fetchTemplate('Folder_File')
                content = content.replace(/fetchTemplate\(['"]([^'"]+)['"]\)/g, (match, p1) => {
                    const flattened = p1.replace(/\//g, '_');
                    return `fetchTemplate('${flattened}')`;
                });

                // Replace createTemplateFromFile('Folder/File') with createTemplateFromFile('Folder_File')
                content = content.replace(/createTemplateFromFile\(['"]([^'"]+)['"]\)/g, (match, p1) => {
                    const flattened = p1.replace(/\//g, '_');
                    return `createTemplateFromFile('${flattened}')`;
                });

                // Special edge cases in main.js where dynamic string concatenation is used
                content = content.replace(/fetchTemplate\('HTML\/' \+ moduleName\)/g, "fetchTemplate('HTML_' + moduleName)");
                content = content.replace(/fetchTemplate\('HTML\/404'\)/g, "fetchTemplate('HTML_404')");
            }

            const destPath = path.join(DIST_DIR, newFilename);
            fs.writeFileSync(destPath, content);
            console.log(`Processed: ${path.join(relativePath, file)} -> dist/${newFilename}`);
        }
    }
}

console.log('Building project for Google Apps Script deployment...');
processDirectory(SRC_DIR);
console.log('Build complete. Files ready in dist/ directory.');
