const App = {
  pendingSearch: null,
  selectedTableId: null,

  init() {
    Storage.initDemoData();
    UI.setMinSearchDate();
    this.bindEvents();
    this.registerServiceWorker();
    this.checkSession();
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  },

  checkSession() {
    const user = Auth.getCurrentUser();
    if (!user) {
      UI.showView('view-auth');
      return;
    }
    this.routeByRole(user);
  },

  routeByRole(user) {
    if (user.role === CONFIG.ROLES.ADMIN) {
      UI.showView('view-admin');
      document.getElementById('admin-user-name').textContent = user.name;
      this.refreshAdminViews();
    } else {
      UI.showView('view-client');
      document.getElementById('client-user-name').textContent = user.name;
      this.refreshClientViews();
    }
  },

  bindEvents() {
    document.querySelectorAll('[data-show]').forEach((btn) => {
      btn.addEventListener('click', () => UI.switchAuthPanel(btn.dataset.show));
    });

    document.getElementById('form-login').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin(e.target);
    });

    document.getElementById('form-register').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRegister(e.target);
    });

    document.getElementById('form-search').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSearch(e.target);
    });

    document.getElementById('form-booking').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleConfirmBooking();
    });

    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => UI.closeBookingModal());
    });

    document.getElementById('btn-logout-client').addEventListener('click', () => this.handleLogout());
    document.getElementById('btn-logout-admin').addEventListener('click', () => this.handleLogout());

    document.querySelectorAll('#view-client .nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        UI.switchTab(btn.dataset.tab);
        const user = Auth.getCurrentUser();
        if (btn.dataset.tab === 'notificaciones' && user) {
          Notifications.markAllRead(user);
          this.refreshClientViews();
        }
      });
    });

    document.querySelectorAll('#view-admin .nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        UI.switchTab(btn.dataset.adminTab, 'admin');
        const user = Auth.getCurrentUser();
        if (btn.dataset.adminTab === 'notificaciones' && user) {
          Notifications.markAllRead(user);
          this.refreshAdminViews();
        }
      });
    });

    document.getElementById('filter-status').addEventListener('change', () => this.refreshAdminToday());
    document.getElementById('filter-client').addEventListener('input', () => this.refreshAdminToday());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') UI.closeBookingModal();
    });
  },

  handleLogin(form) {
    const email = form.email.value.trim();
    const password = form.password.value;

    form.querySelectorAll('input').forEach((i) => i.classList.remove('invalid'));

    const result = Auth.login(email, password);
    if (!result.success) {
      result.errors.forEach((err) => UI.showToast('Error de acceso', err, 'error'));
      form.email.classList.add('invalid');
      form.password.classList.add('invalid');
      return;
    }

    UI.showToast('Sesión iniciada', `Bienvenido/a, ${result.user.name}.`, 'success');
    form.reset();
    this.routeByRole(result.user);
  },

  handleRegister(form) {
    const name = form.name.value;
    const email = form.email.value;
    const password = form.password.value;
    const password2 = form.password2.value;

    form.querySelectorAll('input').forEach((i) => i.classList.remove('invalid'));

    if (password !== password2) {
      UI.showToast('Error de validación', 'Las contraseñas no coinciden.', 'error');
      form.password2.classList.add('invalid');
      return;
    }

    const result = Auth.register({ name, email, password, role: CONFIG.ROLES.CLIENTE });
    if (!result.success) {
      result.errors.forEach((err) => UI.showToast('Registro no completado', err, 'error'));
      return;
    }

    UI.showToast('Registro exitoso', 'Su cuenta ha sido creada. Inicie sesión para continuar.', 'success');
    form.reset();
    UI.switchAuthPanel('login');
    document.getElementById('login-email').value = email;
  },

  handleSearch(form) {
    const user = Auth.requireAuth([CONFIG.ROLES.CLIENTE]);
    if (!user) return;

    const date = form.date.value;
    const time = form.time.value;
    const guests = form.guests.value;

    if (!date || !time) {
      UI.showToast('Datos incompletos', 'Seleccione fecha y hora.', 'warning');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (date < today) {
      UI.showToast('Fecha inválida', 'No puede reservar en fechas pasadas.', 'error');
      return;
    }

    this.pendingSearch = { date, time, guests };
    const tables = Reservations.searchAvailability({ date, time, guests });

    document.getElementById('availability-results').classList.remove('hidden');
    UI.renderTables(tables, (tableId) => this.openBooking(tableId));
  },

  openBooking(tableId) {
    const user = Auth.requireAuth([CONFIG.ROLES.CLIENTE]);
    if (!user || !this.pendingSearch) return;

    const table = Reservations.getTableById(tableId);
    if (!table) return;

    this.selectedTableId = tableId;
    UI.openBookingModal(table, this.pendingSearch);
  },

  handleConfirmBooking() {
    const user = Auth.requireAuth([CONFIG.ROLES.CLIENTE]);
    if (!user || !this.pendingSearch || !this.selectedTableId) return;

    const notes = document.getElementById('booking-notes').value;
    const quickPay = document.getElementById('booking-quick-pay').checked;

    const result = Reservations.createReservation({
      user,
      tableId: this.selectedTableId,
      date: this.pendingSearch.date,
      time: this.pendingSearch.time,
      guests: this.pendingSearch.guests,
      notes,
      quickPay
    });

    if (!result.success) {
      result.errors.forEach((err) => UI.showToast('No se pudo reservar', err, 'error'));
      return;
    }

    UI.closeBookingModal();
    UI.showToast(
      'Reserva confirmada',
      `Mesa ${result.reservation.tableNumber} reservada para el ${UI.formatDate(result.reservation.date)}.`,
      'success'
    );

    const searchForm = document.getElementById('form-search');
    if (this.pendingSearch) this.handleSearch(searchForm);
    this.refreshClientViews();
    UI.switchTab('historial');
  },

  handleCancelReservation(reservationId) {
    const user = Auth.requireAuth([CONFIG.ROLES.CLIENTE]);
    if (!user) return;

    if (!confirm('¿Está seguro de que desea cancelar esta reserva?')) return;

    const result = Reservations.cancelReservation(reservationId, user.id);
    if (!result.success) {
      result.errors.forEach((err) => UI.showToast('Cancelación fallida', err, 'error'));
      return;
    }

    UI.showToast(
      'Reserva cancelada',
      'Su reserva ha sido cancelada y se le ha notificado en el sistema.',
      'success'
    );
    this.refreshClientViews();
  },

  handleUpdateStatus(reservationId, newStatus) {
    const user = Auth.requireAuth([CONFIG.ROLES.ADMIN]);
    if (!user) return;

    const result = Reservations.updateStatus(reservationId, newStatus);
    if (!result.success) {
      result.errors.forEach((err) => UI.showToast('Error', err, 'error'));
      return;
    }

    UI.showToast(
      'Estado actualizado',
      `La reserva ahora está en estado: ${UI.statusLabel(newStatus)}.`,
      'success'
    );
    this.refreshAdminViews();
  },

  refreshClientViews() {
    const user = Auth.getCurrentUser();
    if (!user) return;

    const reservations = Reservations.getByUser(user.id);
    UI.renderClientReservations(reservations, user.id);

    const notifs = Notifications.getForUser(user);
    UI.renderNotifications(notifs, 'client-notifications');
    UI.updateNotificationBadge(user, 'notif-badge-client');
  },

  refreshAdminViews() {
    const user = Auth.getCurrentUser();
    if (!user) return;

    const today = new Date();
    document.getElementById('admin-today-label').textContent = today.toLocaleDateString('es-CO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    this.refreshAdminToday();
    UI.renderAdminReservations(Reservations.getAllSorted(), 'admin-all-list');

    const notifs = Notifications.getForUser(user);
    UI.renderNotifications(notifs, 'admin-notifications');
    UI.updateNotificationBadge(user, 'notif-badge-admin');
  },

  refreshAdminToday() {
    const status = document.getElementById('filter-status').value;
    const clientName = document.getElementById('filter-client').value;
    let list = Reservations.getTodayReservations();
    list = Reservations.filterReservations(list, { status, clientName });
    UI.renderAdminReservations(list, 'admin-today-list');
  },

  handleLogout() {
    Auth.logout();
    UI.showView('view-auth');
    UI.switchAuthPanel('login');
    UI.showToast('Sesión cerrada', 'Ha cerrado sesión correctamente.', 'info');
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
