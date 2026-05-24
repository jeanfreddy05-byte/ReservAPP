const Storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  getUsers() {
    return this.get(CONFIG.STORAGE_KEYS.users) || [];
  },

  saveUsers(users) {
    this.set(CONFIG.STORAGE_KEYS.users, users);
  },

  getReservations() {
    return this.get(CONFIG.STORAGE_KEYS.reservations) || [];
  },

  saveReservations(reservations) {
    this.set(CONFIG.STORAGE_KEYS.reservations, reservations);
  },

  getNotifications() {
    return this.get(CONFIG.STORAGE_KEYS.notifications) || [];
  },

  saveNotifications(notifications) {
    this.set(CONFIG.STORAGE_KEYS.notifications, notifications);
  },

  initDemoData() {
    if (this.get(CONFIG.STORAGE_KEYS.initialized)) return;

    this.saveUsers(CONFIG.DEMO_USERS.map((u) => ({ ...u })));

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const formatDate = (d) => d.toISOString().split('T')[0];

    this.saveReservations([
      {
        id: 'res-demo-1',
        userId: 'client-1',
        userName: 'María García',
        userEmail: 'cliente@demo.com',
        tableId: 't3',
        tableNumber: 3,
        tableZone: 'Salón',
        date: formatDate(today),
        time: '19:00',
        guests: 4,
        status: CONFIG.RESERVATION_STATUS.CONFIRMADA,
        paymentStatus: 'pagado',
        notes: '',
        createdAt: new Date().toISOString()
      },
      {
        id: 'res-demo-2',
        userId: 'client-1',
        userName: 'María García',
        userEmail: 'cliente@demo.com',
        tableId: 't1',
        tableNumber: 1,
        tableZone: 'Terraza',
        date: formatDate(tomorrow),
        time: '20:30',
        guests: 2,
        status: CONFIG.RESERVATION_STATUS.ACTIVA,
        paymentStatus: 'pendiente',
        notes: 'Mesa cerca a la ventana',
        createdAt: new Date().toISOString()
      }
    ]);

    this.saveNotifications([
      {
        id: 'notif-1',
        userId: 'client-1',
        role: 'cliente',
        title: 'Bienvenida a ReservAPP',
        message: 'Tu cuenta está lista. Puedes buscar disponibilidad y crear tu primera reserva.',
        read: false,
        createdAt: new Date().toISOString()
      }
    ]);

    this.set(CONFIG.STORAGE_KEYS.initialized, true);
  }
};
