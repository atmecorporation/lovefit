// Textos de la tienda editables desde /admin (bloque del catálogo).
const { RUTA_TEXTOS, leerTexto } = require("./_blob");

const CAMPOS = { catalogoEtiqueta: 60, catalogoTitulo: 90, catalogoTexto: 300 };

// deja solo los campos conocidos, como texto plano y con largo máximo
function limpiarTextos(t) {
  const fuente = t && typeof t === "object" ? t : {};
  const limpio = {};
  Object.keys(CAMPOS).forEach((k) => {
    if (typeof fuente[k] === "string") limpio[k] = fuente[k].replace(/[\u0000-\u001f]/g, " ").trim().slice(0, CAMPOS[k]);
  });
  return limpio;
}

async function leerTextos() {
  try {
    const txt = await leerTexto(RUTA_TEXTOS);
    return txt ? limpiarTextos(JSON.parse(txt)) : {};
  } catch (e) { return {}; }
}

module.exports = { CAMPOS, limpiarTextos, leerTextos };
