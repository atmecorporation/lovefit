// Panel /admin: login, guardar catálogo y subir fotos a Vercel Blob.
const { put } = require("@vercel/blob");
const { claveCorrecta, crearSesion, sesionValida } = require("./_auth");
const { RUTA_CATALOGO, tokenBlob, urlCatalogo } = require("./_blob");
const intentos = new Map(); // freno simple contra adivinar la contraseña

function responder(res, estado, datos) {
  res.statusCode = estado;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(datos));
}

function validarGrupos(grupos) {
  if (!Array.isArray(grupos) || !grupos.length) return "Catálogo vacío o inválido.";
  for (const g of grupos) {
    if (!g || typeof g.id !== "string" || !Array.isArray(g.items)) return "Categoría inválida.";
    for (const it of g.items) {
      if (!it || typeof it.id !== "string" || !/^[a-z0-9-]+$/.test(it.id)) return "Producto con id inválido.";
      if (typeof it.n !== "string" || !it.n.trim()) return "Hay un producto sin nombre.";
      if (!Number.isInteger(it.p) || it.p <= 0) return `"${it.n}" no tiene precio válido.`;
    }
  }
  return "";
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return responder(res, 405, { error: "Método no permitido" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});

  try {
    if (body.accion === "login") {
      const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0];
      const reg = intentos.get(ip) || { n: 0, hasta: 0 };
      if (reg.hasta > Date.now()) return responder(res, 429, { error: "Demasiados intentos. Espera unos minutos." });
      if (!claveCorrecta(body.clave)) {
        reg.n += 1;
        if (reg.n >= 5) { reg.n = 0; reg.hasta = Date.now() + 5 * 60 * 1000; }
        intentos.set(ip, reg);
        return responder(res, 401, { error: "Contraseña incorrecta." });
      }
      intentos.delete(ip);
      return responder(res, 200, { sesion: crearSesion() });
    }

    if (!sesionValida(body.sesion)) return responder(res, 401, { error: "Tu sesión venció. Vuelve a entrar." });

    if (body.accion === "verificar") return responder(res, 200, { ok: true });

    if (body.accion === "foto") {
      const id = String(body.id || "").replace(/[^a-z0-9-]/g, "") || "producto";
      const tipo = body.tipo === "image/jpeg" ? "image/jpeg" : "image/webp";
      const datos = Buffer.from(String(body.base64 || ""), "base64");
      if (!datos.length || datos.length > 4 * 1024 * 1024) return responder(res, 400, { error: "Foto vacía o muy pesada." });
      const blob = await put(`fotos/${id}.${tipo === "image/jpeg" ? "jpg" : "webp"}`, datos, {
        access: "public", token: tokenBlob(), addRandomSuffix: true, contentType: tipo
      });
      return responder(res, 200, { url: blob.url });
    }

    if (body.accion === "guardar") {
      const error = validarGrupos(body.grupos);
      if (error) return responder(res, 400, { error });
      const json = JSON.stringify(body.grupos);
      const blob = await put(RUTA_CATALOGO, json, {
        access: "public", token: tokenBlob(), addRandomSuffix: false, allowOverwrite: true,
        contentType: "application/json", cacheControlMaxAge: 60
      });
      // Copia de respaldo con fecha, por si hay que volver atrás.
      await put("catalogo/respaldos/" + new Date().toISOString().replace(/[:.]/g, "-") + ".json", json, {
        access: "public", token: tokenBlob(), addRandomSuffix: true, contentType: "application/json"
      });
      const esperada = urlCatalogo();
      return responder(res, 200, { ok: true, aviso: esperada && esperada !== blob.url ? "Define CATALOGO_URL=" + blob.url + " en Vercel." : "" });
    }

    return responder(res, 400, { error: "Acción desconocida." });
  } catch (e) {
    return responder(res, 500, { error: e.message || "Error del servidor." });
  }
};
