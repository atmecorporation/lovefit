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

// Datos tomados del catálogo de noviembre 2026. Precios en céntimos.
var GRUPOS = [
  { id: "peluches", nombre: "Peluches mamados", nota: "Felpa con más músculo que tú", color: "var(--rojo)", hex: "#e23b34", cols: 4, items: [
    { id: "oso-mamado", n: "Oso Mamado", d: "30 cm.", p: 8000 },
    { id: "gato-mamado", n: "Gato Mamado", d: "30 cm. Blanco, negro, gris o de colores.", p: 8500 },
    { id: "mono-mamado", n: "Mono Mamado", d: "25 cm. Rosado o negro.", p: 5900, a: 6900 },
    { id: "mancuerna-peluche", n: "Mancuerna de peluche", d: "20 cm. La única que no pesa.", p: 3500, a: 4000 }
  ]},
  { id: "mesa", nombre: "Accesorios de mesa", nota: "Para entrenar con la vista en la oficina", color: "var(--azul)", hex: "#2f6fe0", cols: 3, items: [
    { id: "mini-rack", n: "Mini Rack portalapiceros", d: "También portacelular. Incluye barra con 4 discos.", p: 5000, a: 6990 },
    { id: "posavasos", n: "Posavasos Discos", d: "4 discos de colores con soporte.", p: 5500 },
    { id: "rack-squat", n: "Mini Rack Squat", d: "18 cm de alto, 12 cm de ancho. 10 discos de colores y ángulo ajustable.", p: 11900, a: 13000 }
  ]},
  { id: "llaveros", nombre: "Llaveros gymrat", nota: "Tu gimnasio entra en el bolsillo", color: "var(--amarillo)", hex: "#f4c52b", cols: 3, oscuro: true, items: [
    { id: "llavero-mancuerna", n: "Llavero Mancuerna", d: "Por unidad.", p: 1500 },
    { id: "llavero-hexagonal", n: "Llavero Mancuerna Hexagonal", d: "Por unidad.", p: 2500, a: 2990 },
    { id: "llavero-barra", n: "Llavero Barra + Discos", d: "Desmontable, 5 cm.", p: 3990 },
    { id: "llavero-oso", n: "Llavero Oso Mamado", d: "10 cm, con polo manga cero y pantalón oversize.", p: 4500 },
    { id: "llavero-mono", n: "Llavero Mono Mamado", d: "14 cm.", p: 4990 },
    { id: "pack-black-1", n: "Pack Black 1", d: "Mancuerna, mini disco, mini shaker y mini pesa rusa con cinta de silicona.", p: 5000 }
  ]},
  { id: "joyas", nombre: "Pulseras y collares", nota: "Para usar cuando no estás entrenando, o sea, nunca", color: "var(--verde)", hex: "#2fa35f", cols: 2, items: [
    { id: "pulsera", n: "Pulsera gymrat", d: "Unisex, con nudo ajustable de 17 a 29 cm. Gun Black, Black Silver, Golden Black, Golden Brown, Silver Brown, Gun Brown, Gun Red o Silver Red.", p: 2500, a: 3000 },
    { id: "collar-disco", n: "Collar Disco 2.0", d: "Disco de dos caras: No Pain adelante, Barbell atrás. Plateado o negro.", p: 2590, a: 3590 }
  ]}
];
// Productos incorporados desde catalogo-drive.pdf
GRUPOS.push({ id: "novedades-pdf", nombre: "Novedades del catálogo", nota: "Nuevos peluches para subir la carga", color: "var(--red)", hex: "#e23b34", cols: 4, items: [
  { id: "muscle-shark-30", n: "Muscle Shark 30 cm", d: "Peluche mamado. Cada uno.", p: 9000, a: 9990 },
  { id: "perro-mamado", n: "Perro Mamado", d: "23 cm. Peluche gymrat.", p: 7000, a: 7900 },
  { id: "bulbasaur-mamado", n: "Bulbasaur Mamado", d: "45 cm. Felpa suave y algodón.", p: 12000 },
  { id: "charmander-mamado", n: "Charmander Mamado", d: "45 cm. Felpa suave y algodón.", p: 12000 },
  { id: "muscle-shark-25", n: "Muscle Shark 25 cm", d: "Cada uno.", p: 6000, a: 6900 },
  { id: "pesa-rusa-peluche", n: "Pesa Rusa de peluche", d: "23 cm. Cada uno.", p: 4000, a: 4500 },
  { id: "batman-mamado", n: "Batman Mamado", d: "27 cm. Edición nueva.", p: 5900 },
  { id: "hello-kitty-mamada-30", n: "Hello Kitty Mamado 30 cm", d: "Peluche mamado.", p: 7990, a: 8990 },
  { id: "hello-kitty-mamada-55", n: "Hello Kitty Mamado 55 cm", d: "Peluche mamado tamaño grande.", p: 13990, a: 15990 }
]});
GRUPOS.push({ id: "llaveros-pdf", nombre: "Nuevos llaveros", nota: "Más fierros para el bolsillo", color: "var(--amarillo)", hex: "#f4c52b", cols: 4, oscuro: true, items: [
  { id: "llavero-hexagonal-pdf", n: "Llavero Mancuerna Hexagonal", d: "Por unidad.", p: 2500, a: 2990 },
  { id: "llavero-disco-fitness", n: "Llavero Disco Fitness", d: "Por unidad.", p: 2500, a: 2990 },
  { id: "llavero-mini-shaker", n: "Llavero Mini Shaker", d: "Por unidad.", p: 2500, a: 2990 },
  { id: "llavero-pesa-rusa", n: "Llavero Pesa Rusa", d: "Por unidad.", p: 2500, a: 2990 },
  { id: "llavero-barra-pink-black", n: "Llavero Barra Pink Black", d: "Desmontable. Mide 5 cm.", p: 3990, a: 4990 },
  { id: "llavero-barra-lila", n: "Llavero Barra Lila", d: "Desmontable. Mide 5 cm.", p: 3990 },
  { id: "llavero-oso-pdf", n: "Llavero Oso Mamado", d: "10 cm. Con polo manga cero.", p: 4500 },
  { id: "llavero-mono-pdf", n: "Llavero Mono Mamado", d: "14 cm.", p: 4990 },
  { id: "llavero-audifonos", n: "Llavero Audífonos", d: "Por unidad.", p: 2500 }
]});GRUPOS.push({ id: "packs-pdf", nombre: "Packs completos", nota: "Más accesorios, una sola carga", color: "var(--azul)", hex: "#2f6fe0", cols: 4, items: [ { id: "pack-black-2", n: "Pack Black 2", d: "Mancuerna hexagonal, mini disco, mini shaker y mini pesa rusa.", p: 6000 }, { id: "pack-black-3", n: "Pack Black 3", d: "Barra + discos de colores, mancuerna, mini shaker y mini disco.", p: 6500 }, { id: "pack-black-4", n: "Pack Black 4", d: "Barra + discos negro, mancuerna hexagonal, mini disco y mini pesa rusa.", p: 7000 }, { id: "pack-black-5", n: "Pack Black 5", d: "Barra + discos de colores, mancuerna hexagonal, mini shaker y mini pesa rusa.", p: 7500 }, { id: "pack-yellow-1", n: "Pack Yellow 1.0", d: "Mini shaker, mini pesa rusa y mini disco.", p: 5000 }, { id: "pack-yellow-2", n: "Pack Yellow 2.0", d: "Mini shaker, mini pesa rusa, mini disco y barra con discos.", p: 6500 }, { id: "pack-red-2", n: "Pack Red 2.0", d: "Mini pesa rusa, botella estilo Stanley y mini disco.", p: 5000 }, { id: "pack-red-3", n: "Pack Red 3.0", d: "Mini shaker, mini pesa rusa, mini disco y barra con discos.", p: 6500 }, { id: "pack-pink-1-1", n: "Pack Pink 1.1", d: "Mancuerna hexagonal, botella estilo Stanley y mini disco.", p: 5000 }, { id: "pack-pink-2", n: "Pack Pink 2.0", d: "Mancuerna hexagonal, mini pesa rusa, mini disco y mini shaker.", p: 6000 }, { id: "pack-lila-1", n: "Pack Lila 1.0", d: "Mini shaker, mini pesa rusa y mini disco.", p: 5000 }, { id: "pack-lila-2", n: "Pack Lila 2.0", d: "Mini pesa rusa, botella estilo Stanley y mini disco.", p: 5000 }, { id: "pack-lila-3", n: "Pack Lila 3.0", d: "Mini pesa rusa, mini shaker, mancuerna hexagonal y mini disco.", p: 6000 } ]});
var RACK = [
  { t: "Calentamiento", r: "Hasta S/30", c: "var(--verde)", ids: ["llavero-mancuerna", "llavero-hexagonal", "pulsera", "collar-disco"] },
  { t: "Serie de trabajo", r: "De S/35 a S/59", c: "var(--amarillo)", ids: ["mancuerna-peluche", "llavero-barra", "llavero-oso", "pack-black-1", "mini-rack", "mono-mamado"] },
  { t: "Carga pesada", r: "De S/80 a S/85", c: "var(--azul)", ids: ["oso-mamado", "gato-mamado"] },
  { t: "Récord personal", r: "S/119", c: "var(--rojo)", ids: ["rack-squat"] }
];

var indice = {}, carrito = {};
GRUPOS.forEach(function (g) { g.items.forEach(function (it) { it.grupo = g; indice[it.id] = it; }); });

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
      '<div class="grupo-titulo"><i></i><div><h3>' + g.nombre + '</h3><span>' + g.nota + '</span></div></div>' +
      '<div class="tarjetas" style="--cols:' + g.cols + '">' + g.items.map(function (it) {
        var badge = it.a ? "OFERTA" : g.id === "packs-pdf" ? "PACK" : g.id.indexOf("-pdf") > -1 ? "NUEVO" : "";
        var searchText = (it.n + " " + it.d + " " + g.nombre + " " + g.nota).toLowerCase().replace(/"/g, "&quot;");
        return '<article class="tarjeta" data-search="' + searchText + '"><div class="foto"><span class="foto-badge' + (badge ? "" : " is-empty") + '">' + badge + '</span><img src="fotos/' + it.id + '.webp" alt="' + it.n + '" loading="lazy" decoding="async"></div>' +
          '<div class="tarjeta-cuerpo"><h4>' + it.n + '</h4><p>' + it.d + '</p><div class="precio-fila"><div class="precio">' +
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
    return '<div class="linea"><img class="linea-foto" src="fotos/' + id + '.webp" alt="" width="56" height="56" loading="lazy" decoding="async"><b>' + indice[id].n + '</b><div class="derecha">' + controlHTML(id) + '<span>' + soles(indice[id].p * carrito[id]) + '</span><button class="eliminar-item" type="button" data-eliminar="' + id + '" aria-label="Eliminar ' + indice[id].n + '" title="Eliminar producto">×</button></div></div>';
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

montar();
activarBusqueda();
pintar();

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
  menu.querySelectorAll("a").forEach(function(link){link.addEventListener("click",closeMenu);});
  document.addEventListener("click",function(e){if(!header.contains(e.target))closeMenu();});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMenu();});
  window.addEventListener("resize",function(){if(window.innerWidth>980)closeMenu();},{passive:true});
})();
