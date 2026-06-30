// Store product context at module scope so handleBooking can access it
let _bookingProductName = '';
let _bookingProductImg  = '';
let _bookingProductOrigin = '';
let _bookingProductCategory = '';

async function handleBooking(e) {
    e.preventDefault();

    const btn = document.getElementById('book-btn');
    const txt = document.getElementById('book-text');
    const form = document.getElementById('booking-form');
    const successMsg = document.getElementById('success-msg');
    const errorMsg = document.getElementById('error-msg');

    // Gather form data — include product context captured on page load
    const bookingData = {
        name:            document.getElementById('b-name').value.trim(),
        email:           document.getElementById('b-email').value.trim(),
        phone:           document.getElementById('b-phone').value.trim(),
        time:            document.getElementById('b-time').value,
        notes:           document.getElementById('b-notes').value.trim(),
        productName:     _bookingProductName,
        productImage:    _bookingProductImg,
        productCategory: _bookingProductCategory,
        productOrigin:   _bookingProductOrigin,
        status:          'Pending',
        timestamp:       firebase.firestore.FieldValue.serverTimestamp()
    };

    // Remove empty string keys to keep Firestore document clean
    Object.keys(bookingData).forEach(k => {
        if (bookingData[k] === '') delete bookingData[k];
    });
    // Always keep status + timestamp
    bookingData.status    = 'Pending';
    bookingData.timestamp = firebase.firestore.FieldValue.serverTimestamp();

    // Loading state
    btn.disabled = true;
    btn.classList.add('opacity-80', 'cursor-not-allowed');
    txt.textContent = 'Submitting...';
    errorMsg.classList.add('hidden');

    try {
        const docRef = await db.collection('bookings').add(bookingData);
        // Success
        document.getElementById('booking-id-display').textContent = '#' + docRef.id.slice(0, 8).toUpperCase();
        btn.classList.add('hidden');
        successMsg.classList.remove('hidden');
        form.reset();
    } catch (err) {
        console.error('Firestore error:', err);
        btn.disabled = false;
        btn.classList.remove('opacity-80', 'cursor-not-allowed');
        txt.textContent = 'Confirm Booking';
        const errText = errorMsg.querySelector('p');
        if (errText) {
            errText.textContent = err.message || 'Something went wrong. Please check your connection and try again.';
        }
        errorMsg.classList.remove('hidden');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const product  = params.get('product')  || '';
    const category = params.get('category') || '';
    const origin   = params.get('origin')   || '';
    const imgUrl   = params.get('img')      || '';

    // Stash product context for use in handleBooking
    _bookingProductName     = product;
    _bookingProductImg      = imgUrl;
    _bookingProductOrigin   = origin;
    _bookingProductCategory = category;

    // ── Show product preview banner ──
    if (product || imgUrl) {
        const preview     = document.getElementById('product-preview');
        const previewImg  = document.getElementById('product-preview-img');
        const previewName = document.getElementById('product-preview-name');
        const previewMeta = document.getElementById('product-preview-meta');

        if (preview) {
            if (imgUrl && previewImg) {
                previewImg.src = imgUrl;
                previewImg.style.display = 'block';
            } else if (previewImg) {
                previewImg.style.display = 'none';
            }
            if (previewName) previewName.textContent = product || 'Selected Product';
            if (previewMeta) {
                const parts = [];
                if (category) parts.push(category);
                if (origin)   parts.push('from ' + origin);
                previewMeta.textContent = parts.join(' · ');
            }
            preview.classList.remove('hidden');
        }
    }

    // ── Pre-fill notes ──
    if (product) {
        const notesField = document.getElementById('b-notes');
        const wrapper    = document.querySelector('.textarea-wrap');
        if (notesField) {
            let msg = `I am interested in quoting for: ${product}`;
            if (category || origin) {
                const details = [];
                if (category) details.push(`Category: ${category}`);
                if (origin)   details.push(`Origin: ${origin}`);
                msg += ` (${details.join(', ')})`;
            }
            notesField.value = msg;
            if (wrapper) wrapper.classList.remove('field-invalid');
        }
    }
});
