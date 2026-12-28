export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const LETRAS = ['A', 'B', 'C', 'D'];
// Solo toca el DOM si el contenido cambia: así no se pierde lo que se está escribiendo ni se repiten animaciones
export function pon(el, html) { if (el._html !== html) { el._html = html; el.innerHTML = html; } }
// Cada elemento con data-a se anima la primera vez que aparece, y no cada vez que se vuelve a pintar (style.css, .a-in)
const vistos = new Set();
export function animar(el) {
  for (const x of el.querySelectorAll('[data-a]')) if (!vistos.has(x.dataset.a)) { vistos.add(x.dataset.a); x.classList.add('a-in'); }
}
let ta;
export function avisar(t) { const a = $('.aviso'); a.textContent = t; clearTimeout(ta); ta = setTimeout(() => (a.textContent = ''), 4000); }

// Conexión que se recupera sola
// El servidor manda un eco cada pocos segundos: si pasa mucho rato sin oír nada, la conexión está muerta aunque diga que no
export function conectar(hola, recibe, corte = () => {}) {
  let ws, espera = 300, visto = Date.now(), desde = 0, reintento;
  const abre = () => {
    clearTimeout(reintento);
    const w = ws = new WebSocket(`ws://${location.host}`); desde = Date.now();
    w.onopen = () => { espera = 300; visto = Date.now(); w.send(JSON.stringify(hola())); };
    w.onmessage = e => { visto = Date.now(); corte(false); const m = JSON.parse(e.data); if (m.t === 'recarga') return location.reload(); if (m.t !== 'eco') recibe(m); };
    w.onclose = () => { if (w !== ws) return; corte(true); reintento = setTimeout(abre, espera); espera = Math.min(espera * 1.6, 3000); };
  };
  // Se abandona y se abre otra: una conexión muda (en una wifi caída, cerrarse puede tardar minutos) y un intento que no acaba de abrirse
  // (al desbloquear el móvil o con la wifi recién vuelta, uno puede quedarse colgado mucho rato; antes, solo lo arreglaba recargar)
  const tira = () => { const v0 = ws; v0.onopen = v0.onclose = v0.onmessage = null; try { v0.close(); } catch {} corte(true); espera = 300; abre(); };
  const revisa = (vuelve = false) => {
    if (ws.readyState === 1) { if (Date.now() - visto >= 10000) tira(); }
    else if (Date.now() - desde > (vuelve ? 1000 : 5000)) tira();
  };
  abre();
  // Al volver a la página o a la wifi, se comprueba ya, sin esperar a la siguiente vuelta
  for (const [o, ev] of [[document, 'visibilitychange'], [window, 'online'], [window, 'pageshow'], [window, 'focus']]) o.addEventListener(ev, () => { if (!document.hidden) revisa(true); });
  setInterval(() => { if (!document.hidden) revisa(); }, 2000);
  return m => { if (ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } avisar('Sin conexión: espera un momento y vuelve a tocar'); return false; }; // que nada se pierda sin avisar
}
// Dos toques para lo que no se debe pulsar por error
export function confirmar(b) {
  if (!b.dataset.confirma || b.dataset.seguro) return true;
  const t = b.innerHTML; b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; // innerHTML: que vuelva con su icono
  setTimeout(() => { delete b.dataset.seguro; if (b.isConnected) b.innerHTML = t; }, 3000);
  return false;
}

// La puntuación de la escalera: cuántas preguntas acierta
export const aciertos = n => n === 1 ? '1 acierto' : `${n} aciertos`;
export const yLista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1); // «A, B y C»
