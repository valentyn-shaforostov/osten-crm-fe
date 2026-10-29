export const endpoints = {
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    me: "/auth/me",
    csrf: "/auth/csrf",
    changePassword: "/auth/change-password",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    acceptInvitation: "/auth/accept-invitation",
    sessions: "/auth/sessions",
    logoutAll: "/auth/logout-all",
  },
  users: "/users",
  roles: "/roles",
  permissions: "/permissions",
  clients: "/clients",
};
