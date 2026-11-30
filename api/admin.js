// Panel /admin: login, guardar catálogo y subir fotos a Vercel Blob.
const { claveCorrecta } = require("./_auth");
const { RUTA_CATALOGO, RUTA_TEXTOS, guardar, list } = require("./_blob");
const { limpiarTextos } = require("./_textos");
const { ESTADOS, mesDe, leerMes, modificarMes } = require("./_pedidos");
const { catalogo } = require("./_catalogo");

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
    if (!g || typeof g.id !== "string" || !/^[a-z0-9-]+$/.test(g.id) || !Array.isArray(g.items)) return "Categoría inválida.";
    if (typeof g.nombre !== "string" || !g.nombre.trim()) return "Hay una categoría sin nombre.";
    // el color se inserta en el estilo de la tienda: solo se aceptan #rrggbb o var(--nombre)
    const colorOk = (c) => c == null || /^#[0-9a-f]{6}$/i.test(c) || /^var\(--[a-z-]+\)$/.test(c);
    if (!colorOk(g.color) || !colorOk(g.hex)) return `Color inválido en "${g.nombre}".`;
    if (g.menu != null && !["productos", "novedades"].includes(g.menu)) return "Menú inválido.";
    if (g.badge != null && !["", "NUEVO", "PACK"].includes(g.badge)) return "Etiqueta inválida.";
    if (g.cols != null && ![2, 3, 4].includes(g.cols)) return "Columnas inválidas.";
    for (const it of g.items) {
      if (!it || typeof it.id !== "string" || !/^[a-z0-9-]+$/.test(it.id)) return "Producto con id inválido.";
      if (typeof it.n !== "string" || !it.n.trim()) return "Hay un producto sin nombre.";
      if (!Number.isInteger(it.p) || it.p <= 0) return `"${it.n}" no tiene precio válido.`;
      if (it.e != null && !["", "ultimas", "agotado"].includes(it.e)) return `Disponibilidad inválida en "${it.n}".`;
      // las fotos se insertan en la tienda: solo rutas propias (fotos del repo o subidas desde el panel)
      const fotoOk = (f) => typeof f === "string" && (/^fotos\/[A-Za-z0-9._-]+$/.test(f) || /^\/api\/foto\?p=fotos%2F[A-Za-z0-9._%-]+$/.test(f));
      if (it.f != null && !fotoOk(it.f)) return `Foto inválida en "${it.n}".`;
      if (it.fs != null && (!Array.isArray(it.fs) || it.fs.length > 8 || !it.fs.every(fotoOk))) return `Fotos extra inválidas en "${it.n}".`;
      if (it.vt != null && (typeof it.vt !== "string" || it.vt.length > 30)) return `Nombre de opción inválido en "${it.n}".`;
      if (it.v != null && (!Array.isArray(it.v) || it.v.length > 30 || it.v.some((x) => typeof x !== "string" || !x.trim() || x.length > 40))) return `Opciones inválidas en "${it.n}".`;
    }
  }
  return "";
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return responder(res, 405, { error: "Método no permitido" });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch (e) { return responder(res, 400, { error: "Pedido inválido." }); }

  // Cada pedido trae la contraseña; se limita a 5 fallos cada 5 minutos por IP.
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0];
  const reg = intentos.get(ip) || { n: 0, hasta: 0 };
  if (reg.hasta > Date.now()) return responder(res, 429, { error: "Demasiados intentos. Espera unos minutos." });
  if (!claveCorrecta(body.sesion)) {
    reg.n += 1;
    if (reg.n >= 5) { reg.n = 0; reg.hasta = Date.now() + 5 * 60 * 1000; }
    intentos.set(ip, reg);
    return responder(res, 401, { error: "Contraseña incorrecta." });
  }
  intentos.delete(ip);

  try {
    if (body.accion === "login") return responder(res, 200, { ok: true });

    if (body.accion === "foto") {
      const id = String(body.id || "").replace(/[^a-z0-9-]/g, "") || "producto";
      const jpg = body.tipo === "image/jpeg";
      const datos = Buffer.from(String(body.base64 || ""), "base64");
      if (!datos.length || datos.length > 4 * 1024 * 1024) return responder(res, 400, { error: "Foto vacía o muy pesada." });
      const blob = await guardar(`fotos/${id}-${Date.now()}.${jpg ? "jpg" : "webp"}`, datos, {
        addRandomSuffix: true, contentType: jpg ? "image/jpeg" : "image/webp"
      });
      return responder(res, 200, { url: "/api/foto?p=" + encodeURIComponent(blob.pathname) });
    }

    if (body.accion === "guardar") {
      const error = validarGrupos(body.grupos);
      if (error) return responder(res, 400, { error });
      const json = JSON.stringify(body.grupos);
      await guardar(RUTA_CATALOGO, json, { addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
      // Copia de respaldo con fecha, por si hay que volver atrás.
      await guardar("catalogo/respaldos/" + new Date().toISOString().replace(/[:.]/g, "-") + ".json", json, {
        addRandomSuffix: true, contentType: "application/json"
      });
      return responder(res, 200, { ok: true });
    }

    if (body.accion === "textos") {
      const textos = limpiarTextos(body.textos);
      await guardar(RUTA_TEXTOS, JSON.stringify(textos), { addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
      return responder(res, 200, { ok: true, textos });
    }

    if (body.accion === "pedidos") {
      const mes = /^\d{4}-\d{2}$/.test(body.mes || "") ? body.mes : mesDe(new Date());
      const { pedidos } = await leerMes(mes);
      let meses = [mes];
      if (body.conMeses) {
        const { blobs } = await list({ prefix: "pedidos/" });
        meses = Array.from(new Set(blobs.map((b) => (b.pathname.match(/^pedidos\/(\d{4}-\d{2})\.json$/) || [])[1]).filter(Boolean).concat(mesDe(new Date()), mes))).sort().reverse();
      }
      return responder(res, 200, { mes, meses, pedidos });
    }

    if (body.accion === "borrarPedido") {
      let encontrado = false;
      const pedidos = await modificarMes(String(body.mes || ""), (lista) => lista.filter((p) => {
        if (p.codigo !== body.codigo) return true;
        encontrado = true; return false;
      }));
      if (!encontrado) return responder(res, 404, { error: "Pedido no encontrado." });
      return responder(res, 200, { ok: true, pedidos });
    }

    if (body.accion === "editarPedido") {
      const mesOriginal = String(body.mes || "");
      const { pedidos: listaOriginal } = await leerMes(mesOriginal);
      const original = listaOriginal.find((p) => p.codigo === body.codigo);
      if (!original) return responder(res, 404, { error: "Pedido no encontrado." });
      // los productos que ya estaban conservan su nombre y precio original; los nuevos toman el del catálogo
      const previos = {};
      (original.items || []).forEach((i) => { previos[i.id + "~" + (i.v || "")] = i; });
      const indice = {};
      (await catalogo(req)).forEach((g) => (g.items || []).forEach((it) => { indice[it.id] = it; }));
      const items = [];
      for (const x of (Array.isArray(body.items) ? body.items.slice(0, 60) : [])) {
        const q = Math.floor(Number(x && x.q));
        if (!(q >= 1 && q <= 99)) continue;
        const v = typeof x.v === "string" ? x.v : "";
        const previo = previos[(x && x.id) + "~" + v];
        if (previo) { items.push({ id: previo.id, n: previo.n, v: previo.v || "", q, p: previo.p }); continue; }
        const it = indice[x && x.id];
        if (!it) continue;
        const opciones = Array.isArray(it.v) ? it.v : [];
        if (opciones.length && !opciones.includes(v)) return responder(res, 400, { error: `Elige la opción de "${it.n}".` });
        items.push({ id: it.id, n: it.n, v: opciones.length ? v : "", q, p: it.p });
      }
      if (!items.length) return responder(res, 400, { error: "El pedido debe tener al menos un producto." });
      const c = body.cliente && typeof body.cliente === "object" ? body.cliente : {};
      const texto = (v, max) => String(typeof v === "string" ? v : "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
      const cliente = {
        nombre: texto(c.nombre, 60), lugar: texto(c.lugar, 60), direccion: texto(c.direccion, 120),
        pago: ["Yape", "Plin", "Transferencia", "Efectivo"].includes(c.pago) ? c.pago : "", nota: texto(c.nota, 200)
      };
      let fecha = new Date(original.fecha);
      if (/^\d{4}-\d{2}-\d{2}$/.test(body.fecha || "")) {
        // si no cambió el día, se mantiene la hora original
        const diaOriginal = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(fecha);
        if (body.fecha !== diaOriginal) fecha = new Date(body.fecha + "T12:00:00-05:00");
      }
      if (isNaN(fecha.getTime())) return responder(res, 400, { error: "Fecha inválida." });
      const editado = Object.assign({}, original, {
        fecha: fecha.toISOString(), cliente, items,
        total: items.reduce((s, i) => s + i.p * i.q, 0),
        estado: ESTADOS.includes(body.estado) ? body.estado : original.estado,
        editado: new Date().toISOString()
      });
      const mesNuevo = mesDe(fecha);
      let pedidos;
      if (mesNuevo === mesOriginal) {
        pedidos = await modificarMes(mesOriginal, (lista) => lista.map((p) => p.codigo === original.codigo ? editado : p));
      } else {
        // cambia de mes: se agrega en el nuevo y se quita del anterior
        await modificarMes(mesNuevo, (lista) => lista.filter((p) => p.codigo !== original.codigo).concat(editado));
        pedidos = await modificarMes(mesOriginal, (lista) => lista.filter((p) => p.codigo !== original.codigo));
      }
      return responder(res, 200, { ok: true, mes: mesNuevo, mesOriginal, pedido: editado, pedidos });
    }

    if (body.accion === "nuevoPedido") {
      // productos y precios desde el catálogo del servidor
      const indice = {};
      (await catalogo(req)).forEach((g) => (g.items || []).forEach((it) => { indice[it.id] = it; }));
      const items = [];
      for (const x of (Array.isArray(body.items) ? body.items.slice(0, 60) : [])) {
        const it = indice[x && x.id], q = Math.floor(Number(x && x.q));
        if (!it || !(q >= 1 && q <= 99)) continue;
        const opciones = Array.isArray(it.v) ? it.v : [];
        const v = typeof x.v === "string" && opciones.includes(x.v) ? x.v : "";
        if (opciones.length && !v) return responder(res, 400, { error: `Elige la opción de "${it.n}".` });
        items.push({ id: it.id, n: it.n, v, q, p: it.p });
      }
      if (!items.length) return responder(res, 400, { error: "Agrega al menos un producto." });
      const c = body.cliente && typeof body.cliente === "object" ? body.cliente : {};
      const texto = (v, max) => String(typeof v === "string" ? v : "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
      const cliente = {
        nombre: texto(c.nombre, 60), lugar: texto(c.lugar, 60), direccion: texto(c.direccion, 120),
        pago: ["Yape", "Plin", "Transferencia", "Efectivo"].includes(c.pago) ? c.pago : "", nota: texto(c.nota, 200)
      };
      // fecha elegida (AAAA-MM-DD, hora de Lima al mediodía) o ahora
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(body.fecha || "") ? new Date(body.fecha + "T12:00:00-05:00") : new Date();
      if (isNaN(fecha.getTime())) return responder(res, 400, { error: "Fecha inválida." });
      const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let codigo = "LF-M";
      for (let i = 0; i < 4; i++) codigo += letras[Math.floor(Math.random() * letras.length)];
      const pedido = {
        codigo, fecha: fecha.toISOString(), cliente, items, manual: true,
        total: items.reduce((s, i) => s + i.p * i.q, 0),
        estado: ESTADOS.includes(body.estado) ? body.estado : "vendido"
      };
      const mes = mesDe(fecha);
      const pedidos = await modificarMes(mes, (lista) => lista.concat(pedido));
      return responder(res, 200, { ok: true, mes, pedido, pedidos });
    }

    if (body.accion === "estadoPedido") {
      if (!ESTADOS.includes(body.estado)) return responder(res, 400, { error: "Estado inválido." });
      let encontrado = false;
      const pedidos = await modificarMes(String(body.mes || ""), (lista) => lista.map((p) => {
        if (p.codigo !== body.codigo) return p;
        encontrado = true;
        return Object.assign({}, p, { estado: body.estado });
      }));
      if (!encontrado) return responder(res, 404, { error: "Pedido no encontrado." });
      return responder(res, 200, { ok: true, pedidos });
    }

    return responder(res, 400, { error: "Acción desconocida." });
  } catch (e) {
    return responder(res, 500, { error: e.message || "Error del servidor." });
  }
};
