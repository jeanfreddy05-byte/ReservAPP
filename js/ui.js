const UI = {
  formatDate(dateStr) {
    const [y, m, d] = dateStr.split('-');
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('es-CO', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  formatDateTime(iso) {
    return new Date(iso).toLocaleString('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  },

  statusLabel(status) {
    const labels = {
      activa: 'Activa',
      confirmada: 'Confirmada',
      cancelada: 'Cancelada',
      completada: 'Completada'
    };
    return labels[status] || status;
  },

  showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `<div><strong>${title}</strong><p>${message}</p></div>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  },

  showView(viewId) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('view-active'));
    const view = document.getElementById(viewId);
    if (view) view.classList.add('view-active');
  },

  switchAuthPanel(panel) {
    document.querySelectorAll('.auth-panel').forEach((p) => p.classList.remove('auth-panel-active'));
    const target = panel === 'register' ? 'panel-register' : 'panel-login';
    document.getElementById(target).classList.add('auth-panel-active');
  },

  switchTab(tabName, prefix = '') {
    const container = prefix === 'admin' ? document.getElementById('view-admin') : document.getElementById('view-client');
    container.querySelectorAll('.nav-btn').forEach((btn) => {
      const isActive =
        prefix === 'admin'
          ? btn.dataset.adminTab === tabName
          : btn.dataset.tab === tabName;
      btn.classList.toggle('nav-btn-active', isActive);
    });
    container.querySelectorAll('.tab-panel').forEach((panel) => {
      const id = prefix === 'admin' ? `admin-tab-${tabName}` : `tab-${tabName}`;
      panel.classList.toggle('tab-active', panel.id === id);
    });
  },

  renderTables(tables, onSelect) {
    const grid = document.getElementById('tables-grid');
    if (!tables.length) {
      grid.innerHTML =
        '<div class="empty-state"><p>No hay mesas disponibles para los filtros seleccionados.</p><p>Pruebe otra fecha, hora o cantidad de personas.</p></div>';
      return;
    }

    grid.innerHTML = tables
      .map(
        (t) => `
      <article class="table-card" data-table-id="${t.id}" tabindex="0" role="button">
        <h4>Mesa ${t.number}</h4>
        <div class="table-meta">
          <span>Capacidad: ${t.capacity} personas</span>
          <span>Zona: ${t.zone}</span>
        </div>
      </article>
    `
      )
      .join('');

    grid.querySelectorAll('.table-card').forEach((card) => {
      card.addEventListener('click', () => onSelect(card.dataset.tableId));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(card.dataset.tableId);
        }
      });
    });
  },

  renderClientReservations(reservations, userId) {
    const container = document.getElementById('client-reservations-list');
    if (!reservations.length) {
      container.innerHTML =
        '<div class="empty-state"><p>No tiene reservas registradas.</p><p>Use "Nueva reserva" para buscar disponibilidad.</p></div>';
      return;
    }

    container.innerHTML = reservations
      .map((r) => this.reservationCardHTML(r, 'client', userId))
      .join('');

    container.querySelectorAll('[data-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cancel;
        App.handleCancelReservation(id);
      });
    });
  },

  renderAdminReservations(reservations, containerId) {
    const container = document.getElementById(containerId);
    if (!reservations.length) {
      container.innerHTML =
        '<div class="empty-state"><p>No hay reservas para mostrar con los filtros actuales.</p></div>';
      return;
    }

    container.innerHTML = reservations
      .map((r) => this.reservationCardHTML(r, 'admin'))
      .join('');

    container.querySelectorAll('.status-select').forEach((select) => {
      select.addEventListener('change', (e) => {
        App.handleUpdateStatus(e.target.dataset.id, e.target.value);
      });
    });
  },

  reservationCardHTML(r, mode, userId) {
    const canCancel =
      mode === 'client' &&
      r.userId === userId &&
      r.status !== CONFIG.RESERVATION_STATUS.CANCELADA &&
      r.status !== CONFIG.RESERVATION_STATUS.COMPLETADA;

    const paymentHtml =
      r.paymentStatus === 'pagado'
        ? '<span class="payment-badge paid">Pago rápido: Pagado</span>'
        : '<span class="payment-badge">Pago: Pendiente</span>';

    const adminControls =
      mode === 'admin'
        ? `
        <select class="status-select" data-id="${r.id}" aria-label="Cambiar estado">
          ${Object.values(CONFIG.RESERVATION_STATUS)
            .map(
              (s) =>
                `<option value="${s}" ${r.status === s ? 'selected' : ''}>${this.statusLabel(s)}</option>`
            )
            .join('')}
        </select>
      `
        : '';

    const clientActions = canCancel
      ? `<button type="button" class="btn btn-danger btn-sm" data-cancel="${r.id}">Cancelar reserva</button>`
      : '';

    return `
      <article class="reservation-card">
        <div class="info">
          <h4>Mesa ${r.tableNumber} · ${r.tableZone}</h4>
          <p><strong>Fecha:</strong> ${this.formatDate(r.date)} · ${r.time}</p>
          <p><strong>Personas:</strong> ${r.guests}</p>
          ${mode === 'admin' ? `<p><strong>Cliente:</strong> ${r.userName} (${r.userEmail})</p>` : ''}
          ${r.notes ? `<p><strong>Notas:</strong> ${r.notes}</p>` : ''}
          ${paymentHtml}
        </div>
        <div class="reservation-actions">
          <span class="status-badge status-${r.status}">${this.statusLabel(r.status)}</span>
          ${clientActions}
        </div>
        ${adminControls}
      </article>
    `;
  },

  renderNotifications(notifications, containerId) {
    const container = document.getElementById(containerId);
    if (!notifications.length) {
      container.innerHTML = '<div class="empty-state"><p>No hay notificaciones.</p></div>';
      return;
    }

    container.innerHTML = notifications
      .map(
        (n) => `
      <article class="notification-item ${n.read ? '' : 'unread'}">
        <strong>${n.title}</strong>
        <p>${n.message}</p>
        <time>${this.formatDateTime(n.createdAt)}</time>
      </article>
    `
      )
      .join('');
  },

  updateNotificationBadge(user, badgeId) {
    const badge = document.getElementById(badgeId);
    const count = Notifications.unreadCount(user);
    if (count > 0) {
      badge.textContent = count > 9 ? '9+' : count;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  },

  openBookingModal(table, searchParams) {
    const modal = document.getElementById('booking-modal');
    const summary = document.getElementById('booking-summary');
    summary.innerHTML = `
      <p><strong>Mesa:</strong> ${table.number} (${table.zone})</p>
      <p><strong>Capacidad:</strong> ${table.capacity} personas</p>
      <p><strong>Fecha:</strong> ${this.formatDate(searchParams.date)}</p>
      <p><strong>Hora:</strong> ${searchParams.time}</p>
      <p><strong>Personas:</strong> ${searchParams.guests}</p>
    `;
    modal.dataset.tableId = table.id;
    modal.dataset.search = JSON.stringify(searchParams);
    modal.classList.remove('hidden');
    document.getElementById('booking-notes').value = '';
    document.getElementById('booking-quick-pay').checked = false;
  },

  closeBookingModal() {
    document.getElementById('booking-modal').classList.add('hidden');
  },

  setMinSearchDate() {
    const input = document.getElementById('search-date');
    const today = new Date().toISOString().split('T')[0];
    input.min = today;
    input.value = today;
  }
};
