// Acceso a Vercel Blob (store privado). En Vercel las credenciales se resuelven solas
// (OIDC + BLOB_STORE_ID, o BLOB_READ_WRITE_TOKEN): no hace falta pasar ningún token.
const { get, put, list } = require("@vercel/blob");

const ACCESO = "private";
const RUTA_CATALOGO = "catalogo/productos.json";
const RUTA_TEXTOS = "catalogo/textos.json";

async function leerTexto(ruta) {
  const r = await get(ruta, { access: ACCESO, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return await new Response(r.stream).text();
}

function guardar(ruta, datos, opciones) {
  return put(ruta, datos, Object.assign({ access: ACCESO }, opciones));
}

module.exports = { ACCESO, RUTA_CATALOGO, RUTA_TEXTOS, leerTexto, guardar, get, list };
