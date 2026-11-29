// Lectura del catálogo vigente: lo guardado desde /admin (Vercel Blob) o, si no hay, el productos.js del repo.
const { RUTA_CATALOGO, leerTexto } = require("./_blob");

async function catalogoJSON(req) {
  try {
    const json = await leerTexto(RUTA_CATALOGO);
    if (json) { JSON.parse(json); return json; } // si está dañado, usa el del repo
  } catch (e) { /* sigue con el del repo */ }
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const r = await fetch(`https://${host}/productos.js`);
  const txt = await r.text();
  return txt.slice(txt.indexOf("=") + 1).trim().replace(/;\s*$/, "");
}

async function catalogo(req) {
  return JSON.parse(await catalogoJSON(req));
}

module.exports = { catalogoJSON, catalogo };
