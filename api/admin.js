import {
  clearAdminSession,
  createAdminSession,
  adminConfigurationError,
  isAdmin,
  isSameOrigin,
  passwordsMatch,
  sendJson
} from "../lib/admin-auth.js";

export default function handler(request, response) {
  const configurationError = adminConfigurationError();
  if (configurationError) {
    sendJson(response, 503, { error: configurationError });
    return;
  }

  if (request.method === "GET") {
    const authenticated = isAdmin(request);
    sendJson(response, 200, { authenticated });
    return;
  }

  if (request.method === "DELETE") {
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { error: "Zahtjev nije dozvoljen." });
      return;
    }
    clearAdminSession(response);
    sendJson(response, 200, { authenticated: false });
    return;
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST, DELETE");
    sendJson(response, 405, { error: "Metod nije podržan." });
    return;
  }

  if (!isSameOrigin(request)) {
    sendJson(response, 403, { error: "Zahtjev nije dozvoljen." });
    return;
  }

  const { email, password } = request.body || {};
  const expectedEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const suppliedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const suppliedPassword = typeof password === "string" ? password : "";

  if (suppliedEmail !== expectedEmail || !passwordsMatch(suppliedPassword)) {
    sendJson(response, 401, { error: "E-pošta ili lozinka nijesu ispravne." });
    return;
  }

  createAdminSession(response);
  sendJson(response, 200, { authenticated: true });
}
