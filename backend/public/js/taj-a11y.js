/**
 * Taj Admin — Accessible names for Filament elements that render without one.
 *
 * Purely additive and idempotent: never overrides an existing aria-label /
 * aria-labelledby, never changes layout, styles, or behaviour.
 *
 * Covers:
 *  1. Sidebar links when the sidebar is collapsed (label is display:none).
 *  2. ToggleColumn switches (role="switch" without a name).
 *  3. Icon-only buttons inside table cells (e.g. IconColumn wrapped by a row action).
 *  4. Section headings (h3) on the simple-layout profile page (heading-order).
 */
(function () {
    'use strict';

    var scheduled = false;

    function clean(text) {
        return (text || '').replace(/\s+/g, ' ').trim();
    }

    function hasName(el) {
        return el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby');
    }

    function headerLabelFor(cell) {
        var table = cell.closest('table');
        if (!table || !table.tHead || !table.tHead.rows.length) {
            return '';
        }
        var th = table.tHead.rows[0].cells[cell.cellIndex];
        if (!th) {
            return '';
        }
        var label = th.querySelector('.fi-ta-header-cell-label');

        return clean((label || th).textContent);
    }

    function rowLabelFor(cell) {
        var row = cell.parentElement;
        if (!row) {
            return '';
        }
        var cells = row.cells;
        for (var i = 0; i < cells.length; i++) {
            var c = cells[i];
            if (c === cell || c.querySelector('[role="switch"], input[type="checkbox"], button')) {
                continue;
            }
            var t = clean(c.textContent);
            if (t) {
                return t;
            }
        }

        return '';
    }

    function labelSidebarLinks() {
        var links = document.querySelectorAll('a.fi-sidebar-item-button');
        for (var i = 0; i < links.length; i++) {
            var link = links[i];
            if (hasName(link)) {
                continue;
            }
            var text = clean((link.querySelector('.fi-sidebar-item-label') || {}).textContent);
            if (text) {
                link.setAttribute('aria-label', text);
            }
        }
    }

    function labelToggles() {
        var toggles = document.querySelectorAll('.fi-ta-toggle [role="switch"]');
        for (var i = 0; i < toggles.length; i++) {
            var el = toggles[i];
            if (hasName(el)) {
                continue;
            }
            var cell = el.closest('td');
            if (!cell) {
                continue;
            }
            var parts = [headerLabelFor(cell), rowLabelFor(cell)].filter(Boolean);
            if (parts.length) {
                el.setAttribute('aria-label', parts.join(': '));
            }
        }
    }

    function labelIconOnlyCellButtons() {
        var buttons = document.querySelectorAll('td.fi-ta-cell button');
        for (var i = 0; i < buttons.length; i++) {
            var btn = buttons[i];
            if (hasName(btn) || btn.getAttribute('role') === 'switch' || clean(btn.textContent) !== '') {
                continue;
            }
            if (!btn.querySelector('svg')) {
                continue;
            }
            var cell = btn.closest('td');
            var parts = [headerLabelFor(cell), rowLabelFor(cell)].filter(Boolean);
            if (parts.length) {
                btn.setAttribute('aria-label', parts.join(': '));
            }
        }
    }

    function fixSimplePageHeadings() {
        var headings = document.querySelectorAll('.fi-simple-page h3.fi-section-header-heading');
        for (var i = 0; i < headings.length; i++) {
            if (!headings[i].hasAttribute('aria-level')) {
                headings[i].setAttribute('role', 'heading');
                headings[i].setAttribute('aria-level', '2');
            }
        }
    }

    function run() {
        scheduled = false;
        labelSidebarLinks();
        labelToggles();
        labelIconOnlyCellButtons();
        fixSimplePageHeadings();
    }

    function schedule() {
        if (scheduled) {
            return;
        }
        scheduled = true;
        (window.requestAnimationFrame || window.setTimeout)(run, 16);
    }

    function bindLivewireMorph() {
        if (window.Livewire && typeof window.Livewire.hook === 'function') {
            window.Livewire.hook('morph.updated', schedule);
        }
    }

    function init() {
        schedule();
        if (typeof MutationObserver !== 'undefined' && document.body) {
            // childList only: our own attribute writes never re-trigger the observer.
            new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
        }
        document.addEventListener('livewire:navigated', schedule);
        if (window.Livewire) {
            bindLivewireMorph();
        } else {
            document.addEventListener('livewire:init', bindLivewireMorph, { once: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
