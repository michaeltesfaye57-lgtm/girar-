const loginForm = document.getElementById('login-form');
const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const errorMessage = document.getElementById('error-message');
const emailInput = document.getElementById('admin-email');
const passwordInput = document.getElementById('admin-password');

let unsubscribeBookings = null; // holds Firestore listener so we can detach on logout

// ── XSS ESCAPING UTILITY ──────────────────────────────
function esc(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str ?? ''));
    return div.innerHTML;
}

// ── SHOW / HIDE HELPERS ───────────────────────────────
let dashboardShown = false;

function showDashboard() {
    if (dashboardShown) return;
    dashboardShown = true;
    loginView.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => {
        loginView.classList.add('hidden');
        dashboardView.classList.remove('hidden', 'opacity-0');
        dashboardView.classList.add('flex');
        setTimeout(() => initFirestore(), 50);
    }, 500);
}

function showLogin() {
    dashboardShown = false;
    if (unsubscribeBookings) { unsubscribeBookings(); unsubscribeBookings = null; }
    dashboardView.classList.add('opacity-0');
    setTimeout(() => {
        dashboardView.classList.remove('flex');
        dashboardView.classList.add('hidden');
        loginView.classList.remove('hidden');
        setTimeout(() => {
            loginView.classList.remove('opacity-0', 'pointer-events-none');
            if (emailInput) emailInput.value = '';
            if (passwordInput) { passwordInput.value = ''; passwordInput.classList.remove('border-status-danger', 'text-status-danger'); }
            errorMessage.classList.add('hidden');
            const btn = loginForm.querySelector('button');
            btn.innerHTML = 'Authenticate <i class="ph-bold ph-arrow-right"></i>';
            btn.disabled = false;
        }, 50);
    }, 500);
}

// ── AUTH STATE LISTENER (session persistence / refresh) ─
let initialAuthResolved = false;

auth.onAuthStateChanged(function (user) {
    if (user) {
        // User is signed in — show dashboard
        initialAuthResolved = true;
        // Only animate in if login view is currently visible (not already on dashboard)
        if (!loginView.classList.contains('hidden')) {
            showDashboard();
        }
    } else {
        // User is signed out — show login
        if (initialAuthResolved) {
            showLogin();
        } else {
            // First load, no session — just reveal login
            initialAuthResolved = true;
            loginView.classList.remove('hidden');
        }
    }
});

// ── SECURITY: INPUT SANITIZATION ──────────────────────
// Strips characters used in SQL injection, NoSQL injection, and script injection.
function sanitizeInput(str) {
    return String(str)
        .replace(/['"`;\\<>]/g, '')      // strip quote/script chars
        .replace(/--/g, '')              // strip SQL comment sequencere
        .replace(/\/\*/g, '')            // strip block comment open
        .replace(/\*\//g, '')            // strip block comment close
        .replace(/\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|EXEC|UNION|SCRIPT)\b/gi, '') // strip SQL keywords
        .trim();
}

// ── SECURITY: 3-ATTEMPT LOCKOUT ───────────────────────
const LOCKOUT_KEY = 'girar_admin_lockout';
const MAX_ATTEMPTS = 3;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes in ms

function getLockoutState() {
    try {
        return JSON.parse(localStorage.getItem(LOCKOUT_KEY)) || { attempts: 0, lockedUntil: 0 };
    } catch { return { attempts: 0, lockedUntil: 0 }; }
}

function saveLockoutState(state) {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(state));
}

function resetLockout() {
    localStorage.removeItem(LOCKOUT_KEY);
}

let _lockoutTimerInterval = null;

function showLockoutUI(remainingMs) {
    const btn = loginForm.querySelector('button');
    const errSpan = errorMessage.querySelector('span');

    btn.disabled = true;
    emailInput.disabled = true;
    passwordInput.disabled = true;
    errorMessage.classList.remove('hidden');
    passwordInput.classList.add('border-status-danger', 'text-status-danger');

    clearInterval(_lockoutTimerInterval);

    function updateCountdown() {
        const now = Date.now();
        const state = getLockoutState();
        const left = Math.max(0, state.lockedUntil - now);
        if (left <= 0) {
            clearInterval(_lockoutTimerInterval);
            resetLockout();
            btn.disabled = false;
            emailInput.disabled = false;
            passwordInput.disabled = false;
            passwordInput.value = '';
            passwordInput.classList.remove('border-status-danger', 'text-status-danger');
            errorMessage.classList.add('hidden');
            btn.innerHTML = 'Authenticate <i class="ph-bold ph-arrow-right"></i>';
            return;
        }
        const mins = Math.floor(left / 60000);
        const secs = Math.floor((left % 60000) / 1000);
        if (errSpan) errSpan.textContent = `Too many failed attempts. Try again in ${mins}:${String(secs).padStart(2, '0')}.`;
        btn.innerHTML = `<i class="ph ph-lock-key text-xl"></i> Locked (${mins}:${String(secs).padStart(2, '0')})`;
    }

    updateCountdown();
    _lockoutTimerInterval = setInterval(updateCountdown, 1000);
}

// Check lockout on page load
(function checkLockoutOnLoad() {
    const state = getLockoutState();
    if (state.lockedUntil && Date.now() < state.lockedUntil) {
        showLockoutUI(state.lockedUntil - Date.now());
    }
})();

// ── LOGIN FORM ────────────────────────────────────────
loginForm?.addEventListener('submit', function (e) {
    e.preventDefault();

    // ① Check lockout before doing anything
    const lockState = getLockoutState();
    if (lockState.lockedUntil && Date.now() < lockState.lockedUntil) {
        showLockoutUI(lockState.lockedUntil - Date.now());
        return;
    }

    // ② Sanitize inputs — strip injection characters
    const email = sanitizeInput(emailInput.value);
    const pwd = sanitizeInput(passwordInput.value);

    // ③ Basic format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        const errSpan = errorMessage.querySelector('span');
        if (errSpan) errSpan.textContent = 'Please enter a valid email address.';
        errorMessage.classList.remove('hidden');
        return;
    }

    const btn = loginForm.querySelector('button');
    const originalContent = btn.innerHTML;

    btn.innerHTML = '<i class="ph-bold ph-spinner animate-spin text-xl"></i> Authenticating...';
    btn.disabled = true;
    errorMessage.classList.add('hidden');
    passwordInput.classList.remove('border-status-danger', 'text-status-danger');

    auth.signInWithEmailAndPassword(email, pwd)
        .then(function () {
            // ④ Success — reset the attempt counter
            resetLockout();
            errorMessage.classList.add('hidden');
        })
        .catch(function (error) {
            // ⑤ Failed — increment attempt counter
            const state = getLockoutState();
            state.attempts = (state.attempts || 0) + 1;

            if (state.attempts >= MAX_ATTEMPTS) {
                // Lock the account
                state.lockedUntil = Date.now() + LOCKOUT_DURATION;
                saveLockoutState(state);
                showLockoutUI(LOCKOUT_DURATION);
            } else {
                saveLockoutState(state);
                const remaining = MAX_ATTEMPTS - state.attempts;
                errorMessage.classList.remove('hidden');
                passwordInput.classList.add('border-status-danger', 'text-status-danger');
                const errSpan = errorMessage.querySelector('span');
                if (errSpan) {
                    errSpan.textContent = `Invalid email or password. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`;
                }
                passwordInput.value = '';
                passwordInput.focus();
                btn.innerHTML = originalContent;
                btn.disabled = false;
                loginForm.classList.add('animate-[shake_0.5s_ease-in-out]');
                setTimeout(() => loginForm.classList.remove('animate-[shake_0.5s_ease-in-out]'), 500);
            }
        });
});


// ── LOGOUT ────────────────────────────────────────────
function logout() {
    auth.signOut().catch(function (err) {
        console.error('Sign-out error:', err);
    });
    // onAuthStateChanged will handle the view transition
}

// ── FIRESTORE REAL-TIME LISTENER ──────────────────────
function initFirestore() {
    if (typeof db === 'undefined') return;
    const tbody = document.getElementById('bookings-tbody');
    const counter = document.getElementById('booking-count');

    if (!tbody || !counter) return;

    unsubscribeBookings = db.collection('bookings')
        .orderBy('timestamp', 'desc')
        .onSnapshot(function (snapshot) {
            const count = snapshot.size;
            counter.textContent = count + ' booking' + (count !== 1 ? 's' : '') + ' total';

            if (count === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="px-6 py-20 text-center">
                            <div class="flex flex-col items-center gap-4">
                                <div class="w-20 h-20 rounded-full bg-slate-800/60 border border-slate-700 flex items-center justify-center">
                                    <i class="ph ph-calendar-slash text-4xl text-slate-500"></i>
                                </div>
                                <div>
                                    <p class="text-white font-semibold text-base font-heading">No bookings yet</p>
                                    <p class="text-slate-500 text-sm mt-1 font-light">Booking requests submitted from the site will appear here.</p>
                                </div>
                            </div>
                        </td>
                    </tr>`;
                return;
            }

            tbody.innerHTML = '';
            snapshot.forEach(function (doc) {
                const d = doc.data();
                const bookingId = doc.id;
                const shortId = '#' + bookingId.slice(0, 8).toUpperCase();
                const timeStr = String(d.time || '—').charAt(0).toUpperCase() + String(d.time || '—').slice(1);
                const nameStr = String(d.name || '?');
                const initials = nameStr.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
                const emailStr = String(d.email || '—');
                const phoneStr = String(d.phone || '—');
                const productName = String(d.productName || '');
                const productImage = String(d.productImage || '');
                const productCategory = String(d.productCategory || '');
                const status = d.status || 'Pending';

                const statusColors = {
                    'Pending': 'bg-status-warning/10 text-status-warning border-status-warning/20',
                    'Confirmed': 'bg-status-success/10 text-status-success border-status-success/20',
                    'Cancelled': 'bg-status-danger/10 text-status-danger border-status-danger/20'
                };
                const statusClass = statusColors[status] || statusColors['Pending'];

                // Product thumbnail cell
                const productCell = productName
                    ? '<div class="flex items-center gap-2">' +
                    (productImage ? '<img src="' + esc(productImage) + '" alt="" class="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0">' : '') +
                    '<div>' +
                    '<span class="text-white text-xs block leading-snug max-w-[120px] truncate">' + esc(productName) + '</span>' +
                    (productCategory ? '<span class="text-slate-500 text-[10px] capitalize">' + esc(productCategory) + '</span>' : '') +
                    '</div>' +
                    '</div>'
                    : '<span class="text-slate-600 text-xs">—</span>';

                // Notes popup/details — encode as base64
                const notesText = d.notes || 'No notes provided.';
                const notesB64 = btoa(unescape(encodeURIComponent(notesText)));
                const imgB64 = productImage ? btoa(unescape(encodeURIComponent(productImage))) : '';
                const namB64 = productName ? btoa(unescape(encodeURIComponent(productName))) : '';

                // Build the row safely
                var row = document.createElement('tr');
                row.className = 'hover:bg-slate-800/40 transition-colors group';
                row.innerHTML =
                    '<td class="px-6 py-4 text-white font-mono text-xs">' + esc(shortId) + '</td>' +
                    '<td class="px-6 py-4">' +
                    '<div class="flex items-center gap-3">' +
                    '<div class="w-9 h-9 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center font-bold text-xs border border-brand-gold/30">' + esc(initials) + '</div>' +
                    '<div>' +
                    '<span class="text-white block">' + esc(nameStr) + '</span>' +
                    '</div>' +
                    '</div>' +
                    '</td>' +
                    '<td class="px-6 py-4">' +
                    '<span class="block text-slate-300 text-xs"><i class="ph ph-envelope-simple text-slate-500 mr-1"></i>' + esc(emailStr) + '</span>' +
                    '<span class="block text-slate-500 text-[11px] mt-0.5"><i class="ph ph-phone text-slate-600 mr-1"></i>' + esc(phoneStr) + '</span>' +
                    '</td>' +
                    '<td class="px-6 py-4">' + productCell + '</td>' +
                    '<td class="px-6 py-4 text-center">' +
                    '<span class="inline-flex items-center justify-center px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs border border-slate-700">' + esc(timeStr) + '</span>' +
                    '</td>' +
                    '<td class="px-6 py-4">' +
                    '<select onchange="updateBookingStatus(\'' + esc(bookingId) + '\', this.value)" class="bg-transparent text-[10px] font-bold uppercase tracking-wider border rounded-full px-2 py-1 outline-none cursor-pointer ' + esc(statusClass) + '">' +
                    '<option value="Pending" ' + (status === 'Pending' ? 'selected' : '') + ' class="bg-slate-900 text-white">Pending</option>' +
                    '<option value="Confirmed" ' + (status === 'Confirmed' ? 'selected' : '') + ' class="bg-slate-900 text-white">Confirmed</option>' +
                    '<option value="Cancelled" ' + (status === 'Cancelled' ? 'selected' : '') + ' class="bg-slate-900 text-white">Cancelled</option>' +
                    '</select>' +
                    '</td>' +
                    '<td class="px-6 py-4 text-center">' +
                    '<button onclick="viewBookingDetails(\'' + imgB64 + '\', \'' + namB64 + '\', \'' + notesB64 + '\')" class="p-2 text-slate-500 hover:text-brand-gold transition-colors" title="View Details"><i class="ph ph-eye text-lg"></i></button>' +
                    '</td>';
                tbody.appendChild(row);
            });
        }, function (err) {
            console.error('Firestore listen error:', err);
            tbody.innerHTML =
                '<tr>' +
                '<td colspan="7" class="px-6 py-20 text-center">' +
                '<div class="flex flex-col items-center gap-4 text-status-danger">' +
                '<i class="ph ph-warning-circle text-4xl"></i>' +
                '<div>' +
                '<p class="font-semibold text-base font-heading">Firebase Error: ' + esc(err.message) + '</p>' +
                '<p class="text-xs mt-1">Please check your Firebase console and Firestore rules.</p>' +
                '</div>' +
                '</div>' +
                '</td>' +
                '</tr>';
        });
}


// ── UPDATE BOOKING STATUS (SAVE DATA) ─────────────────
window.updateBookingStatus = function (id, newStatus) {
    if (!confirm('Are you sure you want to change the status to ' + newStatus + '?')) {
        return; // Snapshot listener will re-render and revert the select value
    }
    db.collection('bookings').doc(id).update({
        status: newStatus
    }).then(() => {
        console.log('Status updated successfully');
    }).catch((err) => {
        alert('Failed to save status: ' + err.message);
    });
};

// ── VIEW BOOKING DETAILS POPUP ────────────────────────
window.viewBookingDetails = function (imgB64, namB64, notesB64) {
    const imgUrl = imgB64 ? decodeURIComponent(escape(atob(imgB64))) : '';
    const prodName = namB64 ? decodeURIComponent(escape(atob(namB64))) : '';
    const notes = notesB64 ? decodeURIComponent(escape(atob(notesB64))) : 'No notes provided.';

    // Build a styled modal overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.85);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:1rem;';

    const box = document.createElement('div');
    box.style.cssText = 'background:#1E293B;border:1px solid rgba(200,162,79,0.25);border-radius:1.25rem;padding:1.5rem;max-width:400px;width:100%;box-shadow:0 25px 60px rgba(0,0,0,0.5);animation:slideUp 0.35s cubic-bezier(0.16,1,0.3,1) forwards;';

    box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">' +
        '<span style="font-family:Poppins,sans-serif;font-weight:700;color:#fff;font-size:1rem;">Booking Details</span>' +
        '<button id="details-close" style="background:transparent;border:none;color:#94A3B8;cursor:pointer;font-size:1.25rem;">&#x2715;</button>' +
        '</div>' +
        (imgUrl
            ? '<img src="' + imgUrl + '" alt="' + prodName + '" style="width:100%;height:180px;object-fit:cover;border-radius:0.75rem;margin-bottom:0.75rem;border:1px solid rgba(200,162,79,0.2);">'
            : '') +
        (prodName
            ? '<div style="background:rgba(200,162,79,0.08);border:1px solid rgba(200,162,79,0.2);border-radius:0.5rem;padding:0.5rem 0.75rem;margin-bottom:0.75rem;">' +
            '<div style="font-size:10px;color:#C8A24F;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:2px;">Requested Product</div>' +
            '<div style="color:#fff;font-size:0.875rem;font-weight:600;">' + prodName + '</div>' +
            '</div>'
            : '') +
        '<div style="background:rgba(255,255,255,0.04);border-radius:0.5rem;padding:0.75rem;">' +
        '<div style="font-size:10px;color:#64748B;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:4px;">Notes</div>' +
        '<p style="color:#CBD5E1;font-size:0.8125rem;line-height:1.6;margin:0;">' + notes.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</p>' +
        '</div>';

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const closeBtn = box.querySelector('#details-close');
    const remove = () => { document.body.removeChild(overlay); };
    closeBtn.addEventListener('click', remove);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) remove(); });
    document.addEventListener('keydown', function esc(e) {
        if (e.key === 'Escape') { remove(); document.removeEventListener('keydown', esc); }
    });
};

// ── ADMIN TABLE SEARCH ────────────────────────────────
// Filters visible rows by name, email, phone, or booking ID
(function initAdminSearch() {
    const searchInput = document.querySelector('.topbar-search input');
    if (!searchInput) return;
    searchInput.addEventListener('input', function () {
        const q = this.value.trim().toLowerCase();
        const rows = document.querySelectorAll('#bookings-tbody tr');
        rows.forEach(row => {
            if (!q) { row.style.display = ''; return; }
            const text = row.innerText.toLowerCase();
            row.style.display = text.includes(q) ? '' : 'none';
        });
    });
})();

// ── CSV EXPORT ────────────────────────────────────────
// Holds a snapshot of all booking data for export
let _allBookingsCache = [];

window.exportBookingsCSV = function () {
    if (_allBookingsCache.length === 0) {
        alert('No bookings to export yet.');
        return;
    }
    const headers = ['Booking ID', 'Name', 'Email', 'Phone', 'Preferred Time', 'Product', 'Category', 'Origin', 'Notes', 'Status', 'Timestamp'];
    const rows = _allBookingsCache.map(b => [
        b.id,
        b.name || '',
        b.email || '',
        b.phone || '',
        b.time || '',
        b.productName || '',
        b.productCategory || '',
        b.productOrigin || '',
        (b.notes || '').replace(/"/g, '""'),
        b.status || '',
        b.timestamp ? new Date(b.timestamp.seconds * 1000).toLocaleString() : ''
    ].map(v => `"${v}"`).join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `girar_bookings_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

// ── NEW BOOKING MODAL ─────────────────────────────────
window.openNewBookingModal = function () {
    if (document.getElementById('new-booking-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'new-booking-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.88);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:1rem;overflow-y:auto;';

    const inputStyle = 'width:100%;background:#0F172A;border:1px solid #334155;border-radius:0.5rem;padding:0.625rem 0.75rem;font-size:0.8125rem;color:#fff;outline:none;box-sizing:border-box;margin-top:0.25rem;';
    const labelStyle = 'display:block;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748B;margin-bottom:0.1rem;';
    const fieldStyle = 'display:flex;flex-direction:column;gap:2px;';

    overlay.innerHTML = `
    <div style="background:#1E293B;border:1px solid rgba(200,162,79,0.25);border-radius:1.25rem;padding:1.75rem;max-width:480px;width:100%;box-shadow:0 25px 60px rgba(0,0,0,0.6);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;">
            <span style="font-family:Poppins,sans-serif;font-weight:700;color:#fff;font-size:1.05rem;"><i class="ph ph-plus-circle" style="color:#C8A24F;margin-right:6px;"></i>New Booking</span>
            <button id="nb-close" style="background:transparent;border:none;color:#94A3B8;cursor:pointer;font-size:1.25rem;">&#x2715;</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-bottom:0.75rem;">
            <div style="${fieldStyle}"><label style="${labelStyle}">Name *</label><input id="nb-name" type="text" placeholder="Full name" style="${inputStyle}"></div>
            <div style="${fieldStyle}"><label style="${labelStyle}">Email *</label><input id="nb-email" type="email" placeholder="Email address" style="${inputStyle}"></div>
            <div style="${fieldStyle}"><label style="${labelStyle}">Phone</label><input id="nb-phone" type="tel" placeholder="+251..." style="${inputStyle}"></div>
            <div style="${fieldStyle}"><label style="${labelStyle}">Preferred Time</label>
                <select id="nb-time" style="${inputStyle}cursor:pointer;">
                    <option value="morning">Morning</option>
                    <option value="noon">Noon</option>
                    <option value="night">Night</option>
                </select>
            </div>
        </div>
        <div style="${fieldStyle};margin-bottom:0.75rem;"><label style="${labelStyle}">Product of Interest</label><input id="nb-product" type="text" placeholder="e.g. Istanbul Velvet Sofa Set" style="${inputStyle}"></div>
        <div style="${fieldStyle};margin-bottom:1rem;"><label style="${labelStyle}">Notes</label><textarea id="nb-notes" rows="3" placeholder="Any special requests..." style="${inputStyle}resize:vertical;"></textarea></div>
        <p id="nb-error" style="color:#EF4444;font-size:12px;margin-bottom:0.5rem;display:none;">Please fill in Name and Email.</p>
        <button id="nb-submit" style="width:100%;background:linear-gradient(135deg,#C8A24F,#D4B572);color:#0F172A;font-weight:700;font-size:0.875rem;padding:0.75rem;border:none;border-radius:0.625rem;cursor:pointer;font-family:Poppins,sans-serif;letter-spacing:0.03em;">
            <i class="ph ph-paper-plane-right"></i> Save Booking
        </button>
    </div>`;

    document.body.appendChild(overlay);

    const close = () => { if (overlay.parentNode) document.body.removeChild(overlay); };
    document.getElementById('nb-close').addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });

    document.getElementById('nb-submit').addEventListener('click', async function () {
        const name  = sanitizeInput(document.getElementById('nb-name').value);
        const email = sanitizeInput(document.getElementById('nb-email').value);
        const errEl = document.getElementById('nb-error');
        if (!name || !email) { errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';

        this.disabled = true;
        this.textContent = 'Saving...';
        try {
            await db.collection('bookings').add({
                name,
                email,
                phone:       sanitizeInput(document.getElementById('nb-phone').value),
                time:        document.getElementById('nb-time').value,
                productName: sanitizeInput(document.getElementById('nb-product').value),
                notes:       sanitizeInput(document.getElementById('nb-notes').value),
                status:      'Pending',
                timestamp:   firebase.firestore.FieldValue.serverTimestamp()
            });
            close();
        } catch (err) {
            this.disabled = false;
            this.textContent = 'Save Booking';
            errEl.textContent = 'Save failed: ' + err.message;
            errEl.style.display = 'block';
        }
    });
};
