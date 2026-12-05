import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "nova_admin";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

export function adminConfigurationError() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
    return "Admin prijava još nije podešena u Vercel-u.";
  }
  if (process.env.ADMIN_PASSWORD.length < 16 || process.env.SESSION_SECRET.length < 32) {
    return "U Vercel-u postavite admin lozinku od najmanje 16 znakova i SESSION_SECRET od najmanje 32 znaka.";
  }
  return "";
}

export function hasAdminConfiguration() {
  return !adminConfigurationError();
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function sessionSignature(expiresAt) {
  return createHmac("sha256", process.env.SESSION_SECRET)
    .update(expiresAt)
    .digest("base64url");
}

function getCookies(request) {
  return Object.fromEntries(
    (request.headers.cookie || "")
      .split(";")
      .map((cookie) => cookie.trim().split("="))
      .filter(([name, value]) => name && value)
      .map(([name, ...value]) => [name, value.join("=")])
  );
}

export function isAdmin(request) {
  if (!hasAdminConfiguration()) return false;
  const token = getCookies(request)[COOKIE_NAME];
  if (!token) return false;

  const [expiresAt, signature] = token.split(".");
  if (!expiresAt || !signature || Number(expiresAt) <= Date.now()) return false;
  return safeEqual(signature, sessionSignature(expiresAt));
}

export function createAdminSession(response) {
  const expiresAt = String(Date.now() + SESSION_DURATION);
  const token = `${expiresAt}.${sessionSignature(expiresAt)}`;
  const secure = process.env.VERCEL === "1" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_DURATION / 1000}${secure}`
  );
}

export function clearAdminSession(response) {
  const secure = process.env.VERCEL === "1" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${secure}`
  );
}

export function isSameOrigin(request) {
  const origin = request.headers.origin;
  const host = request.headers["x-forwarded-host"] || request.headers.host;
  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function sendJson(response, status, payload) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(payload));
}

export function requireAdmin(request, response) {
  const configurationError = adminConfigurationError();
  if (configurationError) {
    sendJson(response, 503, { error: configurationError });
    return false;
  }
  if (!isAdmin(request)) {
    sendJson(response, 401, { error: "Prijavite se kao administrator." });
    return false;
  }
  return true;
}

export function requireSameOrigin(request, response) {
  if (!isSameOrigin(request)) {
    sendJson(response, 403, { error: "Zahtjev nije dozvoljen." });
    return false;
  }
  return true;
}

export function passwordsMatch(providedPassword) {
  return safeEqual(providedPassword, process.env.ADMIN_PASSWORD);
}
