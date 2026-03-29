// public/js/ui.js
// Reusable UI components: Modal, Toast, Loader, Confirm

/* ── Toast Notifications ── */
function toast(message, type = 'success') {
  const colors = { success: '#22c55e', danger: '#ef4444', warning: '#f59e0b', info: '#0ea5e9' };
  const icons  = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' };

  const el = document.createElement('div');
  el.style.cssText = `
    position:fixed; bottom:24px; right:24px; z-index:9999;
    background:var(--surface); border:1px solid ${colors[type] || colors.info};
    border-left: 4px solid ${colors[type] || colors.info};
    color:var(--text); padding:14px 18px; border-radius:10px;
    font-size:13px; box-shadow:0 8px 32px rgba(0,0,0,.5);
    display:flex; align-items:center; gap:10px; max-width:340px;
    animation: toastIn .25s ease;
  `;
  el.innerHTML = `
    <style>@keyframes toastIn{from{transform:translateX(120%);opacity:0}to{transform:translateX(0);opacity:1}}</style>
    <span style="font-size:18px">${icons[type] || '💬'}</span>
    <span>${message}</span>
  `;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(120%)'; el.style.transition = '.3s'; setTimeout(() => el.remove(), 350); }, 3200);
}

/* ── Confirm Dialog ── */
function confirmDialog(message) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal modal-sm" style="max-width:380px">
        <div class="modal-header">
          <div class="modal-title">⚠️ Confirm Karein</div>
        </div>
        <div class="modal-body">
          <p style="font-size:14px; color:var(--text2); margin-bottom:4px">${message}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="cfmNo">Cancel</button>
          <button class="btn btn-danger"    id="cfmYes">Haan, Delete Karein</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#cfmYes').onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector('#cfmNo').onclick  = () => { overlay.remove(); resolve(false); };
  });
}

/* ── Modal ── */
function showModal({ size = 'md', title, body, onSave = null, onClose = null }) {
  closeModal();
  const container = document.getElementById('modal-container');
  container.innerHTML = `
    <div class="modal-overlay" id="modalOverlay">
      <div class="modal modal-${size}">
        <div class="modal-header">
          <div class="modal-title">${title}</div>
          <button class="modal-close" id="modalCloseBtn" aria-label="Close">×</button>
        </div>
        <div class="modal-body" id="modalBody">${body}</div>
        ${onSave ? `
          <div class="modal-footer">
            <button class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
            <button class="btn btn-primary"   id="modalSaveBtn">💾 Save Karein</button>
          </div>` : `
          <div class="modal-footer">
            <button class="btn btn-secondary" id="modalCancelBtn">Bند Karein</button>
          </div>`}
      </div>
    </div>
  `;

  const close = () => { container.innerHTML = ''; onClose?.(); };
  document.getElementById('modalCloseBtn').onclick  = close;
  document.getElementById('modalCancelBtn').onclick = close;
  document.getElementById('modalOverlay').onclick = (e) => { if (e.target === e.currentTarget) close(); };

  if (onSave) {
    document.getElementById('modalSaveBtn').onclick = async () => {
      const btn = document.getElementById('modalSaveBtn');
      btn.disabled = true;
      btn.textContent = '⏳ Save ho raha hai...';
      try {
        const ok = await onSave();
        if (ok) { container.innerHTML = ''; onClose?.(); }
      } catch (err) {
        toast(err.message, 'danger');
      } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '💾 Save Karein'; }
      }
    };
  }
}

function closeModal() {
  document.getElementById('modal-container').innerHTML = '';
}

/* ── Loader ── */
function showLoader(container = 'pageContent') {
  document.getElementById(container).innerHTML = `
    <div class="loader"><div class="spinner"></div></div>
  `;
}

/* ── Filter table rows by search ── */
function filterTableRows(inputEl, tableId) {
  const q = inputEl.value.toLowerCase();
  document.querySelectorAll(`#${tableId} tbody tr`).forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

/* ── Format currency ── */
function rs(amount) {
  return `Rs.${parseFloat(amount || 0).toFixed(0)}`;
}

/* ── Format date ── */
function fmtDate(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-PK');
}
function fmtDateTime(d) {
  if (!d) return '-';
  return new Date(d).toLocaleString('en-PK');
}

/* ── Expiry chip ── */
function expiryChip(dateStr) {
  if (!dateStr) return '<span class="chip chip-amber">N/A</span>';
  const d = new Date(dateStr), now = new Date();
  const diff = (d - now) / 86400000;
  if (diff < 0) return `<span class="chip chip-red">🚨 ${dateStr}</span>`;
  if (diff < 90) return `<span class="chip chip-amber">⚠️ ${dateStr}</span>`;
  return `<span class="chip chip-green">${dateStr}</span>`;
}

/* ── Stock chip ── */
function stockChip(qty, min) {
  if (qty === 0)       return `<span class="chip chip-red">Out of Stock</span>`;
  if (qty <= min)      return `<span class="chip chip-amber">${qty} ⚠️</span>`;
  return `<span class="chip chip-green">${qty}</span>`;
}
