// Los medios de la tele: la foto, el vídeo o la canción que acompañan a una pregunta, y los recuerdos que se ven después.
//
// La escena se rehace entera cada vez que cambia algo (common.js, pon), pero los medios no se rehacen con ella. La escena lleva un
// hueco con la clave de cada uno, <div class="hueco-medio" data-medio="…">, y montar() pone en ese hueco el mismo elemento de antes:
// un vídeo sigue por donde iba, una foto no parpadea ni vuelve a cargarse, y su zoom se aleja de verdad, desde donde estaba.
//
// Qué hace cada medio en cada momento sale del estado de la partida (estado(), en cada mensaje y en cada pintada), no de cuántas
// veces se pinte: suena solo mientras toca (la pregunta, en la lectura y con el tiempo en marcha; un recuerdo, en el suyo), calla
// en la pausa y sigue al quitarla, y el zoom está cerca, se va alejando con el tiempo o se aleja entero al descubrir la buena.
// Cuándo empieza a sonar lo decide el guion de la tele (screen.js): reproducir() lo arranca una vez por cada «repetir».
import { esc } from './common.js';
import { ico } from './icons.js';

const vivos = new Map(); // clave → medio
let avisa = () => {}, mide = () => {};
export const alCambiarSonido = f => { avisa = f; }; // la música de fondo calla mientras suena un medio (screen.js, ambiente)
export const alCambiarTamano = f => { mide = f; }; // una foto que acaba de cargar cambia lo que ocupa: hay que volver a encajar

// El hueco que la escena deja para un medio; lo que lleva dentro lo pone montar()
export const hueco = (clave, m, clase = '') =>
  `<div class="hueco-medio m-${m.tipo} ${clase}" data-medio="${esc(clave)}" data-tipo="${m.tipo}" data-archivo="${esc(m.archivo)}"${m.zoom ? ` data-zoom="${esc(JSON.stringify(m.zoom))}"` : ''}></div>`;

function crear(clave, { tipo, archivo, zoom = null }) {
  const m = { clave, tipo, archivo, zoom, rep: null, empezado: false, acabado: false, sonando: false, quiere: false, zoomEstado: null, anim: null, fin: [], visto: 0 };
  const src = '/medios/' + encodeURIComponent(archivo);
  m.el = document.createElement('div');
  if (tipo === 'audio') {
    // Sin nada que ver: una nota con tres barras que se mueven mientras suena (style.css, .sonando)
    m.el.className = 'sonando'; m.el.innerHTML = `${ico('nota')}<span class="barras"><i></i><i></i><i></i></span>`;
    m.cuerpo = new Audio(); m.listo = Promise.resolve();
  } else {
    m.el.className = 'marco';
    m.cuerpo = document.createElement(tipo === 'video' ? 'video' : 'img');
    m.el.append(m.cuerpo);
    // Cada marco mide lo que su foto o su vídeo: así no hay bandas negras ni el zoom se descoloca
    const forma = (w, h) => { if (w && h) { m.el.style.setProperty('--ar', (w / h).toFixed(4)); if (m.el.isConnected) mide(); } }; // uno aún sin poner (un recuerdo que espera) no mueve nada
    if (tipo === 'imagen') {
      m.cuerpo.alt = ''; m.cuerpo.decoding = 'async'; m.cuerpo.src = src;
      m.listo = m.cuerpo.decode().then(() => forma(m.cuerpo.naturalWidth, m.cuerpo.naturalHeight), () => roto(m));
    } else {
      m.cuerpo.playsInline = true; m.cuerpo.preload = 'auto'; m.cuerpo.disableRemotePlayback = true; // sin el botón de enviar a otra pantalla encima
      m.listo = new Promise(r => {
        m.cuerpo.addEventListener('loadeddata', () => { forma(m.cuerpo.videoWidth, m.cuerpo.videoHeight); r(); }, { once: true });
        m.cuerpo.addEventListener('error', () => { roto(m); r(); }, { once: true });
      });
    }
  }
  if (tipo !== 'imagen') {
    m.cuerpo.preload = 'auto'; m.cuerpo.src = src;
    const sonar = si => { if (m.sonando !== si) { m.sonando = si; m.el.classList.toggle('suena', si); avisa(); } };
    m.cuerpo.addEventListener('playing', () => sonar(true));
    m.cuerpo.addEventListener('pause', () => sonar(false));
    m.cuerpo.addEventListener('timeupdate', () => { m.visto = performance.now(); });
    const acaba = () => { sonar(false); m.acabado = true; const f = m.fin; m.fin = []; f.forEach(r => r()); };
    m.cuerpo.addEventListener('ended', acaba); m.cuerpo.addEventListener('error', acaba);
  }
  if (zoom) { m.cuerpo.style.transformOrigin = `${zoom.x}% ${zoom.y}%`; }
  vivos.set(clave, m);
  return m;
}
// Un archivo que el navegador no puede abrir: un marco con su icono, en vez de un hueco vacío o una imagen rota
function roto(m) { m.el.classList.add('roto'); if (!m.el.querySelector('.aviso-roto')) m.el.insertAdjacentHTML('beforeend', `<span class="aviso-roto">${ico(m.tipo === 'video' ? 'play' : 'foto')}</span>`); if (m.el.isConnected) mide(); }

// Se cargan antes de verse: los de la pregunta nueva mientras la cortinilla tapa, y los recuerdos ya en el resultado
export function preparar(lista) { for (const [clave, m] of lista) if (!vivos.has(clave)) crear(clave, m); }

// Pone cada medio en su hueco de la escena, y suelta los que ya no tienen hueco ni se esperan
export function montar(raiz, esperados) {
  for (const h of raiz.querySelectorAll('[data-medio]')) {
    const clave = h.dataset.medio;
    const m = vivos.get(clave) || crear(clave, { tipo: h.dataset.tipo, archivo: h.dataset.archivo, zoom: h.dataset.zoom ? JSON.parse(h.dataset.zoom) : null });
    if (m.el.parentNode !== h) h.append(m.el);
  }
  for (const [clave, m] of vivos) if (!m.el.isConnected && !esperados.has(clave)) soltar(clave, m);
}
function soltar(clave, m) {
  m.anim?.cancel(); clearInterval(m.fundido);
  if (m.tipo !== 'imagen') { m.cuerpo.pause(); m.cuerpo.removeAttribute('src'); m.cuerpo.load(); } // libera la descarga del vídeo
  m.fin.forEach(r => r()); vivos.delete(clave);
}

// Todo lo que está en la escena ya se puede ver: la cortinilla no se levanta antes (con un tope, por si algo no carga)
export const listos = raiz => Promise.all([...raiz.querySelectorAll('[data-medio]')].map(h => vivos.get(h.dataset.medio)?.listo));

// Suena desde el principio si aún no ha sonado en esta repetición; si ya suena, espera a que acabe. Se resuelve al acabar, al
// fallar, si se queda parado (un vídeo que no avanza en 10 s) o si se suelta. Con `max`, como mucho ese tiempo, y luego calla
export function reproducir(clave, rep = 0, { max = 0 } = {}) {
  const m = vivos.get(clave); if (!m || m.tipo === 'imagen') return Promise.resolve();
  if (m.rep !== rep) { m.rep = rep; m.empezado = true; m.acabado = false; m.cuerpo.currentTime = 0; m.quiere = true; arrancar(m); }
  else if (m.acabado || !m.quiere) return Promise.resolve();
  return new Promise(r => {
    let hecho = false; const listo = () => { if (!hecho) { hecho = true; clearInterval(vigila); clearTimeout(tope); r(); } };
    m.fin.push(listo); m.visto = performance.now();
    const vigila = setInterval(() => { if (!m.cuerpo.paused && performance.now() - m.visto > 10000) listo(); }, 1000);
    // el tope de una llamada anterior (antes de una pausa o de repetirlo) ya no calla lo que suena ahora: solo deja de esperar
    const yo = m.llamada = (m.llamada || 0) + 1;
    const tope = max ? setTimeout(() => { if (m.llamada === yo) { m.quiere = false; callar(m); } listo(); }, max) : 0;
  });
}
function arrancar(m) {
  clearInterval(m.fundido); m.fundido = 0; m.cuerpo.volume = 1;
  m.cuerpo.play().then(() => { m.bloqueado = false; }, e => { m.bloqueado = e?.name === 'NotAllowedError'; if (!m.bloqueado) { m.acabado = true; m.fin.splice(0).forEach(r => r()); } });
}
// Calla fundiéndose y se queda donde iba, por si luego sigue (la pausa) o se repite
function callar(m, s = .5) {
  if (m.tipo === 'imagen' || m.cuerpo.paused) return;
  clearInterval(m.fundido); const v0 = m.cuerpo.volume, t0 = performance.now();
  m.fundido = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (s * 1000)); m.cuerpo.volume = v0 * (1 - k);
    if (k >= 1) { clearInterval(m.fundido); m.fundido = 0; m.cuerpo.pause(); m.cuerpo.volume = 1; }
  }, 40);
}
// Tras recargar la tele, el navegador no deja sonar hasta el primer clic: entonces sigue lo que tenía que sonar
export function reanudar() { for (const m of vivos.values()) if (m.quiere && (m.bloqueado || m.cuerpo.paused) && !m.acabado && m.tipo !== 'imagen') arrancar(m); }
export const suena = () => [...vivos.values()].some(m => m.sonando);
export const empezado = clave => !!vivos.get(clave)?.empezado;

// Lo que pide el estado de la partida a cada medio. `restante`: lo que queda del tiempo, ya descontado lo que tardó en llegar
export function estado(v, { restante = null, quieto = false } = {}) {
  const q = v.q;
  for (const [clave, m] of vivos) {
    // q:<id>, s:<id>, r:<id>:<i>; el id viene del CSV y puede llevar «:»
    const tipo = clave[0], resto = clave.slice(2), corte = tipo === 'r' ? resto.lastIndexOf(':') : -1;
    const id = corte < 0 ? resto : resto.slice(0, corte), i = corte < 0 ? undefined : resto.slice(corte + 1);
    const deEsta = q && id === String(q.id);
    // Cuándo puede sonar: la pregunta, en la lectura y con el tiempo en marcha; un recuerdo, mientras se ve. Nunca en la pausa
    const momento = !deEsta ? false : tipo === 'r' ? v.fase === 'recuerdo' && v.recuerdo?.i === +i : ['lectura', 'abierta'].includes(v.fase);
    if (m.tipo !== 'imagen') {
      m.cuerpo.muted = v.musica === false; // «Quitar sonido» (B) también calla el vídeo y la canción
      if (!momento) { m.quiere = false; callar(m); }
      else if (v.pausa) callar(m, .25);
      else if (m.quiere && (m.cuerpo.paused || m.fundido) && !m.acabado) arrancar(m); // vuelve de la pausa por donde iba (también si aún se estaba callando)
    }
    if (m.zoom && deEsta && tipo === 'q') zoom(m, v, restante, quieto);
  }
}

// El zoom: cerca, en el punto que dice la pregunta, hasta que se descubre la buena, y entonces se aleja hasta verse entera. Con
// «poco a poco», además, se va alejando mientras corre el tiempo, y se para con la pausa y al cerrarse la pregunta
function zoom(m, v, restante, quieto) {
  const img = m.cuerpo, cerca = `scale(${m.zoom.escala})`;
  const poco = m.zoom.pocoAPoco && v.q.limite;
  const objetivo = ['resultado', 'recuerdo'].includes(v.fase) ? 'lejos'
    : poco && (v.fase === 'abierta' && restante != null || v.fase === 'cerrada') ? 'poco' : 'cerca';
  if (objetivo === 'cerca') {
    if (m.zoomEstado !== 'cerca') { m.anim?.cancel(); m.anim = null; img.style.transform = cerca; }
  } else if (objetivo === 'poco') {
    const total = v.limite;
    if (!m.anim) {
      img.style.transform = cerca; m.anim = img.animate([{ transform: cerca }, { transform: 'scale(1)' }], { duration: total, fill: 'both', easing: quieto ? 'steps(5, end)' : 'linear' });
      if (v.fase === 'cerrada') m.anim.currentTime = total; // la tele recién abierta con el tiempo ya acabado: como la dejó el tiempo, alejada
    }
    if (v.fase === 'abierta' && restante != null) { const t = Math.max(0, Math.min(total, total - restante)); if (Math.abs((m.anim.currentTime ?? 0) - t) > 300) m.anim.currentTime = t; }
    if (v.pausa || v.fase !== 'abierta') m.anim.pause(); else m.anim.play();
  } else if (m.zoomEstado !== 'lejos') {
    const desde = getComputedStyle(img).transform; m.anim?.cancel(); m.anim = null; img.style.transform = 'none';
    // Sin haberla visto de cerca (la tele recién abierta en el resultado), ya entera. «Calma»: se funde en vez de moverse
    if (m.zoomEstado && desde && desde !== 'none') {
      if (quieto) {
        img.style.transform = desde;
        const a = m.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
        a.onfinish = () => { img.style.transform = 'none'; a.cancel(); m.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 }); };
        m.anim = a;
      } else m.anim = img.animate([{ transform: desde }, { transform: 'none' }], { duration: 2600, easing: 'cubic-bezier(.45, 0, .2, 1)' });
    }
  }
  m.zoomEstado = objetivo;
}
