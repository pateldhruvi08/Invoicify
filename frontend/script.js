const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const tableBody = document.getElementById('table-body');
const refreshBtn = document.getElementById('refresh-btn');
const modal = document.getElementById('details-modal');
const closeModal = document.getElementById('close-modal');
const modalFilename = document.getElementById('modal-filename');
const modalRawText = document.getElementById('modal-raw-text');

const API_BASE = 'http://127.0.0.1:8000/api';

// --- Global Functions ---

// Global Data and Auth Logic
let currentUser = null; // Start Logged Out for security demo

// 1. Navbar Navigation & Auth Logic
document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
});

// Auth Elements
const userProfile = document.getElementById('user-profile');
const loginBtn = document.getElementById('login-btn');
const avatarContainer = document.getElementById('avatar-container');
const avatar = document.getElementById('avatar');
const dropdownMenu = document.getElementById('dropdown-menu');
const logoutAction = document.getElementById('action-logout');

// Data Elements to Toggle
const uploadArea = document.getElementById('drop-zone');
const dashboardSection = document.querySelector('.dashboard-section');
const loginPrompt = document.getElementById('login-prompt');
const searchSection = document.getElementById('search-section');

// Click outside to close dropdown
window.addEventListener('click', (e) => {
    if (!avatarContainer.contains(e.target)) {
        dropdownMenu.classList.add('hidden');
    }
});

// Toggle Dropdown
avatarContainer.addEventListener('click', () => {
    dropdownMenu.classList.toggle('hidden');
});

// Login Action
loginBtn.addEventListener('click', () => {
    // Mock Login
    const name = prompt("Enter your name:", "Dhruvi");
    if (name) {
        currentUser = { name: name };
        updateAuthUI();
    }
});

// Logout Action
logoutAction.addEventListener('click', () => {
    currentUser = null;
    updateAuthUI();
});

function updateAuthUI() {
    if (currentUser) {
        // Logged In
        loginBtn.classList.add('hidden');
        avatarContainer.classList.remove('hidden');

        // Show Data
        uploadArea.classList.remove('hidden');
        dashboardSection.classList.remove('hidden');
        loginPrompt.classList.add('hidden');

        // Update Avatar Text
        const firstLetter = currentUser.name.charAt(0).toUpperCase();
        avatar.textContent = firstLetter;
        document.querySelector('.dropdown-item.disabled').textContent = currentUser.name;

        // Load Data if empty
        if (allInvoices.length === 0) loadInvoices(true);

    } else {
        // Logged Out
        loginBtn.classList.remove('hidden');
        avatarContainer.classList.add('hidden');

        // Hide Data
        uploadArea.classList.add('hidden');
        dashboardSection.classList.add('hidden');
        searchSection.classList.add('hidden'); // Ensure search is hidden too
        loginPrompt.classList.remove('hidden');
    }
}

// 1. Navbar Navigation (Continue...)
document.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();

        // Remove active class from all
        document.querySelectorAll('nav a').forEach(l => l.classList.remove('active'));
        e.target.classList.add('active');

        const sectionName = e.target.innerText;
        const uploadSection = document.querySelector('.hero-section');
        const searchSection = document.getElementById('search-section');
        const listHeader = document.querySelector('.section-header h2');
        const searchInput = document.getElementById('search-input');

        // Reset Search
        searchInput.value = '';

        if (sectionName === 'History') {
            uploadSection.classList.add('hidden');
            searchSection.classList.add('hidden');
            listHeader.textContent = "All Invoice History";
            renderTable(allInvoices); // Show all
        } else if (sectionName === 'Search') {
            uploadSection.classList.add('hidden');
            searchSection.classList.remove('hidden');
            listHeader.textContent = "Search Results";
            searchInput.focus();
            renderTable(allInvoices);
        } else {
            // Dashboard
            uploadSection.classList.remove('hidden');
            searchSection.classList.add('hidden');
            listHeader.textContent = "Recent Invoices";
            renderTable(allInvoices.slice(0, 5)); // Limit to recent 5
        }
    });
});

// Search Logic
document.getElementById('search-input').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();

    if (!term) {
        renderTable(allInvoices);
        return;
    }

    const filtered = allInvoices.filter(inv => {
        // Search in Filename, ID, Status
        if (inv.filename.toLowerCase().includes(term)) return true;
        if (inv.status.toLowerCase().includes(term)) return true;
        if (inv.id.toString().includes(term)) return true;

        // Search in Extracted Data
        if (inv.structured_data) {
            let sData = inv.structured_data;
            if (typeof sData === 'string') {
                try { sData = JSON.parse(sData); } catch (e) { }
            }
            if (sData) {
                if (sData.vendor && sData.vendor.toLowerCase().includes(term)) return true;
            }
        }
        return false;
    });

    renderTable(filtered);
});

// 2. Upload Handling
async function handleUpload(file) {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    // Show loading state
    const originalContent = dropZone.innerHTML;
    dropZone.innerHTML = `<div class="upload-content"><i class="fa-solid fa-spinner fa-spin"></i><p>Uploading & Processing...</p></div>`;

    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            // Immediate reload to show the new entry
            await loadInvoices(true); // Reload dashboard view
        } else {
            console.error('Upload failed with status:', response.status);
            alert('Upload failed! Please check the server logs.');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred during upload. Is the backend running?');
    } finally {
        // Reset UI
        dropZone.innerHTML = originalContent;
        fileInput.value = '';
    }
}

// 3. Load Invoices
async function loadInvoices(limit = false) {
    const icon = refreshBtn.querySelector('i');
    icon.classList.add('fa-spin');

    try {
        console.log("Fetching invoices...");
        const response = await fetch(`${API_BASE}/invoices`);
        if (!response.ok) throw new Error('Failed to fetch invoices');

        let invoices = await response.json();
        console.log(`Fetched ${invoices.length} invoices`);

        // Sort newest first
        invoices.sort((a, b) => b.id - a.id);

        // Store globally for search
        allInvoices = invoices;

        // Check active view to decide what to render
        const activeNav = document.querySelector('nav a.active').innerText;

        if (activeNav === 'Dashboard') {
            renderTable(invoices.slice(0, 5));
        } else if (activeNav === 'History') {
            renderTable(invoices);
        } else if (activeNav === 'Search') {
            // Re-run search query if input has text, else show all
            const term = document.getElementById('search-input').value.toLowerCase();
            if (term) {
                document.getElementById('search-input').dispatchEvent(new Event('input'));
            } else {
                renderTable(invoices);
            }
        }

    } catch (error) {
        console.error('Error fetching invoices:', error);
        tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--danger);">Error connecting to server: ${error.message}</td></tr>`;
    } finally {
        setTimeout(() => icon.classList.remove('fa-spin'), 500);
    }
}

// 4. Render Table
function renderTable(invoices) {
    try {
        tableBody.innerHTML = ''; // Clear current rows

        if (!invoices || invoices.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--text-secondary);">No invoices found.</td></tr>`;
            return;
        }

        const rowsHTML = invoices.map(inv => {
            // Determine status style
            let statusClass = `status-${inv.status || 'pending'}`;

            // Safe access to data
            let vendor = '-';
            let amount = '-';

            // Check if structured_data is a string (SQLite bug fix) or object
            let sData = inv.structured_data;
            if (typeof sData === 'string') {
                try { sData = JSON.parse(sData); } catch (e) { }
            }

            if (sData) {
                vendor = sData.vendor || 'Unknown';
                if (sData.amount) {
                    amount = `$${sData.amount}`;
                }
            }

            // Safer Date Parsing
            let dateStr = 'Unknown';
            try {
                if (inv.upload_date) {
                    const d = new Date(inv.upload_date);
                    dateStr = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                }
            } catch (e) { console.error("Date parse error", e); }

            return `
                <tr>
                    <td>#${inv.id}</td>
                    <td>${inv.filename}</td>
                    <td>${dateStr}</td>
                    <td><span class="status-badge ${statusClass}">${inv.status}</span></td>
                    <td>${vendor}</td>
                    <td>${amount}</td>
                    <td>
                        <button class="view-btn" onclick="openInvoice(${inv.id})">
                            <i class="fa-solid fa-eye"></i> View
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        tableBody.innerHTML = rowsHTML;

    } catch (error) {
        console.error("Render error:", error);
        tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: red;">Error rendering table: ${error.message}</td></tr>`;
    }
}

// 5. Modal Logic (Made Global)
window.openInvoice = async (id) => {
    try {
        const response = await fetch(`${API_BASE}/invoices/${id}`);
        const invoice = await response.json();

        modalFilename.textContent = `Invoice #${invoice.id} - ${invoice.filename}`;

        // Check for extraction errors or empty text
        if (invoice.status === 'failed') {
            modalRawText.value = `PROCESSING FAILED.\n\nError Details:\n${JSON.stringify(invoice.validation_errors, null, 2)}`;
        } else {
            modalRawText.value = invoice.extracted_text || 'No text extracted yet.';
        }

        modal.classList.add('active');
    } catch (error) {
        console.error('Error details:', error);
        alert('Could not load invoice details.');
    }
};

// --- Event Listeners ---

dropZone.addEventListener('click', (e) => {
    // Prevent recursive clicking if specific elements inside are clicked
    fileInput.click();
});

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        handleUpload(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
        handleUpload(e.target.files[0]);
        // Reset so same file can be selected again
        e.target.value = '';
    }
});

refreshBtn.addEventListener('click', () => {
    const activeNav = document.querySelector('nav a.active').innerText;
    loadInvoices(activeNav === 'Dashboard');
});

closeModal.addEventListener('click', () => {
    modal.classList.remove('active');
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.remove('active');
    }
});

// Initial Load (Dashboard)
loadInvoices(true);

// Polling every 5 seconds (Refresh current view)
setInterval(() => {
    // Check which view is active
    const activeNav = document.querySelector('nav a.active').innerText;
    if (activeNav === 'Dashboard') {
        loadInvoices(true);
    } else if (activeNav === 'History') {
        loadInvoices(false);
    }
}, 5000);
