
export function setUserSession({ token, user, role, theme }) {
    if (token) sessionStorage.setItem("token", token);
    if (user) sessionStorage.setItem("user", JSON.stringify(user));
    if (role) sessionStorage.setItem("role", role);
    if (theme) sessionStorage.setItem("theme", theme);
}

export function getUserFromSession() {
    const user = sessionStorage.getItem("user");
    return user ? JSON.parse(user) : null;
}

export function getTokenFromSession() {
    return sessionStorage.getItem("token") || null;
}

export function getRoleFromSession() {
    return sessionStorage.getItem("role") || null;
}

export function getThemeFromSession() {
    return sessionStorage.getItem("theme") || "light";
}

export function clearUserSession() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("theme");
}
