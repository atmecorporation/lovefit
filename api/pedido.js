// Registra un pedido cuando el cliente pulsa "Pedir por WhatsApp".
// Los precios y nombres se toman del catálogo del servidor, no de lo que mande el navegador.
const { catalogo } = require("./_catalogo");
const { mesDe, modificarMes } = require("./_pedidos");

const porIP = new Map(); // freno simple: máximo 20 pedidos por hora por IP

function responder(res, estado, datos) {
  res.statusCode = estado;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(datos));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return responder(res, 405, { error: "Método no permitido" });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch (e) { return responder(res, 400, { error: "Pedido inválido." }); }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0];
  const ahora = Date.now(), reg = (porIP.get(ip) || []).filter((t) => ahora - t < 3600e3);
  if (reg.length >= 20) return responder(res, 429, { error: "Demasiados pedidos." });

  const codigo = String(body.codigo || "");
  if (!/^LF-[A-Z0-9]{4,8}$/.test(codigo)) return responder(res, 400, { error: "Código inválido." });
  const pedidos = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
  if (!pedidos.length) return responder(res, 400, { error: "Pedido vacío." });

  try {
    const indice = {};
    (await catalogo(req)).forEach((g) => (g.items || []).forEach((it) => { indice[it.id] = it; }));

    const items = [];
    for (const x of pedidos) {
      const it = indice[x && x.id];
      const q = Math.floor(Number(x && x.q));
      if (!it || !(q >= 1 && q <= 99)) continue;
      const opciones = Array.isArray(it.v) ? it.v : [];
      const v = typeof x.v === "string" && opciones.includes(x.v) ? x.v : "";
      if (opciones.length && !v) continue; // opción que ya no existe
      items.push({ id: it.id, n: it.n, v, q, p: it.p });
    }
    if (!items.length) return responder(res, 400, { error: "Sin productos válidos." });

    // datos de entrega y pago que escribió el cliente (texto corto, sin formato)
    const c = body.cliente && typeof body.cliente === "object" ? body.cliente : {};
    const texto = (v, max) => String(typeof v === "string" ? v : "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
    const cliente = {
      nombre: texto(c.nombre, 60), lugar: texto(c.lugar, 60), direccion: texto(c.direccion, 120),
      pago: ["Yape", "Plin", "Transferencia"].includes(c.pago) ? c.pago : "", nota: texto(c.nota, 200)
    };

    const fecha = new Date();
    const pedido = {
      codigo, fecha: fecha.toISOString(), cliente, items,
      total: items.reduce((s, i) => s + i.p * i.q, 0), estado: "nuevo"
    };
    await modificarMes(mesDe(fecha), (lista) => lista.some((p) => p.codigo === codigo) ? lista : lista.concat(pedido));
    reg.push(ahora); porIP.set(ip, reg);
    return responder(res, 200, { ok: true });
  } catch (e) {
    return responder(res, 500, { error: e.message || "Error del servidor." });
  }
};
