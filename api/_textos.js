// Textos y enlaces de la tienda editables desde /admin (portada, catálogo, redes y WhatsApp).
const { RUTA_TEXTOS, leerTexto } = require("./_blob");

// campo: largo máximo
const CAMPOS = {
  // portada
  heroLinea1: 30, heroLinea2: 30, heroLinea3: 30, heroLinea4: 30, heroTexto: 240, heroBoton1: 30,
  heroBotonTexto: 40, heroBotonLink: 500, heroImagen: 200, logo: 200,
  beneficio1Titulo: 20, beneficio1Texto: 40, beneficio2Titulo: 20, beneficio2Texto: 40, beneficio3Titulo: 20, beneficio3Texto: 40,
  // catálogo
  catalogoEtiqueta: 60, catalogoTitulo: 90, catalogoTexto: 300,
  // redes y contacto
  redInstagram: 300, redTiktok: 300, redFacebook: 300, redYoutube: 300, redHistorias: 300, whatsapp: 15,
  politicaEnvios: 3000, politicaCambios: 3000, politicaPagos: 3000, politicaPrivacidad: 3000
};
const ENLACES = ["heroBotonLink", "redInstagram", "redTiktok", "redFacebook", "redYoutube", "redHistorias"];
const enlaceOk = (v) => /^https?:\/\/[^\s"<>]+$/i.test(v);
// la imagen de portada solo puede ser una foto propia (del repo o subida desde el panel)
const fotoOk = (v) => /^fotos\/[A-Za-z0-9._-]+$/.test(v) || /^\/api\/foto\?p=fotos%2F[A-Za-z0-9._%-]+$/.test(v);

// deja solo los campos conocidos, como texto plano, con largo máximo y formato válido
function limpiarTextos(t) {
  const fuente = t && typeof t === "object" ? t : {};
  const limpio = {};
  Object.keys(CAMPOS).forEach((k) => {
    if (typeof fuente[k] !== "string") return;
    // las políticas conservan los saltos de línea (párrafos y viñetas)
    limpio[k] = k.indexOf("politica") === 0
      ? fuente[k].replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, CAMPOS[k])
      : fuente[k].replace(/[\u0000-\u001f]/g, " ").trim().slice(0, CAMPOS[k]);
  });
  ENLACES.forEach((k) => { if (limpio[k] && !enlaceOk(limpio[k])) delete limpio[k]; });
  if (limpio.heroImagen && !fotoOk(limpio.heroImagen)) delete limpio.heroImagen;
  if (limpio.logo && !fotoOk(limpio.logo)) delete limpio.logo;
  if (limpio.whatsapp) {
    limpio.whatsapp = limpio.whatsapp.replace(/\D/g, "");
    if (/^9\d{8}$/.test(limpio.whatsapp)) limpio.whatsapp = "51" + limpio.whatsapp; // celular peruano sin código de país
    if (!/^\d{9,15}$/.test(limpio.whatsapp)) delete limpio.whatsapp;
  }
  return limpio;
}

async function leerTextos() {
  try {
    const txt = await leerTexto(RUTA_TEXTOS);
    return txt ? limpiarTextos(JSON.parse(txt)) : {};
  } catch (e) { return {}; }
}

module.exports = { CAMPOS, limpiarTextos, leerTextos };
