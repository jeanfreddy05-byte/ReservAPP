const Auth = {
  generateToken(user) {
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      iat: Date.now(),
      exp: Date.now() + CONFIG.SESSION_HOURS * 60 * 60 * 1000
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  },

  parseToken(token) {
    try {
      const payload = JSON.parse(decodeURIComponent(escape(atob(token))));
      if (!payload.exp || Date.now() > payload.exp) return null;
      return payload;
    } catch {
      return null;
    }
  },

  getSession() {
    const token = localStorage.getItem(CONFIG.TOKEN_KEY);
    if (!token) return null;
    return this.parseToken(token);
  },

  setSession(user) {
    const token = this.generateToken(user);
    localStorage.setItem(CONFIG.TOKEN_KEY, token);
    return token;
  },

  clearSession() {
    localStorage.removeItem(CONFIG.TOKEN_KEY);
  },

  findUserByEmail(email) {
    return Storage.getUsers().find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
  },

  validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  register({ name, email, password, role }) {
    const errors = [];

    if (!name || name.trim().length < 3) {
      errors.push('El nombre debe tener al menos 3 caracteres.');
    }
    if (!this.validateEmail(email)) {
      errors.push('Ingrese un correo electrónico válido.');
    }
    if (!password || password.length < 6) {
      errors.push('La contraseña debe tener al menos 6 caracteres.');
    }
    if (role === CONFIG.ROLES.ADMIN) {
      errors.push('No se puede registrar como administrador desde esta pantalla.');
    }

    if (errors.length) return { success: false, errors };

    const users = Storage.getUsers();
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase().trim())) {
      return {
        success: false,
        errors: ['El correo electrónico ya está registrado. Use otro email o inicie sesión.']
      };
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: CONFIG.ROLES.CLIENTE
    };

    users.push(newUser);
    Storage.saveUsers(users);

    Notifications.add({
      userId: newUser.id,
      role: CONFIG.ROLES.CLIENTE,
      title: 'Registro exitoso',
      message: `Bienvenido/a ${newUser.name}. Tu cuenta ha sido creada correctamente.`
    });

    return { success: true, user: newUser };
  },

  login(email, password) {
    if (!this.validateEmail(email)) {
      return { success: false, errors: ['Ingrese un correo electrónico válido.'] };
    }

    const user = this.findUserByEmail(email);
    if (!user || user.password !== password) {
      return {
        success: false,
        errors: ['Credenciales incorrectas. Verifique su correo y contraseña.']
      };
    }

    this.setSession(user);
    return { success: true, user };
  },

  logout() {
    this.clearSession();
  },

  getCurrentUser() {
    const session = this.getSession();
    if (!session) return null;
    const user = Storage.getUsers().find((u) => u.id === session.sub);
    if (!user) {
      this.clearSession();
      return null;
    }
    return { ...user, session };
  },

  requireAuth(allowedRoles) {
    const user = this.getCurrentUser();
    if (!user) return null;
    if (allowedRoles && !allowedRoles.includes(user.role)) return null;
    return user;
  }
};
