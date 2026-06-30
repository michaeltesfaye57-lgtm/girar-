/**
 * GIRAR IMPORT — Language Switcher
 * Reads data-i18n / data-i18n-ph attributes and swaps text.
 * Persists preference in localStorage across all pages.
 */
(function () {
    const STORAGE_KEY = 'girar-lang';
    let currentLang = localStorage.getItem(STORAGE_KEY) || 'en';

    /* ── Core apply function ─────────────────────────────── */
    function applyLang(lang) {
        const T = window.TRANSLATIONS;
        if (!T || !T[lang]) return;

        currentLang = lang;
        localStorage.setItem(STORAGE_KEY, lang);
        document.documentElement.lang = lang === 'am' ? 'am' : 'en';

        /* Text content elements */
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (T[lang][key] === undefined) return;
            /* If the element has child ELEMENT nodes (icons etc), only replace text nodes */
            if (el.children.length > 0) {
                el.childNodes.forEach(node => {
                    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) {
                        node.textContent = T[lang][key];
                    }
                });
            } else {
                el.textContent = T[lang][key];
            }
        });

        /* Placeholder elements */
        document.querySelectorAll('[data-i18n-ph]').forEach(el => {
            const key = el.getAttribute('data-i18n-ph');
            if (T[lang][key] !== undefined) el.placeholder = T[lang][key];
        });

        /* Update all toggle button states */
        document.querySelectorAll('[data-lang-btn]').forEach(btn => {
            const isActive = btn.getAttribute('data-lang-btn') === lang;
            btn.classList.toggle('lang-active', isActive);
        });
    }

    /* ── Public API ──────────────────────────────────────── */
    window.setLang = function (lang) { applyLang(lang); };
    window.getLang = function () { return currentLang; };

    /* ── Bootstrap on DOM ready ──────────────────────────── */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => applyLang(currentLang));
    } else {
        applyLang(currentLang);
    }
})();
