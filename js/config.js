const CONFIG = {
  APP_NAME: 'ReservAPP',
  TOKEN_KEY: 'reservapp_token',
  SESSION_HOURS: 8,
  STORAGE_KEYS: {
    users: 'reservapp_users',
    reservations: 'reservapp_reservations',
    notifications: 'reservapp_notifications',
    initialized: 'reservapp_initialized'
  },
  ROLES: {
    CLIENTE: 'cliente',
    ADMIN: 'admin'
  },
  RESERVATION_STATUS: {
    ACTIVA: 'activa',
    CONFIRMADA: 'confirmada',
    CANCELADA: 'cancelada',
    COMPLETADA: 'completada'
  },
  RESTAURANT: {
    name: 'La Mesa Dorada',
    openHour: 12,
    closeHour: 22,
    slotMinutes: 90
  },
  DEFAULT_TABLES: [
    { id: 't1', number: 1, capacity: 2, zone: 'Terraza' },
    { id: 't2', number: 2, capacity: 2, zone: 'Salón' },
    { id: 't3', number: 3, capacity: 4, zone: 'Salón' },
    { id: 't4', number: 4, capacity: 4, zone: 'Ventana' },
    { id: 't5', number: 5, capacity: 4, zone: 'Salón' },
    { id: 't6', number: 6, capacity: 6, zone: 'Privado' },
    { id: 't7', number: 7, capacity: 6, zone: 'Salón' },
    { id: 't8', number: 8, capacity: 8, zone: 'Eventos' }
  ],
  DEMO_USERS: [
    {
      id: 'admin-1',
      name: 'Administrador ReservAPP',
      email: 'admin@reservapp.com',
      password: 'admin123',
      role: 'admin'
    },
    {
      id: 'client-1',
      name: 'María García',
      email: 'cliente@demo.com',
      password: 'cliente123',
      role: 'cliente'
    }
  ]
};
