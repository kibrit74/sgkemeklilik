const authBaseUrl = String(import.meta.env.VITE_AUTH_BASE_URL || "").replace(/\/$/, "");

export const googleAuthUrl = `${authBaseUrl}/auth/google`;
