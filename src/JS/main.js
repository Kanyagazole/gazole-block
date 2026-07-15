/**
 * Main Application Logic & SPA Routing
 * Gazole Block Digital Office Ecosystem
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Application
    initApp();

    // 2. Setup Event Listeners
    setupGlobalEvents();
});

/**
 * Initializes the application state, theme, and loads the default module.
 */
function initApp() {
    // Hide initial loading screen after a short delay to ensure UI renders smoothly
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('fade-out');
    }, 500);

    // Load saved theme preference
    const savedTheme = localStorage.getItem('gazole_theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
    }

    // Determine initial route (default to dashboard)
    // Note: Since this is GAS, window.location routing is tricky, we rely on state
    loadModule('dashboard');
}

/**
 * Sets up global UI event listeners (sidebar toggle, theme toggle, routing).
 */
function setupGlobalEvents() {
    // Sidebar Toggle (Mobile)
    const toggleSidebarBtn = document.getElementById('toggle-sidebar');
    const closeSidebarBtn = document.getElementById('close-sidebar');
    const sidebar = document.getElementById('sidebar');

    if (toggleSidebarBtn) {
        toggleSidebarBtn.addEventListener('click', () => {
            sidebar.classList.add('show');
        });
    }

    if (closeSidebarBtn) {
        closeSidebarBtn.addEventListener('click', () => {
            sidebar.classList.remove('show');
        });
    }

    // Theme Toggle
    const themeToggleBtn = document.getElementById('theme-toggle');
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const isDark = document.body.classList.contains('dark-theme');
            localStorage.setItem('gazole_theme', isDark ? 'dark' : 'light');
        });
    }

    // Navigation Links Routing
    const navLinks = document.querySelectorAll('[data-route]');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const route = link.getAttribute('data-route');

            // Close sidebar on mobile after clicking
            if (window.innerWidth < 768) {
                sidebar.classList.remove('show');
            }

            loadModule(route);
        });
    });
}

/**
 * Loads a module's HTML template asynchronously.
 * In a native GAS environment, this would call `google.script.run` to fetch the template.
 * For this mock/Clasp architecture, we'll simulate fetching the HTML content.
 *
 * @param {string} moduleName - The name of the module (e.g., 'dashboard', 'employee').
 */
function loadModule(moduleName) {
    const contentArea = document.getElementById('app-content');
    const breadcrumb = document.getElementById('dynamic-breadcrumb');

    // Show loading state
    contentArea.innerHTML = `
        <div class="d-flex justify-content-center align-items-center h-100 py-5">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
        </div>
    `;

    // Update active state in sidebar
    document.querySelectorAll('.sidebar .nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-route') === moduleName) {
            link.classList.add('active');
        }
    });

    // Update Breadcrumb
    const moduleTitle = moduleName.charAt(0).toUpperCase() + moduleName.slice(1);
    if (breadcrumb) {
        breadcrumb.innerHTML = `
            <li class="breadcrumb-item"><a href="#" onclick="loadModule('dashboard')">Home</a></li>
            <li class="breadcrumb-item active" aria-current="page">${moduleTitle}</li>
        `;
    }

    // Handle the template loading via GAS backend function
    if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
            .withSuccessHandler(html => {
                contentArea.innerHTML = `<div class="module-content">${html}</div>`;
                initModuleScripts(moduleName);
            })
            .withFailureHandler(error => {
                console.error('Error loading module:', error);
                google.script.run
                    .withSuccessHandler(html => {
                        contentArea.innerHTML = `<div class="module-content">${html}</div>`;
                    })
                    .fetchTemplate('HTML/404');
            })
            .fetchTemplate('HTML/' + moduleName);
    } else {
        // Fallback for local development/testing without GAS environment
        fetch(`HTML/${moduleName}.html`)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.text();
            })
            .then(html => {
                contentArea.innerHTML = `<div class="module-content">${html}</div>`;
                initModuleScripts(moduleName);
            })
            .catch(error => {
                console.error('Error loading module locally:', error);
                fetch('HTML/404.html')
                    .then(res => res.text())
                    .then(html => {
                        contentArea.innerHTML = `<div class="module-content">${html}</div>`;
                    });
            });
    }
}

/**
 * Initializes specific scripts based on the loaded module.
 * @param {string} moduleName
 */
function initModuleScripts(moduleName) {
    // Check if the global initialization function for the module exists
    // (These functions will be defined in their respective module JS files)
    const initFuncName = `init${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)}Module`;

    if (typeof window[initFuncName] === 'function') {
        window[initFuncName]();
    }
