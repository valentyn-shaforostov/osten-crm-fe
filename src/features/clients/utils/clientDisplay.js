export function userDisplayName(user) {
  return [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email || "Невідомий співробітник";
}
