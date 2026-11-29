// Ruta fija del catálogo dentro de Vercel Blob.
const RUTA_CATALOGO = "catalogo/productos.json";

// La URL pública se deduce del token (vercel_blob_rw_<storeId>_<secreto>),
// así la tienda la lee sin gastar operaciones de "list". CATALOGO_URL permite fijarla a mano.
function urlCatalogo() {
  if (process.env.CATALOGO_URL) return process.env.CATALOGO_URL;
  const m = /^vercel_blob_rw_([a-z0-9]+)_/i.exec(process.env.BLOB_READ_WRITE_TOKEN || "");
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com/${RUTA_CATALOGO}` : "";
}

module.exports = { RUTA_CATALOGO, urlCatalogo };
