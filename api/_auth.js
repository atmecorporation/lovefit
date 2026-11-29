// Autenticación del panel /admin. Los archivos de /api que empiezan con "_" no son rutas públicas.
// No usa claves de Vercel: el panel envía la contraseña en cada pedido y aquí se compara con su hash.
const crypto = require("crypto");

// Hash scrypt de la contraseña (no la contraseña en sí). Para cambiarla, define
// ADMIN_PASSWORD en Vercel → Settings → Environment Variables y se usará esa.
const SAL = "c9b1386233a5bba7ebaee86b6605fbf9";
const HASH = "68fba6a2cd16fb4996cbfc8f0e6eb418b303878dea34b05c44241ff08a0d0822";

function iguales(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function claveCorrecta(clave) {
  if (typeof clave !== "string") return false;
  clave = clave.trim();
  if (!clave) return false;
  if (process.env.ADMIN_PASSWORD) return iguales(clave, process.env.ADMIN_PASSWORD);
  return iguales(crypto.scryptSync(clave, SAL, 32).toString("hex"), HASH);
}

module.exports = { claveCorrecta };
