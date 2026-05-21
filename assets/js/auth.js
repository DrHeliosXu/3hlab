const SESSION_KEY = "hx-lab-session";

export function createPreviewSession(username) {
  const payload = {
    username: username || "guest",
    role: "Preview access",
    createdAt: new Date().toISOString(),
    source: "preview-json"
  };
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  return payload;
}

export function getSession() {
  const raw = window.sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearSession() {
  window.sessionStorage.removeItem(SESSION_KEY);
}

export function hasSession() {
  return Boolean(getSession());
}
