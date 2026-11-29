// Entrega las fotos subidas desde /admin (el Blob es privado). /api/foto?p=fotos/xxx.webp
const { ACCESO, get } = require("./_blob");

module.exports = async function handler(req, res) {
  const ruta = String((req.query && req.query.p) || "");
  if (!/^fotos\/[A-Za-z0-9._-]+$/.test(ruta)) { res.statusCode = 400; return res.end("Foto inválida"); }
  try {
    const r = await get(ruta, { access: ACCESO });
    if (!r || r.statusCode !== 200) { res.statusCode = 404; return res.end("No encontrada"); }
    const datos = Buffer.from(await new Response(r.stream).arrayBuffer());
    res.setHeader("Content-Type", r.blob.contentType || "image/webp");
    res.setHeader("X-Content-Type-Options", "nosniff");
    // Cada foto tiene nombre único, así que se puede cachear para siempre.
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.end(datos);
  } catch (e) {
    res.statusCode = 500;
    res.end("Error al leer la foto");
  }
};
