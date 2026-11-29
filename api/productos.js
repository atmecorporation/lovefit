// Devuelve el catálogo actual como script: window.LOVEFIT_GRUPOS = [...]
// Si todavía no se guardó nada desde /admin, usa el productos.js del repo.
const { catalogoJSON } = require("./_catalogo");
const { leerTextos } = require("./_textos");

module.exports = async function handler(req, res) {
  let json, textos;
  try { [json, textos] = await Promise.all([catalogoJSON(req), leerTextos()]); }
  catch (e) {
    res.statusCode = 500;
    return res.end("/* no se pudo cargar el catálogo */");
  }
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  // La tienda lo toma del caché de Vercel hasta 60 s; el admin lo pide siempre fresco (?t=).
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  // los textos se escapan como JSON (sin "<" literal) para que no puedan cerrar el script
  const textosJS = JSON.stringify(textos || {}).replace(/</g, "\\u003c");
  res.end("window.LOVEFIT_GRUPOS = " + json + ";\nwindow.LOVEFIT_TEXTOS = " + textosJS + ";\n");
};
