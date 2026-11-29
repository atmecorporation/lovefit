// Devuelve el catálogo actual como script: window.LOVEFIT_GRUPOS = [...]
// Si todavía no se guardó nada desde /admin, usa el productos.js del repo.
const { urlCatalogo } = require("./_blob");

async function catalogoGuardado() {
  const url = urlCatalogo();
  if (!url) return null;
  const r = await fetch(url + "?t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) return null;
  const txt = await r.text();
  JSON.parse(txt); // si está dañado, usa el respaldo del repo
  return txt;
}

module.exports = async function handler(req, res) {
  let json = null;
  try { json = await catalogoGuardado(); } catch (e) { json = null; }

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
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=60");
  res.end("window.LOVEFIT_GRUPOS = " + json + ";\n");
};
