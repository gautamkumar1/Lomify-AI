import Cookies from "js-cookie";
import toast from "react-hot-toast";

/** Keys used by ChatContext sessionStorage — clear on forced sign-out to avoid API calls on /auth */
const CHAT_SESSION_KEYS = ["active_conversation_id", "recent_conversation_ids"];

function clearChatSessionStorage() {
  try {
    CHAT_SESSION_KEYS.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

/**
 * Clear auth cookies and send user to sign-in after session loss (revoked / expired).
 * @param {{ notice?: string }} [opts] — optional `notice` query for /auth (e.g. session_ended)
 */
export function isOnSignInRoute() {
  if (typeof window === "undefined") return false;
  const p = window.location.pathname || "";
  return p === "/auth" || p.startsWith("/auth/");
}

/** Full redirect to /auth; skip if already there (avoids reload loops when guest pages get 401). */
export function redirectToAuthUnlessOnSignIn(opts = {}) {
  if (isOnSignInRoute()) return;
  redirectToAuth(opts);
}

export function redirectToAuth(opts = {}) {
  const { notice = "session_ended" } = opts;
  // Clear API error toasts ("Not authenticated", etc.) so they don't stack with /auth notice
  toast.dismiss();
  Cookies.remove("access_token", { path: "/" });
  Cookies.remove("refresh_token", { path: "/" });
  Cookies.remove("is_admin", { path: "/" });
  clearChatSessionStorage();
  if (typeof window !== "undefined") {
    const q = notice ? `?notice=${encodeURIComponent(notice)}` : "";
    window.location.href = `/auth${q}`;
  }
}
