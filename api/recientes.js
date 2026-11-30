// Pedidos recientes reales para el aviso de la tienda: solo departamento, producto y hace cuánto.
// Nunca devuelve nombre, dirección, nota ni código del cliente.
const { mesDe, leerMes } = require("./_pedidos");

const sinTildes = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ciudades y departamentos (se revisan antes que los distritos de Lima)
const CIUDADES = [
  ["La Libertad", ["la libertad", "trujillo"]], ["Lambayeque", ["lambayeque", "chiclayo"]],
  ["Arequipa", ["arequipa"]], ["Cusco", ["cusco", "cuzco"]], ["Piura", ["piura", "sullana", "talara"]],
  ["Junín", ["junin", "huancayo"]], ["Loreto", ["loreto", "iquitos"]], ["Ucayali", ["ucayali", "pucallpa"]],
  ["Áncash", ["ancash", "chimbote", "huaraz"]], ["Puno", ["puno", "juliaca"]], ["Ica", ["ica", "chincha", "pisco", "nazca", "nasca"]],
  ["Tacna", ["tacna"]], ["Moquegua", ["moquegua", "ilo"]], ["Cajamarca", ["cajamarca", "jaen"]],
  ["Ayacucho", ["ayacucho", "huamanga"]], ["Apurímac", ["apurimac", "abancay", "andahuaylas"]],
  ["Huánuco", ["huanuco", "tingo maria"]], ["Huancavelica", ["huancavelica"]], ["Pasco", ["pasco"]],
  ["Amazonas", ["amazonas", "chachapoyas", "bagua"]], ["Madre de Dios", ["madre de dios", "puerto maldonado"]],
  ["Tumbes", ["tumbes"]], ["Callao", ["callao", "bellavista", "ventanilla"]]
];
const LIMA = ["lima", "miraflores", "san isidro", "surco", "la molina", "san borja", "barranco", "chorrillos", "lince",
  "jesus maria", "pueblo libre", "magdalena", "san miguel", "los olivos", "comas", "independencia", "smp", "san martin de porres",
  "ate", "santa anita", "sjl", "san juan de lurigancho", "san juan de miraflores", "villa el salvador", "villa maria del triunfo",
  "surquillo", "brena", "rimac", "la victoria", "cercado", "carabayllo", "puente piedra", "chaclacayo", "lurin", "pachacamac",
  "san luis", "el agustino", "cieneguilla", "ancon", "santa rosa", "chosica", "lurigancho", "huacho", "canete", "huaral"];
const SAN_MARTIN = ["san martin", "tarapoto", "moyobamba"];

const tiene = (texto, palabras) => palabras.some((p) => new RegExp("(^|[^a-z])" + p + "([^a-z]|$)").test(texto));

function departamento(lugar) {
  const t = sinTildes(lugar);
  if (!t.trim()) return "";
  for (const [dep, palabras] of CIUDADES) if (tiene(t, palabras)) return dep;
  if (tiene(t, LIMA)) return "Lima";
  if (tiene(t, SAN_MARTIN)) return "San Martín";
  return "";
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  let pedidos = [];
  try {
    const ahora = new Date(), antes = new Date(ahora.getTime() - 32 * 864e5);
    const meses = Array.from(new Set([mesDe(ahora), mesDe(antes)]));
    (await Promise.all(meses.map(leerMes))).forEach((m) => { pedidos = pedidos.concat(m.pedidos); });
  } catch (e) {
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    return res.end("[]");
  }
  const limite = Date.now() - 45 * 864e5;
  const lista = pedidos
    .filter((p) => p && p.estado !== "no-concretado" && Array.isArray(p.items) && p.items.length && Date.parse(p.fecha) > limite)
    .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))
    .map((p) => {
      const d = departamento(p.cliente && p.cliente.lugar);
      const it = p.items[0];
      return d && it ? { d, id: String(it.id || "").slice(0, 80), n: String(it.n || "").slice(0, 80), mas: p.items.length - 1, h: Math.max(0, Math.round((Date.now() - Date.parse(p.fecha)) / 36e5)) } : null;
    })
    .filter(Boolean)
    .slice(0, 12);
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
  res.end(JSON.stringify(lista));
};
module.exports.departamento = departamento;
