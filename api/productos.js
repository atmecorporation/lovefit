// Devuelve el catálogo actual como script: window.LOVEFIT_GRUPOS = [...]
// Si todavía no se guardó nada desde /admin, usa el productos.js del repo.
const { RUTA_CATALOGO, leerTexto } = require("./_blob");

module.exports = async function handler(req, res) {
  let json = null;
  try {
    json = await leerTexto(RUTA_CATALOGO);
    if (json) JSON.parse(json); // si está dañado, usa el del repo
  } catch (e) { json = null; }

  if (!json) {
    try {
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const r = await fetch(`https://${host}/productos.js`);
      const txt = await r.text();
      json = txt.slice(txt.indexOf("=") + 1).trim().replace(/;\s*$/, "");
    } catch (e) {
      res.statusCode = 500;
      return res.end("/* no se pudo cargar el catálogo */");
    }
  }

  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  // La tienda lo toma del caché de Vercel hasta 60 s; el admin lo pide siempre fresco (?t=).
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  res.end("window.LOVEFIT_GRUPOS = " + json + ";\n");
};
