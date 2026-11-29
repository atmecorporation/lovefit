// Ruta fija del catálogo dentro de Vercel Blob.
const RUTA_CATALOGO = "catalogo/productos.json";

// Busca la clave de Vercel Blob. Normalmente es BLOB_READ_WRITE_TOKEN, pero si al
// conectar el Blob se eligió otro prefijo (p. ej. LOVEFIT_READ_WRITE_TOKEN) también la encuentra.
function tokenBlob() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  const nombre = Object.keys(process.env).find(
    (k) => /READ_WRITE_TOKEN$/.test(k) && /^vercel_blob_rw_/.test(process.env[k] || "")
  );
  return nombre ? process.env[nombre] : "";
}

// La URL pública se deduce del token (vercel_blob_rw_<storeId>_<secreto>),
// así la tienda la lee sin gastar operaciones de "list". CATALOGO_URL permite fijarla a mano.
function urlCatalogo() {
  if (process.env.CATALOGO_URL) return process.env.CATALOGO_URL;
  const m = /^vercel_blob_rw_([a-z0-9]+)_/i.exec(tokenBlob());
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com/${RUTA_CATALOGO}` : "";
}

module.exports = { RUTA_CATALOGO, tokenBlob, urlCatalogo };
