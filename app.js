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
var RACK = [
  { t: "Calentamiento", r: "Hasta S/30", c: "var(--verde)", ids: ["llavero-mancuerna", "llavero-hexagonal", "pulsera", "collar-disco"] },
  { t: "Serie de trabajo", r: "De S/35 a S/59", c: "var(--amarillo)", ids: ["mancuerna-peluche", "llavero-barra", "llavero-oso", "pack-black-1", "mini-rack", "mono-mamado"] },
  { t: "Carga pesada", r: "De S/80 a S/85", c: "var(--azul)", ids: ["oso-mamado", "gato-mamado"] },
  { t: "Récord personal", r: "S/119", c: "var(--rojo)", ids: ["rack-squat"] }
];

var indice = {}, carrito = {};
function prepararDatos() {
  GRUPOS = (window.LOVEFIT_GRUPOS || []).map(function (g) {
    var copia = Object.assign({}, g);
    copia.items = (g.items || []).filter(function (it) { return !it.oculto; });
    return copia;
  }).filter(function (g) { return g.items.length; });
  GRUPOS.forEach(function (g) { g.items.forEach(function (it) { it.grupo = g; indice[it.id] = it; }); });
  RACK.forEach(function (f) { f.ids = f.ids.filter(function (id) { return indice[id]; }); });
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

function soles(c) { return "S/ " + (c / 100).toFixed(2); }
function total() { return Object.keys(carrito).reduce(function (s, id) { return s + indice[id].p * carrito[id]; }, 0); }
function cambiar(id, d) {
  var q = (carrito[id] || 0) + d;
  if (q <= 0) delete carrito[id]; else carrito[id] = q;
  pintar();
}
function controlHTML(id) {
  var q = carrito[id];
  if (!q) return '<button class="btn agregar" type="button" data-sumar="' + id + '">Agregar</button>';
  return '<span class="pasos"><button type="button" data-restar="' + id + '" aria-label="Quitar uno">−</button><output>' + q + '</output><button type="button" data-sumar="' + id + '" aria-label="Agregar uno">+</button></span>';
}

function montar() {
  document.getElementById("grupos").innerHTML = GRUPOS.map(function (g) {
    return '<section class="grupo' + (g.oscuro ? " oscuro" : "") + '" id="' + g.id + '" style="--color:' + g.color + '">' +
      '<div class="grupo-titulo"><i></i><div><h3>' + esc(g.nombre) + '</h3><span>' + esc(g.nota) + '</span></div></div>' +
      '<div class="tarjetas" style="--cols:' + g.cols + '">' + g.items.map(function (it) {
        var badge = it.a ? "OFERTA" : etiquetaGrupo(g);
        var searchText = (it.n + " " + it.d + " " + g.nombre + " " + g.nota).toLowerCase().replace(/"/g, "&quot;");
        return '<article class="tarjeta" data-search="' + searchText + '"><div class="foto"><span class="foto-badge' + (badge ? "" : " is-empty") + '">' + badge + '</span><img src="' + foto(it) + '" alt="' + esc(it.n) + '" loading="lazy" decoding="async"></div>' +
          '<div class="tarjeta-cuerpo"><h4>' + esc(it.n) + '</h4><p>' + esc(it.d) + '</p><div class="precio-fila"><div class="precio">' +
          (it.a ? '<s>' + soles(it.a) + '</s>' : "") + soles(it.p) + '</div><div data-control="' + it.id + '"></div></div></div></article>';
      }).join("") + '</div></section>';
  }).join("");
  document.getElementById("rack").innerHTML = RACK.map(function (f) {
    return '<div class="rack-fila" style="--color:' + f.c + '"><div class="plato"></div><div><h3>' + f.t + '</h3><div class="rango">' + f.r + '</div></div><div class="rack-items">' +
      f.ids.map(function (id) { return '<button type="button" data-sumar="' + id + '">' + indice[id].n + ' · ' + soles(indice[id].p) + '</button>'; }).join("") + '</div></div>';
  }).join("");
}

function enlaceWA() {
  var ids = Object.keys(carrito), t;
  if (!ids.length) t = "Hola Love Fit Perú, quiero información del catálogo";
  else t = "Hola Love Fit Perú, quiero pedir:\n" + ids.map(function (id) {
    return "• " + carrito[id] + " x " + indice[id].n + " (" + soles(indice[id].p * carrito[id]) + ")";
  }).join("\n") + "\nTotal: " + soles(total()) + (total() > REGALO_DESDE ? "\nCon mi portaproteína de regalo" : "") + "\nEnvío a: ";
  return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(t);
}

function pintar() {
  var T = total(), ids = Object.keys(carrito), wa = enlaceWA(), gana = T > REGALO_DESDE;
  var unidades = Object.keys(carrito).reduce(function (n, id) { return n + carrito[id]; }, 0);
  var headerCount = document.getElementById("headerCartCount");
  if (headerCount) headerCount.textContent = unidades;
  var cartLink = document.querySelector(".header-cart");
  if (cartLink) cartLink.setAttribute("aria-label", unidades ? "Ver carrito, " + unidades + " producto" + (unidades === 1 ? "" : "s") : "Ver carrito vacío");
  document.querySelectorAll("[data-control]").forEach(function (el) { el.innerHTML = controlHTML(el.getAttribute("data-control")); });
  document.getElementById("lista").innerHTML = ids.length ? ids.map(function (id) {
    return '<div class="linea"><img class="linea-foto" src="' + foto(indice[id]) + '" alt="" width="56" height="56" loading="lazy" decoding="async"><b>' + esc(indice[id].n) + '</b><div class="derecha">' + controlHTML(id) + '<span>' + soles(indice[id].p * carrito[id]) + '</span><button class="eliminar-item" type="button" data-eliminar="' + id + '" aria-label="Eliminar ' + indice[id].n + '" title="Eliminar producto">×</button></div></div>';
  }).join("") : '<div class="vacio">Tu barra está vacía. Agrega un producto del catálogo para empezar.</div>';
  document.getElementById("total").textContent = soles(T);
  var resumen = document.querySelector(".resumen");
  var estadoPedido = document.getElementById("estadoPedido");
  if (resumen) resumen.classList.toggle("resumen-vacio", !ids.length);
  if (estadoPedido) estadoPedido.textContent = ids.length ? (gana ? "Tu pedido incluye una portaproteína de regalo." : "Suma productos hasta superar S/129 y recibe un regalo.") : "Tu barra está vacía · agrega un producto para empezar.";
  document.getElementById("medidor").querySelector("i").style.width = Math.min(100, T / REGALO_DESDE * 100) + "%";
  document.getElementById("medidor").classList.toggle("lleno", gana);
  document.getElementById("mensajeRegalo").textContent = gana
    ? "Listo: tu pedido lleva una portaproteína de regalo."
    : "Pasa los S/129 y te llevas una portaproteína gratis.";
  var pedidoBoton = document.getElementById("waPedido");
  if (pedidoBoton) {
    pedidoBoton.textContent = ids.length ? "Pedir por WhatsApp" : "Ir al catálogo";
    pedidoBoton.href = ids.length ? wa : "#catalogo";
    pedidoBoton.target = ids.length ? "_blank" : "_self";
  }
  var barraBoton = document.getElementById("waBarra");
  if (barraBoton) {
    barraBoton.textContent = ids.length ? "Ver carrito" : "Pedir";
    barraBoton.href = ids.length ? "#pedido" : wa;
    barraBoton.target = ids.length ? "_self" : "_blank";
    barraBoton.setAttribute("aria-label", ids.length ? "Ver carrito" : "Pedir por WhatsApp");
  }
  document.getElementById("barraTexto").innerHTML = ids.length
    ? "<b>" + soles(T) + "</b> · " + (gana ? "con portaproteína gratis" : "regalo al pasar S/129")
    : "<b>Barra vacía</b> · agrega tu primer disco";

  var placas = [];
  ids.forEach(function (id) { for (var i = 0; i < carrito[id]; i++) placas.push(indice[id]); });
  var html = placas.slice(0, 12).map(function (it) {
    var h = it.p >= 8000 ? 30 : it.p >= 4000 ? 24 : 17;
    return '<i class="placa" style="height:' + h + 'px;--c:' + it.grupo.hex + '"></i>';
  }).join("");
  document.getElementById("ladoIzq").innerHTML = html;
  document.getElementById("ladoDer").innerHTML = html;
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
  var b = e.target.closest("[data-sumar],[data-restar],[data-eliminar]");
  if (!b) return;
  if (b.hasAttribute("data-eliminar")) { delete carrito[b.getAttribute("data-eliminar")]; pintar(); }
  else if (b.hasAttribute("data-sumar")) cambiar(b.getAttribute("data-sumar"), 1);
  else cambiar(b.getAttribute("data-restar"), -1);
});

function iniciar() {
  prepararDatos();
  montarMenu();
  montar();
  activarBusqueda();
  pintar();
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
(function(){
  var boton=document.getElementById("botonArriba");
  if(!boton)return;
  function actualizar(){boton.classList.toggle("is-visible",window.scrollY>420);}
  actualizar();
  window.addEventListener("scroll",actualizar,{passive:true});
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
