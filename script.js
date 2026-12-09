// =========================================================================
// CONFIGURACIÓN DE LA BODA (EDITA AQUÍ TU WHATSAPP, HORA Y MAPA)
// =========================================================================
const CONFIG = {
  novios: "Neidy & Yaly",
  iniciales: "N & Y",
  fechaBoda: "2026-12-26T18:30:00",
  telefonoWhatsApp: "59170000000",
  // Pega aquí la URL de tu Apps Script (ver instrucciones). Si lo dejas vacío, se usa WhatsApp.
  urlPlanilla: "https://script.google.com/macros/s/AKfycbx9rvCmIhfFKOGw3mzg0COh2Uj6s8OlJMidVehSWADIzD1GGPrAeMMV2fEfkAPXI5Cu/exec",
  enlaceGoogleMaps: "https://maps.app.goo.gl/QMJo4EV195J2XD7L7",
  // Fotos de los novios (van en marcos de arco debajo de la portada).
  // Copia las fotos a esta carpeta y escribe sus nombres. Ejemplo: ["foto1.jpg", "foto2.jpg"]
  fotos: ["foto1.webp"],
  lugar: { nombre: "Salón Evento de Cris", direccion: "Calle Wallter Palma" },

  // OPCIONAL — Programa del día. Si lo dejas vacío, la sección no aparece.
  // Ejemplo: { hora: "18:30", texto: "Ceremonia" }, { hora: "20:00", texto: "Cena" }
  programa: [],

  // OPCIONAL — Código de vestimenta. Si "texto" está vacío, la sección no aparece.
  // Ejemplo: { texto: "Formal. Te pedimos tonos verdes, crema o dorado.", colores: ["#0F2A1F", "#1D4636", "#F4EFE3", "#C9A24A"] }
  vestimenta: { texto: "", colores: [] }
};
// =========================================================================

document.title = `Nuestra Boda — ${CONFIG.novios}`;
document.getElementById("titulo-sobre").textContent = CONFIG.novios;
document.getElementById("iniciales-sello").textContent = CONFIG.iniciales;
document.getElementById("link-mapa").href = CONFIG.enlaceGoogleMaps;

// Portada, fecha y lugar (todo sale de CONFIG)
{
  const [n1, n2] = CONFIG.novios.split("&").map(t => t.trim());
  const f = new Date(CONFIG.fechaBoda);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const pon = (id, t) => { document.getElementById(id).textContent = t; };
  pon("nombre1", n1);
  pon("nombre2", n2 || "");
  pon("firma-cierre", CONFIG.novios);
  pon("fecha-portada", [String(f.getDate()).padStart(2, "0"), String(f.getMonth() + 1).padStart(2, "0"), f.getFullYear()].join(" · "));
  pon("dia-portada", cap(f.toLocaleDateString("es", { weekday: "long" })));
  pon("fecha-larga", cap(f.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", year: "numeric" })));
  pon("hora-evento", f.toLocaleTimeString("es", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?[ap]\.?\s?m\.?/i, m => " " + m.replace(/[\s.]/g, "").toLowerCase()));
  pon("lugar-nombre", CONFIG.lugar.nombre);
  pon("lugar-dir", CONFIG.lugar.direccion);

  if (CONFIG.fotos.length) {
    const cont = document.getElementById("fotos-novios");
    cont.innerHTML = CONFIG.fotos
      .map((f, i) => `<div class="arco"><img data-src="${f}" alt="Foto de ${CONFIG.novios} ${i + 1}" decoding="async" /></div>`).join("");
    cont.hidden = false;
  }
  if (CONFIG.programa.length) {
    document.getElementById("lista-programa").innerHTML = CONFIG.programa
      .map(p => `<li><span class="hora">${p.hora}</span><span class="que">${p.texto}</span></li>`).join("");
    document.getElementById("seccion-programa").hidden = false;
  }
  if (CONFIG.vestimenta.texto) {
    pon("texto-vestimenta", CONFIG.vestimenta.texto);
    document.getElementById("paleta-vestimenta").innerHTML = CONFIG.vestimenta.colores
      .map(c => `<i style="background:${c}"></i>`).join("");
    document.getElementById("seccion-vestimenta").hidden = false;
  }
}

// ---------------------------------------------------------------------
// Adaptación al teléfono y a la señal: en equipos modestos, con poca señal
// (2G / ahorro de datos) o con "reducir movimiento" se aligera la página.
// ---------------------------------------------------------------------
const conexion = navigator.connection || {};
const reducirMov = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const redLenta = !!conexion.saveData || /(^|-)2g$/.test(conexion.effectiveType || "");
const equipoModesto = (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
                      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 3);
if (reducirMov || redLenta || equipoModesto) document.documentElement.classList.add("ligero");

// Carga de imágenes bajo demanda: ninguna foto compite con el sobre y la portada
function cargarImg(img) {
  const decodificar = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());
  const src = img.dataset.src;
  if (!src) {
    if (img.complete && img.naturalWidth) return decodificar();
    return img.__carga || Promise.resolve();
  }
  delete img.dataset.src;
  img.__carga = new Promise(res => {
    img.addEventListener("load", () => res(decodificar()), { once: true });
    img.addEventListener("error", () => res(), { once: true });
  });
  img.src = src;
  return img.__carga;
}

let cargaIniciada = false;
function iniciarCargaProgresiva() {
  if (cargaIniciada) return;
  cargaIniciada = true;
  const pendientes = Array.from(document.querySelectorAll("img[data-src]"));
  // 1) lo que la persona está por ver (con margen para que ya esté lista)
  const vigia = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { vigia.unobserve(e.target); cargarImg(e.target); }
  }), { rootMargin: "900px 0px" });
  pendientes.forEach(i => vigia.observe(i));
  // 2) en segundo plano, una por una y por orden (no satura una señal débil)
  if (!redLenta) {
    (async () => {
      await new Promise(r => setTimeout(r, 1500));
      for (const img of pendientes) { if (img.dataset.src) await cargarImg(img); }
    })();
  }
  // 3) las flores solo se mecen mientras se ven (ahorra batería y procesador)
  const flores = document.querySelectorAll(".flores");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("en-vista", e.isIntersecting)),
                                        { rootMargin: "80px 0px" });
    flores.forEach(f => io.observe(f));
  }
}

// Pétalos y hojas de otoño que caen (menos en teléfonos y equipos modestos)
const contenedorParticulas = document.getElementById("particulas");
const petalos = ["f-petalo-oro", "f-petalo-oro", "f-petalo-crema", "f-petalo-rosa"];
const hojas = ["f-hoja-naranja", "f-hoja-roja", "f-hoja-mostaza", "f-hoja-marron"];
const numParticulas = (reducirMov || redLenta) ? 0 : equipoModesto ? 6 : (window.innerWidth <= 600 ? 10 : 18);
for (let i = 0; i < numParticulas; i++) {
  const p = document.createElement("div");
  const esHoja = i % 5 < 2;                      // ~40% hojas, ~60% pétalos
  const lista = esHoja ? hojas : petalos;
  const forma = lista[Math.floor(Math.random() * lista.length)];
  p.className = `destello ${forma}`;
  const tam = esHoja ? Math.random() * 12 + 28 : Math.random() * 10 + 15;   // hojas más grandes
  p.style.width = `${tam}px`;
  p.style.height = `${tam}px`;
  p.style.left = `${Math.random() * 100}vw`;
  p.style.animationDuration = `${Math.random() * 8 + 11}s`;
  p.style.animationDelay = `${Math.random() * 10}s`;
  p.style.setProperty("--giro", `${(Math.random() < .5 ? -1 : 1) * (Math.random() * 240 + 140)}deg`);
  p.style.setProperty("--vaiven", `${Math.random() * 45 + 20}px`);
  contenedorParticulas.appendChild(p);
}

// Cuenta regresiva
const fechaObjetivo = new Date(CONFIG.fechaBoda).getTime();
function actualizarContador() {
  const ahora = new Date().getTime();
  const diferencia = fechaObjetivo - ahora;

  if (diferencia <= 0) {
    document.getElementById("dias").textContent = "00";
    document.getElementById("horas").textContent = "00";
    document.getElementById("minutos").textContent = "00";
    document.getElementById("segundos").textContent = "00";
    return;
  }

  const d = Math.floor(diferencia / (1000 * 60 * 60 * 24));
  const h = Math.floor((diferencia % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const m = Math.floor((diferencia % (1000 * 60 * 60)) / (1000 * 60));
  const s = Math.floor((diferencia % (1000 * 60)) / 1000);

  document.getElementById("dias").textContent = String(d).padStart(2, "0");
  document.getElementById("horas").textContent = String(h).padStart(2, "0");
  document.getElementById("minutos").textContent = String(m).padStart(2, "0");
  document.getElementById("segundos").textContent = String(s).padStart(2, "0");
}
setInterval(actualizarContador, 1000);
actualizarContador();

// Música y apertura 3D realista del sobre
const audio = document.getElementById("audio-boda");
const btnMusica = document.getElementById("btn-musica");
let musicaActiva = false;

function abrirInvitacion() {
  const sobre = document.getElementById("sobre");
  if (sobre.classList.contains("abierto")) return;

  // 1. Desvanecer textos de arriba y abajo para que no choquen con la carta
  document.getElementById("encabezado-sobre").classList.add("desvanecer");
  document.getElementById("indicacion-tocar").classList.add("desvanecer");

  // 2. Activar secuencia 3D (rompe sello -> abre solapa -> sale tarjeta)
  sobre.classList.add("abierto");

  // El botón de música aparece de inmediato (aunque la señal sea lenta y el audio tarde en arrancar)
  btnMusica.style.display = "flex";
  audio.play().catch(() => {});

  // Desde aquí se cargan, poco a poco, las fotos y flores del resto de la página
  iniciarCargaProgresiva();

  // 3. Dar tiempo para ver salir la tarjeta y pasar suavemente a la invitación
  setTimeout(() => {
    const pantalla = document.getElementById("pantalla-sobre");
    pantalla.classList.add("oculto");
    document.getElementById("contenido-invitacion").classList.add("visible");
    activarAnimacionScroll();
    mostrarFlecha();
    // Cuando termina el desvanecido, el sobre se retira por completo (deja de consumir procesador)
    setTimeout(() => { pantalla.style.display = "none"; }, 1200);
  }, 1900);
}

// El estado del botón sigue al audio real (si tarda en cargar, no se queda "girando" en falso)
audio.addEventListener("playing", () => { musicaActiva = true; btnMusica.classList.add("girando"); });
audio.addEventListener("pause", () => { musicaActiva = false; btnMusica.classList.remove("girando"); });

// Flecha que invita a deslizar hacia abajo
const flechaBajar = document.getElementById("flecha-bajar");

function mostrarFlecha() {
  flechaBajar.classList.add("visible");
  requestAnimationFrame(() => requestAnimationFrame(() => flechaBajar.classList.add("mostrar")));
  window.addEventListener("scroll", () => {
    flechaBajar.classList.toggle("oculta", window.scrollY > 60);
  }, { passive: true });
}

function bajarSeccion() {
  window.scrollBy({ top: window.innerHeight * 0.85, behavior: "smooth" });
}

function toggleMusica() {
  if (musicaActiva || !audio.paused) {
    audio.pause();
  } else {
    audio.play().catch(() => {});
  }
}


// Animación al hacer scroll
function activarAnimacionScroll() {
  const elementos = document.querySelectorAll(".revelar");
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("activo");
      }
    });
  }, { threshold: 0.12 });

  elementos.forEach((el) => observador.observe(el));
}

// Formulario dinámico de invitados
function actualizarFormulario() {
  const asiste = document.getElementById("asistencia").value.startsWith("Sí");
  document.getElementById("bloque-cantidad").style.display = asiste ? "block" : "none";
  generarCasillasNombres();
}

function generarCasillasNombres() {
  const asiste = document.getElementById("asistencia").value.startsWith("Sí");
  const cantidad = asiste ? parseInt(document.getElementById("cantidad").value, 10) : 1;
  const contenedor = document.getElementById("contenedor-nombres");
  document.getElementById("titulo-nombres").textContent = asiste
    ? "Escribe el nombre completo de cada asistente:"
    : "Escribe tu nombre completo:";
  contenedor.innerHTML = "";

  for (let i = 1; i <= cantidad; i++) {
    const div = document.createElement("div");
    div.className = "campo-invitado";
    div.innerHTML = `
      <input type="text" class="form-control nombre-asistente"
             placeholder="${asiste ? `Nombre y apellido del invitado ${i}` : "Nombre y apellido"}" required />
    `;
    contenedor.appendChild(div);
  }
}

generarCasillasNombres();

// Enviar confirmación (a la planilla de Google Sheets; si no está configurada, por WhatsApp)
function recolectarDatos() {
  const asistencia = document.getElementById("asistencia").value;
  const asiste = asistencia.startsWith("Sí");
  const nombres = Array.from(document.querySelectorAll(".nombre-asistente")).map(i => i.value.trim());
  return {
    familia: nombres[0] || "",
    asistencia,
    asiste,
    cantidad: asiste ? nombres.length : 0,
    nombres,
    mensaje: document.getElementById("mensaje").value.trim()
  };
}

function enviarPorWhatsApp(d) {
  let t = `*CONFIRMACIÓN DE BODA — ${CONFIG.novios.toUpperCase()}*\n\n`;
  t += `• *Respuesta:* ${d.asistencia}\n`;
  if (d.asiste) t += `• *Total asistentes:* ${d.cantidad}\n`;
  t += `• *${d.asiste ? "Lista de invitados" : "Nombre"}:*\n${d.nombres.map((n, i) => `   ${i + 1}. ${n}`).join("\n")}\n`;
  if (d.mensaje) t += `\n*Mensaje:* "${d.mensaje}"`;
  window.open(`https://wa.me/${CONFIG.telefonoWhatsApp}?text=${encodeURIComponent(t)}`, "_blank");
}

// Ventana flotante de agradecimiento
function mostrarGracias(asiste) {
  const modal = document.getElementById("modal-gracias");
  const titulo = document.getElementById("modal-titulo");
  const texto = document.getElementById("modal-texto");
  const cerrar = document.getElementById("modal-cerrar");

  titulo.textContent = asiste ? "¡Gracias!" : "Gracias por avisarnos";
  texto.textContent = asiste
    ? "Tu confirmación fue registrada. ¡Te esperamos!"
    : "Te vamos a extrañar.";

  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("visible"));
  cerrar.focus();

  function cerrarModal() {
    modal.classList.remove("visible");
    setTimeout(() => { modal.hidden = true; }, 300);
    document.removeEventListener("keydown", alTeclear);
  }
  function alTeclear(ev) { if (ev.key === "Escape") cerrarModal(); }

  cerrar.onclick = cerrarModal;
  modal.onclick = (ev) => { if (ev.target === modal) cerrarModal(); };
  document.addEventListener("keydown", alTeclear);
}

async function enviarConfirmacion(e) {
  e.preventDefault();
  const d = recolectarDatos();

  if (!CONFIG.urlPlanilla) {
    enviarPorWhatsApp(d);
    return;
  }

  const boton = document.querySelector("#form-rsvp button[type=submit]");
  const estado = document.getElementById("estado-envio");
  boton.disabled = true;
  boton.textContent = "Enviando...";
  estado.className = "estado-envio";
  estado.textContent = "";

  try {
    await fetch(CONFIG.urlPlanilla, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...d, nombres: d.nombres.join(" | ") })
    });
    document.getElementById("form-rsvp").reset();
    actualizarFormulario();
    mostrarGracias(d.asiste);
  } catch (err) {
    estado.classList.add("error");
    estado.textContent = "No se pudo enviar. Revisa tu internet e inténtalo de nuevo.";
  }
  boton.disabled = false;
  boton.textContent = "Enviar Confirmación";
}

// Slider automático de "Nuestra historia"
(function () {
  const slider = document.getElementById("slider");
  const slides = Array.from(slider.querySelectorAll(".slide"));
  const puntos = document.getElementById("slider-puntos");
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 0, timer = null, destino = 0, visible = false;

  // Las fotos se decodifican fuera del hilo principal (evita tirones al cambiar)
  slides.forEach(s => { s.decoding = "async"; });

  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Ver foto ${i + 1}`);
    b.addEventListener("click", () => { irA(i); reiniciar(); });
    puntos.appendChild(b);
  });

  // Devuelve una promesa que se cumple cuando la foto ya está descargada y decodificada
  function listo(i) {
    return cargarImg(slides[(i + slides.length) % slides.length]);
  }

  function ir(n) {
    actual = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("activa", i === actual));
    Array.from(puntos.children).forEach((p, i) => {
      p.classList.toggle("activo", i === actual);
      if (i === actual) p.setAttribute("aria-current", "true"); else p.removeAttribute("aria-current");
    });
    if (visible) { listo(actual + 1); listo(actual - 1); }   // deja la siguiente y la anterior listas
  }
  // Cambia de foto solo cuando la nueva ya está lista: nunca se ve un hueco o un salto
  function irA(n) {
    destino = (n + slides.length) % slides.length;
    const pedido = destino;
    listo(pedido).then(() => { if (pedido === destino) ir(pedido); });
  }
  function iniciar() {
    clearInterval(timer);
    if (!reducir && visible) timer = setInterval(() => irA(destino + 1), 4000);
  }
  function parar() { clearInterval(timer); }
  function reiniciar() { parar(); iniciar(); }

  // Deslizar con el dedo o el mouse
  let x0 = null;
  slider.addEventListener("pointerdown", e => {
    x0 = e.clientX; parar();
    try { slider.setPointerCapture(e.pointerId); } catch (_) {}   // el gesto no se pierde si el puntero sale del slider
  });
  slider.addEventListener("pointerup", e => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 40) irA(destino + (e.clientX < x0 ? 1 : -1));
    x0 = null; iniciar();
  });
  slider.addEventListener("pointercancel", () => { x0 = null; iniciar(); });
  // Pausa al pasar el mouse SOLO con mouse real: en el celular un toque dispara
  // mouseenter "falso" y el carrusel se quedaba detenido para siempre.
  slider.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") parar(); });
  slider.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && x0 === null) reiniciar(); });

  ir(0);
  // Solo corre (y descarga fotos) mientras el carrusel está en pantalla
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible) { listo(actual).then(() => listo(actual + 1)); iniciar(); } else { parar(); }
    }, { threshold: 0.2 }).observe(slider);
  } else {
    visible = true; listo(0); iniciar();
  }
})();

// Abrir el sobre también con teclado (Enter o espacio)
document.getElementById("sobre").addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirInvitacion(); }
});
