// Registro de pedidos: un archivo JSON por mes en Vercel Blob (pedidos/AAAA-MM.json).
// Las escrituras usan la etiqueta (ETag) del archivo para no pisar dos pedidos que lleguen a la vez.
const { get, guardar, ACCESO } = require("./_blob");

const ESTADOS = ["nuevo", "vendido", "no-concretado"];

function mesDe(fecha) {
  // mes según la hora de Lima
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit" }).formatToParts(fecha);
  return p.find((x) => x.type === "year").value + "-" + p.find((x) => x.type === "month").value;
}

function rutaMes(mes) {
  if (!/^\d{4}-\d{2}$/.test(mes)) throw new Error("Mes inválido.");
  return "pedidos/" + mes + ".json";
}

async function leerMes(mes) {
  const r = await get(rutaMes(mes), { access: ACCESO, useCache: false });
  if (!r || r.statusCode !== 200) return { pedidos: [], etag: null };
  const pedidos = JSON.parse(await new Response(r.stream).text());
  return { pedidos: Array.isArray(pedidos) ? pedidos : [], etag: r.blob.etag || null };
}

// Lee, aplica el cambio y guarda; si otro pedido escribió en medio, reintenta.
async function modificarMes(mes, cambio) {
  for (let intento = 0; intento < 5; intento++) {
    const { pedidos, etag } = await leerMes(mes);
    const nuevos = cambio(pedidos);
    try {
      await guardar(rutaMes(mes), JSON.stringify(nuevos), Object.assign(
        { addRandomSuffix: false, contentType: "application/json" },
        etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }
      ));
      return nuevos;
    } catch (e) {
      const conflicto = /precondition|already exists|412|409/i.test(String(e && (e.name + " " + e.message)));
      if (!conflicto) throw e;
      await new Promise((ok) => setTimeout(ok, 80 + Math.random() * 200));
    }
  }
  throw new Error("Demasiados pedidos a la vez, inténtalo de nuevo.");
}

module.exports = { ESTADOS, mesDe, leerMes, modificarMes };
