const Reservations = {
  getTables() {
    return CONFIG.DEFAULT_TABLES;
  },

  getTableById(id) {
    return this.getTables().find((t) => t.id === id);
  },

  isTableAvailable(tableId, date, time, excludeReservationId) {
    const reservations = Storage.getReservations().filter(
      (r) =>
        r.tableId === tableId &&
        r.date === date &&
        r.time === time &&
        r.status !== CONFIG.RESERVATION_STATUS.CANCELADA &&
        r.id !== excludeReservationId
    );
    return reservations.length === 0;
  },

  searchAvailability({ date, time, guests }) {
    const guestCount = parseInt(guests, 10);
    return this.getTables()
      .filter((t) => t.capacity >= guestCount)
      .map((table) => ({
        ...table,
        available: this.isTableAvailable(table.id, date, time)
      }))
      .filter((t) => t.available);
  },

  createReservation({ user, tableId, date, time, guests, notes, quickPay }) {
    const table = this.getTableById(tableId);
    if (!table) {
      return { success: false, errors: ['Mesa no encontrada.'] };
    }

    if (!this.isTableAvailable(tableId, date, time)) {
      return { success: false, errors: ['La mesa ya no está disponible para esa fecha y hora.'] };
    }

    const reservation = {
      id: `res-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      tableId: table.id,
      tableNumber: table.number,
      tableZone: table.zone,
      date,
      time,
      guests: parseInt(guests, 10),
      status: CONFIG.RESERVATION_STATUS.ACTIVA,
      paymentStatus: quickPay ? 'pagado' : 'pendiente',
      notes: notes || '',
      createdAt: new Date().toISOString()
    };

    const reservations = Storage.getReservations();
    reservations.push(reservation);
    Storage.saveReservations(reservations);

    Notifications.add({
      userId: user.id,
      role: CONFIG.ROLES.CLIENTE,
      title: 'Reserva confirmada',
      message: `Mesa ${table.number} (${table.zone}) el ${UI.formatDate(date)} a las ${time} para ${guests} personas.`
    });

    Notifications.add({
      userId: 'all-admins',
      role: CONFIG.ROLES.ADMIN,
      title: 'Nueva reserva',
      message: `${user.name} reservó mesa ${table.number} para el ${UI.formatDate(date)} a las ${time}.`
    });

    return { success: true, reservation };
  },

  cancelReservation(reservationId, userId) {
    const reservations = Storage.getReservations();
    const index = reservations.findIndex((r) => r.id === reservationId);
    if (index === -1) {
      return { success: false, errors: ['Reserva no encontrada.'] };
    }

    const reservation = reservations[index];
    if (reservation.userId !== userId) {
      return { success: false, errors: ['No tiene permiso para cancelar esta reserva.'] };
    }

    if (reservation.status === CONFIG.RESERVATION_STATUS.CANCELADA) {
      return { success: false, errors: ['Esta reserva ya está cancelada.'] };
    }

    reservation.status = CONFIG.RESERVATION_STATUS.CANCELADA;
    reservation.cancelledAt = new Date().toISOString();
    reservations[index] = reservation;
    Storage.saveReservations(reservations);

    Notifications.add({
      userId: reservation.userId,
      role: CONFIG.ROLES.CLIENTE,
      title: 'Reserva cancelada',
      message: `Su reserva de mesa ${reservation.tableNumber} para el ${UI.formatDate(reservation.date)} ha sido cancelada.`
    });

    return { success: true, reservation };
  },

  updateStatus(reservationId, newStatus) {
    const valid = Object.values(CONFIG.RESERVATION_STATUS);
    if (!valid.includes(newStatus)) {
      return { success: false, errors: ['Estado no válido.'] };
    }

    const reservations = Storage.getReservations();
    const index = reservations.findIndex((r) => r.id === reservationId);
    if (index === -1) {
      return { success: false, errors: ['Reserva no encontrada.'] };
    }

    const reservation = reservations[index];
    const oldStatus = reservation.status;
    reservation.status = newStatus;
    reservation.updatedAt = new Date().toISOString();
    reservations[index] = reservation;
    Storage.saveReservations(reservations);

    Notifications.add({
      userId: reservation.userId,
      role: CONFIG.ROLES.CLIENTE,
      title: 'Estado de reserva actualizado',
      message: `Su reserva del ${UI.formatDate(reservation.date)} cambió de "${oldStatus}" a "${newStatus}".`
    });

    return { success: true, reservation };
  },

  getByUser(userId) {
    return Storage.getReservations()
      .filter((r) => r.userId === userId)
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  },

  getTodayReservations() {
    const today = new Date().toISOString().split('T')[0];
    return Storage.getReservations()
      .filter((r) => r.date === today)
      .sort((a, b) => a.time.localeCompare(b.time));
  },

  getAllSorted() {
    return Storage.getReservations().sort((a, b) => {
      const da = `${a.date}${a.time}`;
      const db = `${b.date}${b.time}`;
      return db.localeCompare(da);
    });
  },

  filterReservations(reservations, { status, clientName }) {
    return reservations.filter((r) => {
      const matchStatus = !status || r.status === status;
      const matchClient =
        !clientName ||
        r.userName.toLowerCase().includes(clientName.toLowerCase().trim());
      return matchStatus && matchClient;
    });
  }
};

const Notifications = {
  add({ userId, role, title, message }) {
    const list = Storage.getNotifications();
    list.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      role,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString()
    });
    Storage.saveNotifications(list);
  },

  getForUser(user) {
    return Storage.getNotifications().filter(
      (n) =>
        n.userId === user.id ||
        (user.role === CONFIG.ROLES.ADMIN &&
          (n.role === CONFIG.ROLES.ADMIN || n.userId === 'all-admins'))
    );
  },

  markAllRead(user) {
    const list = Storage.getNotifications();
    list.forEach((n) => {
      const belongs =
        n.userId === user.id ||
        (user.role === CONFIG.ROLES.ADMIN &&
          (n.role === CONFIG.ROLES.ADMIN || n.userId === 'all-admins'));
      if (belongs) n.read = true;
    });
    Storage.saveNotifications(list);
  },

  unreadCount(user) {
    return this.getForUser(user).filter((n) => !n.read).length;
  }
};
