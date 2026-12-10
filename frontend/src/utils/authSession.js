const ACCESS_TOKEN_KEY = "token";
const USER_KEY = "user";
const REFRESH_COOKIE_KEY = "refreshToken";
const AUTH_CHANNEL_NAME = "coffeebot_auth_sync";
const AUTH_SYNC_STORAGE_KEY = "coffeebot_auth_sync_event";
// Refresh token mỗi 13 phút (giữ 2 phút buffer trước 15 phút hết hạn)
const REFRESH_INTERVAL_MS = 13 * 60 * 1000;
// Time buffer để detect token sắp hết hạn (60 giây)
const TOKEN_EXPIRY_BUFFER_SECONDS = 60;
const REFRESH_COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

export const AUTH_SYNC_EVENTS = {
  SESSION_UPDATED: "SESSION_UPDATED",
  LOGOUT: "LOGOUT",
  PASSWORD_RESET_COMPLETED: "PASSWORD_RESET_COMPLETED",
};

let refreshTimerId = null;
let sharedAuthChannel = null;

const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

const getAuthChannel = () => {
  if (!isBrowser() || typeof window.BroadcastChannel !== "function") {
    return null;
  }
  if (!sharedAuthChannel) {
    sharedAuthChannel = new window.BroadcastChannel(AUTH_CHANNEL_NAME);
  }
  return sharedAuthChannel;
};

const createSyncEventPayload = (type) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  type,
  timestamp: Date.now(),
});

/**
 * Phát sự kiện đồng bộ phiên xác thực tới các tab đang mở cùng origin.
 */
export const broadcastAuthEvent = (type, { mirrorToStorage = false } = {}) => {
  if (!isBrowser() || !type) return;

  const eventPayload = createSyncEventPayload(type);
  const channel = getAuthChannel();
  if (channel) {
    try {
      channel.postMessage(eventPayload);
    } catch (error) {
      console.error("Failed to broadcast auth sync event", error);
    }
  }

  if (mirrorToStorage) {
    try {
      localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(eventPayload));
    } catch (error) {
      console.error("Failed to write auth sync storage marker", error);
    }
  }
};

/**
 * Lắng nghe thay đổi đăng nhập / đăng xuất / đặt lại mật khẩu từ các tab khác.
 */
export const subscribeAuthSync = (onEvent) => {
  if (!isBrowser() || typeof onEvent !== "function") {
    return () => {};
  }

  const handledIds = new Set();
  const dispatch = (eventPayload) => {
    if (!eventPayload?.type) return;
    if (eventPayload.id) {
      if (handledIds.has(eventPayload.id)) return;
      handledIds.add(eventPayload.id);
      if (handledIds.size > 50) {
        const firstId = handledIds.values().next().value;
        handledIds.delete(firstId);
      }
    }
    onEvent(eventPayload);
  };

  const channel = getAuthChannel();
  const handleChannelMessage = (event) => {
    dispatch(event?.data);
  };

  const handleStorage = (event) => {
    if (event.key === AUTH_SYNC_STORAGE_KEY && event.newValue) {
      try {
        dispatch(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed sync marker
      }
      return;
    }

    if (event.key === ACCESS_TOKEN_KEY) {
      if (event.newValue) {
        dispatch({ type: AUTH_SYNC_EVENTS.SESSION_UPDATED, timestamp: Date.now() });
      } else {
        dispatch({ type: AUTH_SYNC_EVENTS.LOGOUT, timestamp: Date.now() });
      }
      return;
    }

    if (event.key === USER_KEY && event.newValue && getAccessToken()) {
      dispatch({ type: AUTH_SYNC_EVENTS.SESSION_UPDATED, timestamp: Date.now() });
    }
  };

  channel?.addEventListener("message", handleChannelMessage);
  window.addEventListener("storage", handleStorage);

  return () => {
    channel?.removeEventListener("message", handleChannelMessage);
    window.removeEventListener("storage", handleStorage);
  };
};

export const getAccessToken = () =>
  isBrowser() ? localStorage.getItem(ACCESS_TOKEN_KEY) : null;

export const setAccessToken = (token) => {
  if (!isBrowser()) return;
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
    return;
  }
  localStorage.removeItem(ACCESS_TOKEN_KEY);
};

export const getStoredUser = () => {
  if (!isBrowser()) return null;
  const rawUser = localStorage.getItem(USER_KEY);
  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser);
  } catch (error) {
    console.error("Failed to parse stored user", error);
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

export const setStoredUser = (user) => {
  if (!isBrowser()) return;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return;
  }
  localStorage.removeItem(USER_KEY);
};

export const getRefreshToken = () => {
  if (!isBrowser()) return null;

  const cookieValue = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${REFRESH_COOKIE_KEY}=`));

  if (!cookieValue) return null;
  return decodeURIComponent(cookieValue.split("=").slice(1).join("="));
};

export const setRefreshToken = (refreshToken) => {
  if (!isBrowser()) return;

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${REFRESH_COOKIE_KEY}=${encodeURIComponent(refreshToken)}; Max-Age=${REFRESH_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
};

export const clearRefreshToken = () => {
  if (!isBrowser()) return;
  document.cookie = `${REFRESH_COOKIE_KEY}=; Max-Age=0; Path=/; SameSite=Lax`;
};

export const persistSession = (
  { accessToken, refreshToken, user } = {},
  { broadcast = true } = {},
) => {
  if (accessToken) {
    setAccessToken(accessToken);
  }

  if (refreshToken) {
    setRefreshToken(refreshToken);
  }

  if (user) {
    setStoredUser(user);
  }

  if (broadcast && (accessToken || user)) {
    broadcastAuthEvent(AUTH_SYNC_EVENTS.SESSION_UPDATED);
  }
};

export const clearSession = ({ broadcast = true } = {}) => {
  cancelScheduledRefresh();
  setAccessToken(null);
  setStoredUser(null);
  clearRefreshToken();

  if (broadcast) {
    broadcastAuthEvent(AUTH_SYNC_EVENTS.LOGOUT);
  }
};

export const cancelScheduledRefresh = () => {
  if (refreshTimerId) {
    window.clearTimeout(refreshTimerId);
    refreshTimerId = null;
  }
};

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== "string") return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    return JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
  } catch (error) {
    console.error("Error decoding JWT payload", error);
    return null;
  }
};

/**
 * Kiểm tra access token còn hạn sử dụng (chưa hết exp).
 */
export const isTokenValid = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 > Date.now();
};

/**
 * Kiểm tra xem token có sắp hết hạn không (trong 60 giây)
 * @param {string} token - Access token (JWT)
 * @returns {boolean} - true nếu token sắp hết hạn
 */
export const isTokenExpiringSoon = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;

  const expiryTime = payload.exp * 1000;
  const timeUntilExpiry = expiryTime - Date.now();
  return timeUntilExpiry < TOKEN_EXPIRY_BUFFER_SECONDS * 1000;
};

export const scheduleTokenRefresh = (refreshHandler) => {
  if (!isBrowser()) return;

  cancelScheduledRefresh();

  if (!getRefreshToken() || typeof refreshHandler !== "function") {
    return;
  }

  refreshTimerId = window.setTimeout(async () => {
    try {
      await refreshHandler();
    } catch (error) {
      console.error("Scheduled token refresh failed", error);
    }
  }, REFRESH_INTERVAL_MS);
};
