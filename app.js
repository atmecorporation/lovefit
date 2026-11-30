(function(){
  var loader=document.getElementById("preloader");
  var logo=document.getElementById("preloaderLogo");
  var progress=document.getElementById("preloaderProgress");
  if(!loader||!logo)return;
  var started=performance.now();
  var minDuration=1250;
  var value=0;
  var pageReady=document.readyState==="complete";
  var finished=false;
  function update(now){
    var elapsed=now-started;
    var target=pageReady?100:Math.min(92,18+(elapsed/2600)*74);
    value+=((target-value)*.08);
    if(pageReady&&value>99.5)value=100;
    logo.style.setProperty("--progress",value+"%");
    if(progress){progress.setAttribute("aria-valuenow",Math.round(value));}
    if(!finished)window.requestAnimationFrame(update);
  }
  function hide(){
    if(finished)return;
    finished=true;
    loader.classList.add("is-hidden");
    setTimeout(function(){loader.remove();},1400);
  }
  function finishWhenReady(){
    pageReady=true;
    var wait=Math.max(0,minDuration-(performance.now()-started));
    setTimeout(hide,wait);
  }
  window.addEventListener("load",finishWhenReady,{once:true});
  setTimeout(function(){if(!pageReady)finishWhenReady();},8000);
  window.requestAnimationFrame(update);
})();

var WHATSAPP = "51984391301";
var REGALO_DESDE = 12900; // céntimos: el regalo aplica en compras mayores a S/129

// Los productos viven en productos.js (editable desde /admin).
var GRUPOS = [];
// "¿Cuánto peso aguanta tu bolsillo?": rangos de precio (en céntimos). Los productos se reparten solos.
var RACK = [
  { t: "Calentamiento", c: "var(--verde)", desde: 0, hasta: 3000, disco: 1 },
  { t: "Serie de trabajo", c: "var(--amarillo)", desde: 3001, hasta: 6000, disco: 2 },
  { t: "Carga pesada", c: "var(--azul)", desde: 6001, hasta: 10000, disco: 3 },
  { t: "Récord personal", c: "var(--rojo)", desde: 10001, hasta: Infinity, disco: 4 }
];

var indice = {}, carrito = {};   // carrito: { "id" o "id~Variante": cantidad }
function prepararDatos() {
  GRUPOS = (window.LOVEFIT_GRUPOS || []).map(function (g) {
    var copia = Object.assign({}, g);
    copia.items = (g.items || []).filter(function (it) { return !it.oculto; });
    return copia;
  }).filter(function (g) { return g.items.length; });
  GRUPOS.forEach(function (g) { g.items.forEach(function (it) { it.grupo = g; indice[it.id] = it; }); });
  RACK.forEach(function (f) {
    var lista = [];
    GRUPOS.forEach(function (g) { g.items.forEach(function (it) { if (!agotado(it) && it.p >= f.desde && it.p <= f.hasta) lista.push(it); }); });
    // sin repetidos por nombre (hay productos que aparecen en dos categorías) y del más barato al más caro
    var vistos = {};
    f.items = lista.sort(function (a, b) { return a.p - b.p; }).filter(function (it) { var k = it.n.toLowerCase(); if (vistos[k]) return false; vistos[k] = 1; return true; });
    // máximo 10 por rango, repartidos entre el más barato y el más caro para que haya variedad
    if (f.items.length > 10) {
      var todos = f.items, n = todos.length;
      f.items = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return todos[Math.round(i * (n - 1) / 9)]; });
    }
  });
}
function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
// Etiqueta de las tarjetas y menú de cada categoría (editables en /admin; si no hay valor, se usa el criterio antiguo).
function etiquetaGrupo(g) { return g.badge != null ? g.badge : g.id === "packs-pdf" ? "PACK" : g.id.indexOf("-pdf") > -1 ? "NUEVO" : ""; }
function menuDeGrupo(g) { return g.menu || (g.id.indexOf("-pdf") > -1 ? "novedades" : "productos"); }
function montarMenu() {
  [["productos", "menuProductos"], ["novedades", "menuNovedades"]].forEach(function (par) {
    var sub = document.getElementById(par[1]);
    if (!sub) return;
    var enlaces = GRUPOS.filter(function (g) { return menuDeGrupo(g) === par[0]; });
    sub.innerHTML = enlaces.map(function (g) { return '<a href="#' + esc(g.id) + '">' + esc(g.nombre) + "</a>"; }).join("");
    var grupo = sub.closest(".nav-grupo");
    if (grupo) grupo.style.display = enlaces.length ? "" : "none";
  });
}
function foto(it) { return it.f || ("fotos/" + it.id + ".webp"); }
function fotosDe(it) { return [foto(it)].concat(Array.isArray(it.fs) ? it.fs.filter(Boolean) : []); }
function soles(c) { return "S/ " + (c / 100).toFixed(2); }

// ---------- variantes y disponibilidad ----------
function variantes(it) { return Array.isArray(it.v) ? it.v.filter(Boolean) : []; }
function tituloVariante(it) { return (it.vt || "").trim() || "Opción"; }
function agotado(it) { return it.e === "agotado"; }
function ultimas(it) { return it.e === "ultimas"; }
function claveDe(id, v) { return v ? id + "~" + v : id; }
function separar(clave) { var i = clave.indexOf("~"); return i < 0 ? { id: clave, v: "" } : { id: clave.slice(0, i), v: clave.slice(i + 1) }; }
function itemDe(clave) { return indice[separar(clave).id]; }
function cantidadDe(id) { return Object.keys(carrito).reduce(function (n, k) { return separar(k).id === id ? n + carrito[k] : n; }, 0); }

function total() { return Object.keys(carrito).reduce(function (s, k) { return s + itemDe(k).p * carrito[k]; }, 0); }
function cambiar(clave, d) {
  var q = (carrito[clave] || 0) + d;
  if (q <= 0) delete carrito[clave]; else carrito[clave] = Math.min(99, q);
  pintar();
}

// ---------- carrito guardado en el navegador ----------
var CLAVE_CARRITO = "lovefit-carrito";
function guardarCarrito() { try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito)); } catch (e) {} }
function recuperarCarrito() {
  try {
    var c = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || "{}");
    Object.keys(c).forEach(function (k) {
      var p = separar(k), it = indice[p.id], vs;
      if (!it || agotado(it) || !(c[k] > 0)) return;
      vs = variantes(it);
      if (vs.length ? vs.indexOf(p.v) < 0 : p.v) return;   // la opción ya no existe
      carrito[k] = Math.min(99, Math.floor(c[k]));
    });
  } catch (e) {}
}

// ---------- código de pedido (aparece en WhatsApp y en el panel) ----------
function nuevoCodigo() {
  var letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "LF-", n = new Uint8Array(5);
  (window.crypto || window.msCrypto).getRandomValues(n);
  for (var i = 0; i < 5; i++) s += letras[n[i] % letras.length];
  return s;
}
// ---------- datos de entrega y pago (se recuerdan en el navegador) ----------
var CLAVE_DATOS = "lovefit-datos", PAGOS = ["Yape", "Plin", "Transferencia"];
function leerDatos() {
  var f = document.getElementById("datosEntrega");
  if (!f) return {};
  var pago = f.querySelector('input[name="pago"]:checked');
  return {
    nombre: f.elements.nombre.value.trim(), lugar: f.elements.lugar.value.trim(),
    direccion: f.elements.direccion.value.trim(), pago: pago ? pago.value : "", nota: f.elements.nota.value.trim()
  };
}
function cargarDatos() {
  var f = document.getElementById("datosEntrega"), d = {};
  if (!f) return;
  try { d = JSON.parse(localStorage.getItem(CLAVE_DATOS) || "{}"); } catch (e) {}
  ["nombre", "lugar", "direccion", "nota"].forEach(function (k) { if (typeof d[k] === "string") f.elements[k].value = d[k]; });
  if (PAGOS.indexOf(d.pago) > -1) f.querySelector('input[name="pago"][value="' + d.pago + '"]').checked = true;
}
function guardarDatos() { try { localStorage.setItem(CLAVE_DATOS, JSON.stringify(leerDatos())); } catch (e) {} }
// devuelve el primer campo que falta, o null si está todo
function faltaDato(d) {
  var f = document.getElementById("datosEntrega");
  if (!d.nombre) return { campo: f.elements.nombre, msg: "Escribe tu nombre." };
  if (!d.lugar) return { campo: f.elements.lugar, msg: "Indica tu distrito o ciudad para el envío." };
  if (!d.pago) return { campo: f.querySelector('input[name="pago"]'), msg: "Elige cómo pagarás." };
  return null;
}
function marcarFalta(falta) {
  var err = document.getElementById("deError");
  document.querySelectorAll("#datosEntrega .falta").forEach(function (x) { x.classList.remove("falta"); });
  if (!falta) { err.hidden = true; return; }
  err.textContent = falta.msg; err.hidden = false;
  var caja = falta.campo.closest("fieldset") || falta.campo;
  caja.classList.add("falta");
  if (caja.scrollIntoView) caja.scrollIntoView({ behavior: "smooth", block: "center" });
  try { falta.campo.focus({ preventScroll: true }); } catch (e) { falta.campo.focus(); }
}

var codigoPedido = nuevoCodigo(), firmaEnviada = null;
function registrarPedido() {
  var firma = JSON.stringify(carrito);
  if (!Object.keys(carrito).length || firma === firmaEnviada) return;
  firmaEnviada = firma;
  var datos = JSON.stringify({ codigo: codigoPedido, cliente: leerDatos(), items: Object.keys(carrito).map(function (k) { var p = separar(k); return { id: p.id, v: p.v, q: carrito[k] }; }) });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon("/api/pedido", new Blob([datos], { type: "application/json" }))) return;
  } catch (e) {}
  try { fetch("/api/pedido", { method: "POST", headers: { "Content-Type": "application/json" }, body: datos, keepalive: true }); } catch (e) {}
}

// En pantallas táctiles no se mueve el foco al abrir/cerrar paneles (se vería un aro sobre los botones);
// con teclado sí, para poder navegar.
function esTactil() { return !!(window.matchMedia && matchMedia("(hover: none), (pointer: coarse)").matches); }

// ---------- carrito lateral ----------
var ultimoFoco = null;
function abrirCarrito() {
  var panel = document.getElementById("pedido"), fondo = document.getElementById("carritoFondo");
  if (!panel) return;
  ultimoFoco = document.activeElement;
  ocultarAviso();
  fondo.hidden = false;
  requestAnimationFrame(function () { fondo.classList.add("abierto"); panel.classList.add("abierto"); });
  panel.setAttribute("aria-hidden", "false");
  document.documentElement.classList.add("carrito-abierto");
  // el foco va al panel (sin aro visible); con Tab se llega a sus botones
  setTimeout(function () { panel.setAttribute("tabindex", "-1"); try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); } }, 60);
}
function cerrarCarrito() {
  var panel = document.getElementById("pedido"), fondo = document.getElementById("carritoFondo");
  if (!panel || !panel.classList.contains("abierto")) return;
  panel.classList.remove("abierto"); fondo.classList.remove("abierto");
  panel.setAttribute("aria-hidden", "true");
  document.documentElement.classList.remove("carrito-abierto");
  setTimeout(function () { if (!panel.classList.contains("abierto")) fondo.hidden = true; }, 300);
  if (ultimoFoco && ultimoFoco.focus && !esTactil()) ultimoFoco.focus();
}

// ---------- ficha de producto (se abre al tocar un producto) ----------
var fichaId = null, fichaCantidad = 1, fichaVariante = "", fichaFoco = null;
function abrirProducto(id) {
  var it = indice[id], modal = document.getElementById("fichaProducto");
  if (!it || !modal) return;
  if (modal.hidden) fichaFoco = document.activeElement;   // al saltar entre relacionados se conserva el foco original
  fichaId = id; fichaCantidad = 1;
  var vs = variantes(it);
  fichaVariante = vs.length === 1 ? vs[0] : "";
  var g = it.grupo, etiqueta = agotado(it) ? "AGOTADO" : it.a ? "OFERTA" : etiquetaGrupo(g);
  var descuento = it.a ? Math.round((1 - it.p / it.a) * 100) : 0;
  pintarGaleria(it);
  pintarRelacionados(it);
  modal.scrollTop = 0;
  var info = modal.querySelector(".fp-info"); if (info) info.scrollTop = 0;
  document.getElementById("fpEtiqueta").textContent = etiqueta;
  document.getElementById("fpEtiqueta").hidden = !etiqueta;
  document.getElementById("fpEtiqueta").classList.toggle("es-agotado", agotado(it));
  document.getElementById("fpCategoria").textContent = g.nombre;
  document.getElementById("fpCategoria").style.setProperty("--color", g.hex || g.color);
  document.getElementById("fpNombre").textContent = it.n;
  document.getElementById("fpDesc").textContent = it.d || "";
  document.getElementById("fpPrecio").innerHTML = soles(it.p) + (it.a ? ' <s>' + soles(it.a) + '</s><em>-' + descuento + '%</em>' : "");
  var caja = document.getElementById("fpVariantes");
  caja.hidden = !vs.length;
  caja.innerHTML = vs.length ? '<span class="fp-var-titulo">' + esc(tituloVariante(it)) + ': <b id="fpVarElegida"></b></span><div class="fp-var-opciones">' +
    vs.map(function (v) { return '<button type="button" data-variante="' + esc(v) + '">' + esc(v) + '</button>'; }).join("") + '</div>' : "";
  modal.classList.toggle("es-agotado", agotado(it));
  pintarFicha();
  document.getElementById("fichaProductoFondo").hidden = false;
  modal.hidden = false;
  requestAnimationFrame(function () { modal.classList.add("abierta"); document.getElementById("fichaProductoFondo").classList.add("abierto"); });
  document.documentElement.classList.add("carrito-abierto");
  setTimeout(function () { modal.setAttribute("tabindex", "-1"); try { modal.focus({ preventScroll: true }); } catch (e) { modal.focus(); } }, 60);
}
function pintarGaleria(it) {
  var lista = fotosDe(it), gal = document.getElementById("fpGaleria"), puntos = document.getElementById("fpPuntos");
  quitarZoom();
  gal.innerHTML = lista.map(function (src, i) {
    return '<div class="fp-slide" style="--fondo:url(&quot;' + esc(src) + '&quot;)"><img src="' + esc(src) + '" alt="' + esc(it.n) + (lista.length > 1 ? " — foto " + (i + 1) + " de " + lista.length : "") + '"' + (i ? ' loading="lazy"' : "") + ' decoding="async" draggable="false"></div>';
  }).join("");
  var pista = document.getElementById("fpPista");
  if (pista) pista.textContent = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches ? "Pasa el mouse para ampliar" : "Pellizca para ampliar";
  gal.scrollLeft = 0;
  var varias = lista.length > 1;
  puntos.hidden = !varias;
  document.getElementById("fpAnterior").hidden = !varias;
  document.getElementById("fpSiguiente").hidden = !varias;
  puntos.innerHTML = varias ? lista.map(function (_, i) { return '<button type="button" data-foto="' + i + '" aria-label="Ver foto ' + (i + 1) + '"' + (i ? "" : ' class="activo"') + '></button>'; }).join("") : "";
}
function fotoActual() { var gal = document.getElementById("fpGaleria"); return gal.clientWidth ? Math.round(gal.scrollLeft / gal.clientWidth) : 0; }
function irAFoto(i) {
  var gal = document.getElementById("fpGaleria"), n = gal.children.length;
  quitarZoom();
  if (!n) return;
  i = (i + n) % n;
  gal.scrollTo({ left: i * gal.clientWidth, behavior: "smooth" });
  marcarPunto(i);
}
function marcarPunto(i) {
  document.querySelectorAll("#fpPuntos [data-foto]").forEach(function (b, j) { b.classList.toggle("activo", j === i); });
}
// ---------- zoom dentro de la ficha (estilo Amazon) ----------
// Computadora: al pasar el mouse la foto se amplía en su lugar y sigue al cursor.
// Celular: pellizcar con dos dedos amplía la foto en su lugar; al soltar vuelve sola a su tamaño (como en Instagram).
var zoomTactil = null;   // el nivel de zoom con mouse (1.2x) está en styles.css
function moverZoom(slide, clientX, clientY) {
  var r = slide.getBoundingClientRect(), img = slide.querySelector("img");
  if (!r.width || !img) return;
  var px = Math.max(0, Math.min(100, (clientX - r.left) / r.width * 100));
  var py = Math.max(0, Math.min(100, (clientY - r.top) / r.height * 100));
  img.style.transformOrigin = px + "% " + py + "%";
}
function activarZoom(slide, clientX, clientY) {
  moverZoom(slide, clientX, clientY);
  slide.classList.add("con-zoom");
  document.getElementById("fpGaleria").classList.add("con-zoom");
}
function quitarZoom() {
  document.querySelectorAll("#fpGaleria .con-zoom").forEach(function (x) { x.classList.remove("con-zoom"); });
  document.querySelectorAll("#fpGaleria .fp-slide img").forEach(function (img) { if (img.style.transform) { img.style.transition = ""; img.style.transform = ""; } });
  var gal = document.getElementById("fpGaleria"); if (gal) gal.classList.remove("con-zoom");
  zoomTactil = null;
}
(function () {
  var gal = document.getElementById("fpGaleria");
  if (!gal) return;
  var conMouse = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  // computadora: zoom al pasar el mouse
  gal.addEventListener("mousemove", function (e) {
    if (!conMouse) return;
    var slide = e.target.closest(".fp-slide");
    if (!slide) return;
    if (!slide.classList.contains("con-zoom")) activarZoom(slide, e.clientX, e.clientY);
    else moverZoom(slide, e.clientX, e.clientY);
  });
  gal.addEventListener("mouseleave", function () { if (conMouse) quitarZoom(); });
  // celular: pellizco con dos dedos; un dedo sigue deslizando entre fotos
  var pinza = null;
  function distancia(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1; }
  gal.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 2) return;
    var slide = e.target.closest(".fp-slide");
    if (!slide) return;
    var img = slide.querySelector("img"), r = slide.getBoundingClientRect();
    var cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    img.style.transition = "none";
    img.style.transformOrigin = ((cx - r.left) / (r.width || 1) * 100) + "% " + ((cy - r.top) / (r.height || 1) * 100) + "%";
    pinza = { img: img, d0: distancia(e.touches), cx: cx, cy: cy };
    zoomTactil = slide;
    gal.classList.add("con-zoom");
  }, { passive: true });
  gal.addEventListener("touchmove", function (e) {
    if (!pinza || e.touches.length !== 2) return;
    e.preventDefault();   // que el pellizco no mueva la página ni la galería
    var escala = Math.max(1, Math.min(3, distancia(e.touches) / pinza.d0));
    var mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - pinza.cx, my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - pinza.cy;
    pinza.img.style.transform = "translate(" + mx + "px," + my + "px) scale(" + escala + ")";
  }, { passive: false });
  function soltarPinza(e) {
    if (!pinza || (e.touches && e.touches.length >= 2)) return;
    var img = pinza.img; pinza = null;
    img.style.transition = "transform .3s cubic-bezier(.22,.61,.36,1)";
    img.style.transform = "";
    setTimeout(function () { img.style.transition = ""; gal.classList.remove("con-zoom"); zoomTactil = null; }, 320);
  }
  gal.addEventListener("touchend", soltarPinza);
  gal.addEventListener("touchcancel", soltarPinza);
  gal.addEventListener("scroll", function () { if (!zoomTactil && !conMouse) quitarZoom(); }, { passive: true });
})();

function pintarRelacionados(it) {
  var mismos = it.grupo.items.filter(function (x) { return x !== it && !agotado(x); });
  var otros = [];
  if (mismos.length < 4) GRUPOS.forEach(function (g) { if (g !== it.grupo) g.items.forEach(function (x) { if (!agotado(x)) otros.push(x); }); });
  var lista = mismos.concat(otros).slice(0, 6);
  var caja = document.getElementById("fpRelacionados");
  caja.hidden = !lista.length;
  document.getElementById("fpRelLista").innerHTML = lista.map(function (x) {
    return '<button type="button" class="fp-rel" data-rel="' + x.id + '"><img src="' + esc(foto(x)) + '" alt="" loading="lazy" decoding="async"><span>' + esc(x.n) + '</span><b>' + (x.a ? '<s>' + soles(x.a) + '</s> ' : "") + soles(x.p) + '</b></button>';
  }).join("");
  document.getElementById("fpRelLista").scrollLeft = 0;
}
function pintarFicha() {
  if (!fichaId) return;
  var it = indice[fichaId], enCarrito = cantidadDe(fichaId), vs = variantes(it), sinStock = agotado(it);
  document.getElementById("fpCantidad").textContent = fichaCantidad;
  document.getElementById("fpMenos").disabled = fichaCantidad <= 1 || sinStock;
  document.getElementById("fpMas").disabled = sinStock;
  document.getElementById("fpSubtotal").textContent = soles(it.p * fichaCantidad);
  document.querySelectorAll("#fpVariantes [data-variante]").forEach(function (b) {
    var activa = b.getAttribute("data-variante") === fichaVariante;
    b.classList.toggle("activa", activa); b.setAttribute("aria-pressed", String(activa));
  });
  var elegida = document.getElementById("fpVarElegida");
  if (elegida) elegida.textContent = fichaVariante || "elige una";
  var estado = document.getElementById("fpEstado");
  estado.hidden = !(sinStock || ultimas(it));
  estado.className = "fp-estado" + (sinStock ? " es-agotado" : "");
  estado.textContent = sinStock ? "Agotado por ahora. Escríbenos por WhatsApp si quieres que te avisemos." : "¡Últimas unidades disponibles!";
  var nota = document.getElementById("fpEnCarrito");
  nota.hidden = !enCarrito;
  nota.textContent = enCarrito ? "Ya tienes " + enCarrito + " en tu carrito." : "";
  document.getElementById("fpError").hidden = true;
  ["fpAgregar", "fpComprar"].forEach(function (id) { document.getElementById(id).disabled = sinStock; });
  // en celular el botón muestra "Agregar · S/ precio" (las partes se muestran u ocultan con CSS)
  var botonAgregar = document.getElementById("fpAgregar");
  if (sinStock) botonAgregar.textContent = "Agotado";
  else if (vs.length && !fichaVariante) botonAgregar.textContent = "Elige " + tituloVariante(it).toLowerCase();
  else botonAgregar.innerHTML = '<span class="fp-txt-largo">Agregar al carrito</span><span class="fp-txt-corto">Agregar</span><span class="fp-agregar-precio"> · ' + soles(it.p * fichaCantidad) + '</span>';
}
function cerrarProducto() {
  var modal = document.getElementById("fichaProducto");
  if (!modal || modal.hidden) return false;
  quitarZoom();
  modal.classList.remove("abierta"); document.getElementById("fichaProductoFondo").classList.remove("abierto");
  if (!document.getElementById("pedido").classList.contains("abierto")) document.documentElement.classList.remove("carrito-abierto");
  setTimeout(function () { if (!modal.classList.contains("abierta")) { modal.hidden = true; document.getElementById("fichaProductoFondo").hidden = true; } }, 250);
  fichaId = null;
  if (fichaFoco && fichaFoco.focus && !esTactil()) fichaFoco.focus();
  return true;
}
function agregarDesdeFicha(comprar) {
  var id = fichaId, it = indice[id];
  if (!it || agotado(it)) return;
  if (variantes(it).length && !fichaVariante) {
    var err = document.getElementById("fpError");
    err.textContent = "Elige " + tituloVariante(it).toLowerCase() + " antes de agregar.";
    err.hidden = false;
    var caja = document.getElementById("fpVariantes");
    caja.classList.remove("sacudir"); void caja.offsetWidth; caja.classList.add("sacudir");
    return;
  }
  var clave = claveDe(id, fichaVariante);
  carrito[clave] = Math.min(99, (carrito[clave] || 0) + fichaCantidad);
  pintar();
  cerrarProducto();
  if (comprar) abrirCarrito(); else mostrarAviso(it, fichaVariante);
}

var avisoTimer;

function mostrarAviso(it, v) {
  var aviso = document.getElementById("carritoAviso");
  if (!aviso || document.getElementById("pedido").classList.contains("abierto")) return;
  var cuenta = document.getElementById("headerCartCount");
  if (cuenta) { cuenta.classList.remove("salto"); void cuenta.offsetWidth; cuenta.classList.add("salto"); }
  var nombre = esc(it.n) + (v ? " · " + esc(v) : "");
  // si la barra de abajo ya se ve (con su "Ver carrito"), la notificación lleva un ✓ en vez de otro botón;
  // igual se puede tocar entera para abrir el carrito
  var barra = document.querySelector(".barra-fija"), conBarra = !!(barra && barra.classList.contains("is-visible"));
  aviso.innerHTML = '<a class="carrito-aviso-enlace" href="#pedido" aria-label="Agregado al carrito: ' + nombre + '. Ver carrito">' +
    '<img src="' + foto(it) + '" alt=""><span><b>Agregado al carrito</b>' + nombre + '</span>' +
    (conBarra ? '<i class="carrito-aviso-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></i>' : '<em>Ver carrito</em>') + '</a>';
  aviso.classList.toggle("con-barra", conBarra);
  aviso.classList.add("visible");
  clearTimeout(avisoTimer); avisoTimer = setTimeout(ocultarAviso, 3000);
}
function ocultarAviso() { var a = document.getElementById("carritoAviso"); if (a) a.classList.remove("visible"); }

// botón de cada tarjeta: agotado, elegir opción, agregar o cantidad
function controlHTML(id) {
  var it = indice[id];
  if (agotado(it)) return '<button class="btn agregar es-agotado" type="button" disabled>Agotado</button>';
  if (variantes(it).length) return '<button class="btn agregar" type="button" data-ver="' + id + '">Elegir</button>';
  var q = carrito[id];
  if (!q) return '<button class="btn agregar" type="button" data-sumar="' + id + '">Agregar</button>';
  return '<span class="pasos"><button type="button" data-restar="' + id + '" aria-label="Quitar uno">−</button><output>' + q + '</output><button type="button" data-sumar="' + id + '" aria-label="Agregar uno">+</button></span>';
}

function montar() {
  document.getElementById("grupos").innerHTML = GRUPOS.map(function (g) {
    return '<section class="grupo' + (g.oscuro ? " oscuro" : "") + '" id="' + g.id + '" style="--color:' + g.color + '">' +
      '<div class="grupo-titulo"><i></i><div><h3>' + esc(g.nombre) + '</h3><span>' + esc(g.nota) + '</span></div></div>' +
      '<div class="tarjetas" style="--cols:' + g.cols + '">' + g.items.map(function (it) {
        var badge = agotado(it) ? "AGOTADO" : it.a ? "OFERTA" : etiquetaGrupo(g);
        var vs = variantes(it);
        var searchText = (it.n + " " + it.d + " " + g.nombre + " " + g.nota + " " + vs.join(" ")).toLowerCase().replace(/"/g, "&quot;");
        var extra = (ultimas(it) && !agotado(it) ? '<span class="tarjeta-ultimas">¡Últimas unidades!</span>' : "") +
          (vs.length ? '<span class="tarjeta-variantes">' + esc(tituloVariante(it)) + ": " + esc(vs.join(" · ")) + '</span>' : "");
        return '<article class="tarjeta' + (agotado(it) ? " es-agotado" : "") + '" data-ver="' + it.id + '" data-search="' + searchText + '"><button class="tarjeta-ver" type="button" data-ver="' + it.id + '">Ver detalle de ' + esc(it.n) + '</button><div class="foto"><span class="foto-badge' + (badge ? "" : " is-empty") + (agotado(it) ? " es-agotado" : "") + '">' + badge + '</span><img src="' + foto(it) + '" alt="' + esc(it.n) + '" loading="lazy" decoding="async"></div>' +
          '<div class="tarjeta-cuerpo"><h4>' + esc(it.n) + '</h4><p>' + esc(it.d) + '</p>' + extra + '<div class="precio-fila"><div class="precio">' +
          (it.a ? '<s>' + soles(it.a) + '</s>' : "") + soles(it.p) + '</div><div data-control="' + it.id + '"></div></div></div></article>';
      }).join("") + '</div></section>';
  }).join("");
  document.getElementById("rack").innerHTML = RACK.filter(function (f) { return f.items.length; }).map(function (f) {
    var min = f.items[0].p, max = f.items[f.items.length - 1].p;
    var rango = f.hasta === Infinity ? "Desde " + soles(min).replace(".00", "") : "Hasta " + soles(f.hasta).replace(".00", "");
    return '<div class="rack-fila" style="--color:' + f.c + '" data-disco="' + f.disco + '">' +
      '<div class="rack-cab"><div class="plato" aria-hidden="true"></div><div><h3>' + f.t + '</h3><div class="rango">' + rango + ' · ' + f.items.length + ' regalo' + (f.items.length > 1 ? "s" : "") + '</div></div></div>' +
      '<div class="rack-items">' + f.items.map(function (it) {
        return '<button type="button" class="rack-prod" data-sumar="' + it.id + '" aria-label="Agregar ' + esc(it.n) + ', ' + soles(it.p) + '">' +
          '<img src="' + esc(foto(it)) + '" alt="" loading="lazy" decoding="async"><span>' + esc(it.n) + '</span>' +
          '<b>' + soles(it.p) + '</b><i aria-hidden="true">+</i></button>';
      }).join("") + '</div></div>';
  }).join("");
}

function enlaceWA() {
  var claves = Object.keys(carrito), t;
  if (!claves.length) t = "Hola Love Fit Perú, quiero información del catálogo";
  else t = "Hola Love Fit Perú, quiero pedir (pedido " + codigoPedido + "):\n" + claves.map(function (k) {
    var p = separar(k), it = indice[p.id];
    return "• " + carrito[k] + " x " + it.n + (p.v ? " — " + tituloVariante(it) + ": " + p.v : "") + " (" + soles(it.p * carrito[k]) + ")";
  }).join("\n") + "\nTotal: " + soles(total()) + (total() > REGALO_DESDE ? "\nCon mi portaproteína de regalo" : "");
  if (claves.length) {
    var d = leerDatos();
    t += "\n\nNombre: " + (d.nombre || "") + "\nEntrega en: " + (d.lugar || "") +
      (d.direccion ? "\nDirección: " + d.direccion : "") + "\nPago: " + (d.pago || "") + (d.nota ? "\nNota: " + d.nota : "");
  }
  return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(t);
}

function pintar() {
  // si el carrito cambió después de enviar un pedido, el siguiente lleva otro código
  if (firmaEnviada !== null && JSON.stringify(carrito) !== firmaEnviada) { codigoPedido = nuevoCodigo(); firmaEnviada = null; }
  var T = total(), claves = Object.keys(carrito), wa = enlaceWA(), gana = T > REGALO_DESDE;
  var unidades = claves.reduce(function (n, k) { return n + carrito[k]; }, 0);
  var headerCount = document.getElementById("headerCartCount");
  if (headerCount) headerCount.textContent = unidades;
  var cartLink = document.querySelector(".header-cart");
  if (cartLink) cartLink.setAttribute("aria-label", unidades ? "Ver carrito, " + unidades + " producto" + (unidades === 1 ? "" : "s") : "Ver carrito vacío");
  document.querySelectorAll("[data-control]").forEach(function (el) { el.innerHTML = controlHTML(el.getAttribute("data-control")); });
  document.getElementById("lista").innerHTML = claves.length ? claves.map(function (k) {
    var p = separar(k), it = indice[p.id], nombre = it.n + (p.v ? " (" + p.v + ")" : "");
    return '<div class="carrito-item"><img src="' + foto(it) + '" alt="" width="72" height="72" loading="lazy" decoding="async">' +
      '<div class="carrito-item-info"><b>' + esc(it.n) + '</b>' + (p.v ? '<span class="carrito-variante">' + esc(tituloVariante(it)) + ': ' + esc(p.v) + '</span>' : "") + '<small>' + soles(it.p) + ' c/u</small>' +
      '<div class="carrito-item-fila"><span class="pasos"><button type="button" data-restar="' + esc(k) + '" aria-label="Quitar uno de ' + esc(nombre) + '">−</button><output>' + carrito[k] + '</output><button type="button" data-sumar="' + esc(k) + '" aria-label="Agregar uno de ' + esc(nombre) + '">+</button></span>' +
      '<strong>' + soles(it.p * carrito[k]) + '</strong></div></div>' +
      '<button class="carrito-quitar" type="button" data-eliminar="' + esc(k) + '" aria-label="Eliminar ' + esc(nombre) + '" title="Eliminar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"/></svg></button></div>';
  }).join("") : '<div class="carrito-vacio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l1.4 10.1a2 2 0 0 0 2 1.7h7.9a2 2 0 0 0 1.9-1.4L20.5 8H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg><b>Tu barra está vacía</b><span>Agrega productos del catálogo y arma tu pedido.</span><a class="btn" href="#catalogo">Ver catálogo</a></div>';
  var cuentaCarrito = document.getElementById("carritoCuenta");
  if (cuentaCarrito) cuentaCarrito.textContent = unidades ? "(" + unidades + ")" : "";
  var pie = document.querySelector(".carrito-pie");
  if (pie) pie.hidden = !claves.length;
  var formDatos = document.getElementById("datosEntrega");
  if (formDatos) formDatos.hidden = !claves.length;
  guardarCarrito();
  pintarFicha();
  document.getElementById("total").textContent = soles(T);
  var panelCarrito = document.getElementById("pedido");
  var estadoPedido = document.getElementById("estadoPedido");
  if (panelCarrito) panelCarrito.classList.toggle("vacio", !claves.length);
  if (estadoPedido) estadoPedido.textContent = claves.length ? (gana ? "Tu pedido incluye una portaproteína de regalo." : "Suma productos hasta superar S/129 y recibe un regalo.") : "Tu barra está vacía · agrega un producto para empezar.";
  document.getElementById("medidor").querySelector("i").style.width = Math.min(100, T / REGALO_DESDE * 100) + "%";
  document.getElementById("medidor").classList.toggle("lleno", gana);
  document.getElementById("mensajeRegalo").textContent = gana
    ? "Listo: tu pedido lleva una portaproteína de regalo."
    : "Pasa los S/129 y te llevas una portaproteína gratis.";
  var pedidoBoton = document.getElementById("waPedido");
  if (pedidoBoton) {
    pedidoBoton.innerHTML = claves.length ? '<svg class="wa-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L4 20l1.2-3.6A8.5 8.5 0 1 1 20.5 11.5Z"/></svg>Enviar pedido' : "Ir al catálogo";
    pedidoBoton.href = claves.length ? wa : "#catalogo";
    pedidoBoton.target = claves.length ? "_blank" : "_self";
  }
  var codigo = document.getElementById("codigoPedido");
  if (codigo) codigo.textContent = claves.length ? "Pedido " + codigoPedido : "";
  var barraBoton = document.getElementById("waBarra");
  if (barraBoton) {
    barraBoton.textContent = claves.length ? "Ver carrito" : "Pedir";
    barraBoton.href = claves.length ? "#pedido" : wa;
    barraBoton.target = claves.length ? "_self" : "_blank";
    barraBoton.setAttribute("aria-label", claves.length ? "Ver carrito" : "Pedir por WhatsApp");
  }
  document.getElementById("barraTexto").innerHTML = claves.length
    ? "<b>" + soles(T) + "</b> · " + (gana ? "con portaproteína gratis" : "regalo al pasar S/129")
    : "<b>Barra vacía</b> · agrega tu primer disco";

  var placas = [];
  claves.forEach(function (k) { for (var i = 0; i < carrito[k]; i++) placas.push(itemDe(k)); });
  var html = placas.slice(0, 12).map(function (it) {
    var h = it.p >= 8000 ? 30 : it.p >= 4000 ? 24 : 17;
    return '<i class="placa" style="height:' + h + 'px;--c:' + it.grupo.hex + '"></i>';
  }).join("");
  document.getElementById("ladoIzq").innerHTML = html;
  // la barra se alarga según la cantidad de discos (máximo 12 por lado)
  var haltera = document.querySelector(".haltera");
  if (haltera) haltera.style.setProperty("--n", Math.min(12, placas.length));
  document.getElementById("ladoDer").innerHTML = html;
}

// ---------- datos para Google (productos con precio y disponibilidad) ----------
function publicarDatosGoogle() {
  var base = location.origin, n = 0, lista = [];
  GRUPOS.forEach(function (g) {
    g.items.forEach(function (it) {
      var imagenes = fotosDe(it).map(function (src) { return /^https?:/.test(src) ? src : base + (src.charAt(0) === "/" ? "" : "/") + src; });
      lista.push({
        "@type": "ListItem", position: ++n,
        item: {
          "@type": "Product", name: it.n, description: it.d || it.n, category: g.nombre,
          image: imagenes.length > 1 ? imagenes : imagenes[0],
          brand: { "@type": "Brand", name: "Love Fit Perú" },
          offers: {
            "@type": "Offer", priceCurrency: "PEN", price: (it.p / 100).toFixed(2), url: base + "/#" + g.id,
            availability: "https://schema.org/" + (agotado(it) ? "OutOfStock" : ultimas(it) ? "LimitedAvailability" : "InStock")
          }
        }
      });
    });
  });
  var sc = document.getElementById("datosProductos") || document.createElement("script");
  sc.type = "application/ld+json"; sc.id = "datosProductos";
  sc.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: "Catálogo Love Fit Perú", itemListElement: lista });
  if (!sc.parentNode) document.head.appendChild(sc);
}

function activarBusqueda() {
  var input = document.getElementById("buscadorProductos");
  var clear = document.getElementById("limpiarBusqueda");
  var result = document.getElementById("resultadoBusqueda");
  var empty = document.getElementById("sinResultados");
  if (!input || !clear || !result || !empty) return;
  var totalProductos = GRUPOS.reduce(function (n, g) { return n + g.items.length; }, 0);
  function filtrar() {
    var query = input.value.trim().toLowerCase();
    var encontrados = 0;
    document.querySelectorAll("#grupos .grupo").forEach(function (grupo) {
      var visibles = 0;
      grupo.querySelectorAll(".tarjeta").forEach(function (card) {
        var visible = !query || (card.getAttribute("data-search") || "").indexOf(query) > -1;
        card.hidden = !visible;
        if (visible) visibles++;
      });
      grupo.hidden = !!query && visibles === 0;
      encontrados += visibles;
    });
    clear.hidden = !query;
    empty.hidden = !query || encontrados > 0;
    result.textContent = query ? encontrados + (encontrados === 1 ? " producto" : " productos") : totalProductos + " productos";
  }
  input.addEventListener("input", filtrar);
  clear.addEventListener("click", function () { input.value = ""; input.focus(); filtrar(); });
}

document.addEventListener("click", function (e) {
  // cualquier enlace a #pedido abre el carrito lateral
  var enlace = e.target.closest('a[href="#pedido"]');
  if (enlace) { e.preventDefault(); abrirCarrito(); return; }
  // al pedir por WhatsApp, el pedido queda registrado en el panel
  if (e.target.closest("#waPedido") && Object.keys(carrito).length) {
    var falta = faltaDato(leerDatos());
    if (falta) { e.preventDefault(); marcarFalta(falta); return; }
    marcarFalta(null);
    registrarPedido();
  }
  // los enlaces internos dentro del carrito (p. ej. "Ver catálogo") lo cierran
  if (e.target.closest('#pedido a[href^="#"]')) cerrarCarrito();
  if (e.target.closest("#cerrarCarrito, #carritoFondo")) { cerrarCarrito(); return; }

  // ficha de producto
  if (e.target.closest("#fpCerrar, #fichaProductoFondo")) { cerrarProducto(); return; }
  if (e.target.closest("#fpAnterior")) { irAFoto(fotoActual() - 1); return; }
  if (e.target.closest("#fpSiguiente")) { irAFoto(fotoActual() + 1); return; }
  var punto = e.target.closest("#fpPuntos [data-foto]");
  if (punto) { irAFoto(+punto.getAttribute("data-foto")); return; }
  var mover = e.target.closest("[data-rel-mover]");
  if (mover) { var l = document.getElementById("fpRelLista"); l.scrollBy({ left: +mover.getAttribute("data-rel-mover") * l.clientWidth * 0.8, behavior: "smooth" }); return; }
  var rel = e.target.closest("[data-rel]");
  if (rel) { abrirProducto(rel.getAttribute("data-rel")); return; }
  var opcion = e.target.closest("#fpVariantes [data-variante]");
  if (opcion) { fichaVariante = opcion.getAttribute("data-variante"); pintarFicha(); return; }
  if (e.target.closest("#fpMenos")) { fichaCantidad = Math.max(1, fichaCantidad - 1); pintarFicha(); return; }
  if (e.target.closest("#fpMas")) { fichaCantidad = Math.min(99, fichaCantidad + 1); pintarFicha(); return; }
  if (e.target.closest("#fpAgregar")) { agregarDesdeFicha(false); return; }
  if (e.target.closest("#fpComprar")) { agregarDesdeFicha(true); return; }

  var b = e.target.closest("[data-sumar],[data-restar],[data-eliminar]");
  if (!b) {
    // tocar la tarjeta (o su botón "Elegir") abre el detalle; los botones de cantidad no
    var ver = e.target.closest("[data-ver]");
    if (ver && (!e.target.closest("[data-control]") || ver.closest("[data-control]"))) abrirProducto(ver.getAttribute("data-ver"));
    return;
  }
  if (b.hasAttribute("data-eliminar")) { delete carrito[b.getAttribute("data-eliminar")]; pintar(); }
  else if (b.hasAttribute("data-sumar")) {
    var clave = b.getAttribute("data-sumar"), it = itemDe(clave);
    if (!it) return;
    // fuera del carrito, un producto con opciones o agotado se abre en su ficha
    if (!b.closest("#pedido") && (variantes(it).length || agotado(it))) { abrirProducto(it.id); return; }
    cambiar(clave, 1);
    if (!b.closest("#pedido")) mostrarAviso(it, separar(clave).v);
  }
  else cambiar(b.getAttribute("data-restar"), -1);
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && document.querySelector("#fpGaleria.con-zoom")) { quitarZoom(); return; }
  if (e.key === "Escape" && !cerrarProducto()) cerrarCarrito();
  if (fichaId && (e.key === "ArrowLeft" || e.key === "ArrowRight") && document.getElementById("fpGaleria").children.length > 1 && !/INPUT|TEXTAREA/.test((e.target || {}).tagName)) {
    irAFoto(fotoActual() + (e.key === "ArrowRight" ? 1 : -1));
  }
});
(function () {
  var f = document.getElementById("datosEntrega");
  if (!f) return;
  function alCambiar(e) {
    guardarDatos();
    var wa = document.getElementById("waPedido");
    if (wa && Object.keys(carrito).length) wa.href = enlaceWA();
    var campo = e.target.closest("fieldset") || e.target;
    if (campo.classList.contains("falta")) { campo.classList.remove("falta"); document.getElementById("deError").hidden = true; }
  }
  f.addEventListener("input", alCambiar);
  f.addEventListener("change", alCambiar);
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  var gal = document.getElementById("fpGaleria"), t;
  if (gal) gal.addEventListener("scroll", function () { clearTimeout(t); t = setTimeout(function () { marcarPunto(fotoActual()); }, 60); }, { passive: true });
})();

// textos editables desde /admin (si no hay, quedan los del HTML)
function aplicarTextos() {
  var t = window.LOVEFIT_TEXTOS || {};
  [["catalogoEtiqueta", "textoCatEtiqueta"], ["catalogoTitulo", "textoCatTitulo"], ["catalogoTexto", "textoCatTexto"]].forEach(function (par) {
    var el = document.getElementById(par[1]);
    if (el && typeof t[par[0]] === "string" && t[par[0]].trim()) el.textContent = t[par[0]].trim();
  });
  // portada: título, texto, botones y beneficios
  document.querySelectorAll("[data-texto]").forEach(function (el) {
    var v = t[el.getAttribute("data-texto")];
    if (typeof v === "string" && v.trim()) el.textContent = v.trim();
  });
  // imagen de fondo de la portada (se mantiene el degradado oscuro de encima)
  var portada = document.querySelector(".portada");
  if (portada && typeof t.heroImagen === "string" && /^(\/api\/foto\?p=fotos%2F[A-Za-z0-9._%-]+|fotos\/[A-Za-z0-9._-]+)$/.test(t.heroImagen)) {
    var fondo = getComputedStyle(portada).backgroundImage || "";
    var nuevo = 'url("' + t.heroImagen + '")';
    portada.style.setProperty("background-image", /url\(/.test(fondo) ? fondo.replace(/url\([^)]*\)\s*$/, nuevo) : nuevo, "important");
  }
  // logo (cabecera, pie, pantalla de carga e ícono de la pestaña)
  var logoOk = typeof t.logo === "string" && /^(\/api\/foto\?p=fotos%2F[A-Za-z0-9._%-]+|fotos\/[A-Za-z0-9._-]+)$/.test(t.logo);
  try { if (logoOk) localStorage.setItem("lovefit-logo", t.logo); else localStorage.removeItem("lovefit-logo"); } catch (e) {}
  document.querySelectorAll("[data-logo]").forEach(function (i) { i.src = logoOk ? t.logo : "fotos/logo.png"; });
  if (logoOk) document.querySelectorAll("[data-favicon]").forEach(function (l) { l.href = t.logo; });
  // redes sociales (solo direcciones web)
  document.querySelectorAll("[data-red]").forEach(function (a) {
    var v = t[a.getAttribute("data-red")];
    if (typeof v === "string" && /^https?:\/\/\S+$/i.test(v.trim())) a.href = v.trim();
  });
  // número de WhatsApp: botones, mensaje de pedido y número escrito
  if (typeof t.whatsapp === "string" && /^\d{9,15}$/.test(t.whatsapp)) {
    var anterior = WHATSAPP;
    WHATSAPP = t.whatsapp;
    document.querySelectorAll('a[href*="wa.me/' + anterior + '"]').forEach(function (a) { a.href = a.href.replace("wa.me/" + anterior, "wa.me/" + WHATSAPP); });
    var local = WHATSAPP.replace(/^51(?=\d{9}$)/, "");
    var escrito = local.length === 9 ? local.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : local;
    document.querySelectorAll(".numero").forEach(function (n) { if (/^\d{3} \d{3} \d{3}$/.test(n.textContent.trim())) n.textContent = escrito; });
  }
  // botón del inicio: texto y enlace (solo direcciones web http/https)
  var boton = document.getElementById("textoHeroBoton");
  if (boton) {
    if (typeof t.heroBotonTexto === "string" && t.heroBotonTexto.trim()) boton.textContent = t.heroBotonTexto.trim();
    if (typeof t.heroBotonLink === "string" && /^https?:\/\//i.test(t.heroBotonLink.trim())) boton.href = t.heroBotonLink.trim();
  }
}

// ---------- políticas (pie de página) ----------
var POLITICAS = {
  "envios": {
    "titulo": "Envíos",
    "texto": "Hacemos envíos a todo el Perú.\n• Lima: coordinamos la entrega por WhatsApp. El costo depende del distrito.\n• Provincias: enviamos por agencia (por ejemplo, Shalom). El costo del envío lo paga el cliente.\n• Despachamos tu pedido cuando se confirma el pago.\n• Te enviamos la foto de la guía o el código para que hagas el seguimiento.\nLos tiempos de entrega dependen del destino y de la agencia."
  },
  "cambios": {
    "titulo": "Cambios y devoluciones",
    "texto": "Revisa tu pedido apenas lo recibas.\n• Si llega dañado o no es lo que pediste, escríbenos por WhatsApp dentro de las 48 horas con fotos del producto y del empaque.\n• Cambiamos el producto si llegó con fallas o si nos equivocamos en tu pedido, sin costo para ti.\n• Para cambios por otro motivo, el producto debe estar sin uso y en su empaque original. El costo del envío corre por tu cuenta.\n• Las ediciones únicas no tienen cambio, salvo que lleguen con fallas.\nSi no tenemos un producto para el cambio, te devolvemos el dinero por el mismo medio de pago."
  },
  "pagos": {
    "titulo": "Pagos",
    "texto": "Aceptamos Yape, Plin y transferencia bancaria.\n• Al enviar tu pedido por WhatsApp te pasamos los datos para pagar.\n• Envíanos la captura del pago para confirmar tu pedido.\n• Los precios están en soles. El costo de envío no está incluido en el total del carrito."
  },
  "privacidad": {
    "titulo": "Privacidad",
    "texto": "Usamos tus datos (nombre, distrito, dirección y celular) solo para coordinar y entregar tu pedido.\n• No los vendemos ni los compartimos, salvo con la agencia de envío cuando es necesario para la entrega.\n• Puedes pedirnos que los eliminemos escribiéndonos por WhatsApp.\n• La tienda guarda tu carrito y tus datos de entrega en tu propio navegador para que no tengas que escribirlos otra vez."
  }
};
var CLAVE_POLITICA = { envios: "politicaEnvios", cambios: "politicaCambios", pagos: "politicaPagos", privacidad: "politicaPrivacidad" };
var politicaFoco = null;
function textoPolitica(k) {
  var t = window.LOVEFIT_TEXTOS || {}, v = t[CLAVE_POLITICA[k]];
  return typeof v === "string" && v.trim() ? v.trim() : POLITICAS[k].texto;
}
// arma el texto: las líneas que empiezan con • o - son viñetas; el resto, párrafos
function pintarPolitica(k) {
  var cuerpo = document.getElementById("polCuerpo");
  cuerpo.innerHTML = "";
  var lista = null;
  textoPolitica(k).split(/\r?\n/).forEach(function (linea) {
    linea = linea.trim();
    if (!linea) { lista = null; return; }
    if (/^[•\-*]\s*/.test(linea)) {
      if (!lista) { lista = document.createElement("ul"); cuerpo.appendChild(lista); }
      var li = document.createElement("li"); li.textContent = linea.replace(/^[•\-*]\s*/, ""); lista.appendChild(li);
    } else {
      lista = null;
      var p = document.createElement("p"); p.textContent = linea; cuerpo.appendChild(p);
    }
  });
  document.querySelectorAll("#polTabs [data-pol]").forEach(function (b) {
    var activa = b.getAttribute("data-pol") === k;
    b.classList.toggle("activa", activa); b.setAttribute("aria-selected", String(activa));
  });
  cuerpo.scrollTop = 0;
}
function abrirPolitica(k) {
  var modal = document.getElementById("politicas"), fondo = document.getElementById("politicasFondo");
  if (!modal || !POLITICAS[k]) return;
  if (modal.hidden) politicaFoco = document.activeElement;
  pintarPolitica(k);
  modal.hidden = false; fondo.hidden = false;
  requestAnimationFrame(function () { modal.classList.add("abierta"); fondo.classList.add("abierto"); });
  document.documentElement.classList.add("carrito-abierto");
  setTimeout(function () { modal.setAttribute("tabindex", "-1"); try { modal.focus({ preventScroll: true }); } catch (e) {} }, 60);
}
function cerrarPolitica() {
  var modal = document.getElementById("politicas"), fondo = document.getElementById("politicasFondo");
  if (!modal || modal.hidden) return false;
  modal.classList.remove("abierta"); fondo.classList.remove("abierto");
  document.documentElement.classList.remove("carrito-abierto");
  setTimeout(function () { if (!modal.classList.contains("abierta")) { modal.hidden = true; fondo.hidden = true; } }, 220);
  if (politicaFoco && politicaFoco.focus && !esTactil()) politicaFoco.focus();
  return true;
}
document.addEventListener("click", function (e) {
  var abrir = e.target.closest("[data-politica]");
  if (abrir) { abrirPolitica(abrir.getAttribute("data-politica")); return; }
  var tab = e.target.closest("#polTabs [data-pol]");
  if (tab) { pintarPolitica(tab.getAttribute("data-pol")); return; }
  if (e.target.closest("#polCerrar, #politicasFondo")) cerrarPolitica();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarPolitica(); }, true);

// ---------- aviso pequeño de pedidos recientes (abajo a la derecha) ----------
// Muestra pedidos reales (solo departamento y producto). Si hay pocos, intercala avisos de envío
// que no dicen que alguien compró: "Enviamos a Cusco".
var DEPARTAMENTOS = ["Arequipa", "Cusco", "La Libertad", "Piura", "Lambayeque", "Junín", "Ica", "Puno", "Tacna", "Áncash", "Cajamarca", "Loreto", "San Martín", "Ayacucho", "Ucayali", "Huánuco", "Moquegua", "Tumbes", "Callao", "Apurímac", "Amazonas", "Pasco", "Madre de Dios", "Huancavelica", "Lima"];
var CLAVE_RECIENTES = "lovefit-recientes-off";
function haceCuanto(h) {
  if (h < 1) return "hace un momento";
  if (h < 24) return "hace " + h + (h === 1 ? " hora" : " horas");
  var d = Math.round(h / 24);
  return d === 1 ? "hace 1 día" : "hace " + d + " días";
}
function barajar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function armarAvisos(reales) {
  var disponibles = [];
  Object.keys(indice).forEach(function (id) { if (!agotado(indice[id])) disponibles.push(indice[id]); });
  var lista = reales.filter(function (r) { return indice[r.id]; }).map(function (r) {
    return { it: indice[r.id], titulo: "Pedido listo · " + r.d, linea: indice[r.id].n + (r.mas > 0 ? " + " + r.mas + " más" : ""), pie: haceCuanto(r.h) };
  });
  if (lista.length < 4 && disponibles.length) {
    var deps = barajar(DEPARTAMENTOS.slice()), prods = barajar(disponibles.slice()), extra = [];
    for (var i = 0; i < 6; i++) extra.push({ it: prods[i % prods.length], titulo: "Enviamos a " + deps[i], linea: prods[i % prods.length].n, pie: "Envíos a todo el Perú" });
    var mezcla = [];
    while (lista.length || extra.length) { if (lista.length) mezcla.push(lista.shift()); if (extra.length) mezcla.push(extra.shift()); }
    lista = mezcla;
  }
  return lista;
}
function iniciarRecientes() {
  try { if (sessionStorage.getItem(CLAVE_RECIENTES)) return; } catch (e) {}
  if (location.protocol === "file:" || !Object.keys(indice).length) return;
  fetch("/api/recientes").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (reales) {
    var avisos = armarAvisos(Array.isArray(reales) ? reales : []);
    if (!avisos.length) return;
    var caja = document.createElement("div");
    caja.className = "reciente"; caja.setAttribute("role", "status");
    caja.innerHTML = '<button type="button" class="reciente-ver"><img alt=""><span><b></b><em></em><small></small></span></button>' +
      '<button type="button" class="reciente-cerrar" aria-label="Ocultar avisos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    document.body.appendChild(caja);
    var n = 0, actual = null, timer;
    function ocupado() {
      var a = document.getElementById("carritoAviso");
      return document.documentElement.classList.contains("carrito-abierto") || (a && a.classList.contains("visible")) || document.hidden;
    }
    function siguiente() {
      if (n >= 8) return;
      if (ocupado()) { timer = setTimeout(siguiente, 6000); return; }
      actual = avisos[n % avisos.length]; n++;
      caja.querySelector("img").src = foto(actual.it);
      caja.querySelector("b").textContent = actual.titulo;
      caja.querySelector("em").textContent = actual.linea;
      caja.querySelector("small").textContent = actual.pie;
      caja.classList.toggle("con-barra", !!document.querySelector(".barra-fija.is-visible"));
      caja.classList.add("visible");
      timer = setTimeout(function () { caja.classList.remove("visible"); timer = setTimeout(siguiente, 16000); }, 6000);
    }
    caja.querySelector(".reciente-ver").addEventListener("click", function () { if (actual) { caja.classList.remove("visible"); abrirProducto(actual.it.id); } });
    caja.querySelector(".reciente-cerrar").addEventListener("click", function () {
      clearTimeout(timer); caja.classList.remove("visible");
      try { sessionStorage.setItem(CLAVE_RECIENTES, "1"); } catch (e) {}
    });
    siguiente();
  });
}
window.addEventListener("load", function () { setTimeout(iniciarRecientes, 9000); });

function iniciar() {
  aplicarTextos();
  prepararDatos();
  recuperarCarrito();
  cargarDatos();
  montarMenu();
  montar();
  activarBusqueda();
  pintar();
  publicarDatosGoogle();
  if (location.hash === "#pedido") abrirCarrito();
}
(function () {
  if (window.LOVEFIT_GRUPOS) return iniciar();
  // Primero el catálogo editado en /admin (Vercel); si falla, el productos.js del repo.
  var fuentes = location.protocol === "file:" ? ["productos.js"] : ["/api/productos", "productos.js?t=" + Date.now()];
  (function cargar(i) {
    if (i >= fuentes.length) { document.getElementById("grupos").innerHTML = '<p class="vacio">No se pudo cargar el catálogo. Recarga la página.</p>'; return; }
    var sc = document.createElement("script");
    sc.src = fuentes[i];
    sc.onload = function () { if (window.LOVEFIT_GRUPOS) iniciar(); else cargar(i + 1); };
    sc.onerror = function () { cargar(i + 1); };
    document.head.appendChild(sc);
  })(0);
})();

window.addEventListener("scroll",function(){var header=document.querySelector(".cabecera");if(header)header.classList.toggle("is-scrolled",window.scrollY>24);},{passive:true});
(function(){
  var barra=document.querySelector(".barra-fija");
  if(!barra)return;
  function actualizar(){
    barra.classList.toggle("is-visible",window.scrollY>120);
  }
  actualizar();
  window.addEventListener("scroll",actualizar,{passive:true});
})();
// "Pedidos reales" en celular: puntos que indican qué tarjeta se ve (y llevan a cada una)
(function(){
  var fila=document.querySelector(".referencias-grid"),puntos=document.getElementById("referenciasPuntos");
  if(!fila||!puntos)return;
  var botones=puntos.querySelectorAll("button"),tarjetas=fila.children;
  function actual(){var i=0,menor=1e9;for(var k=0;k<tarjetas.length;k++){var d=Math.abs(tarjetas[k].offsetLeft-fila.offsetLeft-fila.scrollLeft);if(d<menor){menor=d;i=k;}}return i;}
  function marcar(){var i=actual();for(var k=0;k<botones.length;k++)botones[k].classList.toggle("activo",k===i);}
  var t;fila.addEventListener("scroll",function(){clearTimeout(t);t=setTimeout(marcar,60);},{passive:true});
  puntos.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var i=Array.prototype.indexOf.call(botones,b);var c=tarjetas[i];if(c)fila.scrollTo({left:c.offsetLeft-fila.offsetLeft-6,behavior:"smooth"});});
})();
(function(){
  var header=document.querySelector(".cabecera");
  var toggle=document.querySelector(".nav-toggle");
  var menu=document.getElementById("menuCategorias");
  if(!header||!toggle||!menu)return;
  var groups=Array.prototype.slice.call(menu.querySelectorAll(".nav-grupo"));
  function closeGroups(){groups.forEach(function(group){group.classList.remove("is-open");var button=group.querySelector(".nav-grupo-boton");if(button)button.setAttribute("aria-expanded","false");});}
  function closeMenu(){closeGroups();header.classList.remove("menu-abierto");toggle.setAttribute("aria-expanded","false");toggle.querySelector("span[aria-hidden]").textContent="☰";}
  toggle.addEventListener("click",function(){var open=!header.classList.contains("menu-abierto");header.classList.toggle("menu-abierto",open);toggle.setAttribute("aria-expanded",String(open));toggle.querySelector("span[aria-hidden]").textContent=open?"×":"☰";});
  groups.forEach(function(group){var button=group.querySelector(".nav-grupo-boton");if(!button)return;button.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();var open=!group.classList.contains("is-open");closeGroups();group.classList.toggle("is-open",open);button.setAttribute("aria-expanded",String(open));});});
  menu.addEventListener("click",function(e){if(e.target.closest("a"))closeMenu();});
  document.addEventListener("click",function(e){if(!header.contains(e.target))closeMenu();});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMenu();});
  window.addEventListener("resize",function(){if(window.innerWidth>980)closeMenu();},{passive:true});
})();
