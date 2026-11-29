// Autenticación del panel /admin. Los archivos de /api que empiezan con "_" no son rutas públicas.
const crypto = require("crypto");
const { tokenBlob } = require("./_blob");

// Hash scrypt de la contraseña (no la contraseña en sí). Para cambiarla, define
// ADMIN_PASSWORD en Vercel → Settings → Environment Variables y se usará esa.
const SAL = "c9b1386233a5bba7ebaee86b6605fbf9";
const HASH = "68fba6a2cd16fb4996cbfc8f0e6eb418b303878dea34b05c44241ff08a0d0822";
const DURACION_MS = 30 * 24 * 60 * 60 * 1000; // la sesión dura 30 días

function secreto() {
  const s = process.env.SESSION_SECRET || tokenBlob();
  if (!s) {
    // Diagnóstico: solo nombres de variables, nunca valores.
    const vistas = Object.keys(process.env).filter((k) => /BLOB|READ_WRITE|STORE/i.test(k));
    throw new Error("Falta conectar Vercel Blob al proyecto (Storage → Blob → Connect) y luego hacer Redeploy. " +
      "[entorno: " + (process.env.VERCEL_ENV || "?") + " · variables Blob vistas: " + (vistas.join(", ") || "ninguna") + "]");
  }
  return s;
}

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

function firmar(texto) {
  return crypto.createHmac("sha256", secreto()).update(texto).digest("hex");
}

function crearSesion() {
  const exp = String(Date.now() + DURACION_MS);
  return exp + "." + firmar(exp);
}

function sesionValida(token) {
  if (typeof token !== "string") return false;
  const [exp, firma] = token.split(".");
  if (!exp || !firma || Number(exp) < Date.now()) return false;
  return iguales(firma, firmar(exp));
}

module.exports = { claveCorrecta, crearSesion, sesionValida };
