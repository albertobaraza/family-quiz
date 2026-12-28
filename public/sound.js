// La música y los efectos de la tele: compuestos para este juego y sintetizados aquí mismo, sin archivos ni internet.
// Solo suenan después de que alguien haya tocado la página, como pide el navegador. Se quitan y se ponen desde el PC (B) o desde el
// móvil del anfitrión: es parte de la partida.
const NIVEL = .32, BAJO = .07;
let activa = true;
let ctx = null, salida, musica, efectos, ruidoBuf;
let bucleActual = null, capa = null, temporizador = null, prox = 0, n = 0;

const puede = () => !!navigator.userActivation?.hasBeenActive;
function a() {
  if (!ctx) {
    ctx = new AudioContext();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    salida = ctx.createGain(); salida.gain.value = activa ? 1 : 0; salida.connect(comp);
    musica = ctx.createGain(); musica.gain.value = NIVEL; musica.connect(salida);
    efectos = ctx.createGain(); efectos.gain.value = .6; efectos.connect(salida);
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx.currentTime;
}

export function poner(si) {
  if (si === activa) return; activa = si;
  if (ctx) salida.gain.setTargetAtTime(activa ? 1 : 0, ctx.currentTime, .05);
}
// La canción del menú (data/waiting-music.*, servida solo al PC), en bucle por la misma salida que la música: el sonido de la
// partida la quita, y entra y sale fundiéndose. La primera vez que se pide, se carga; si no está, no suena nada
let cancion = null, cancionNivel = null, quiereCancion = false;
export function espera(si) {
  if (si === quiereCancion || (si && !puede())) return; quiereCancion = si;
  if (si) {
    a();
    if (!cancion) { cancion = new Audio('/musica-espera'); cancion.loop = true; cancionNivel = ctx.createGain(); cancionNivel.gain.value = .0001; ctx.createMediaElementSource(cancion).connect(cancionNivel); cancionNivel.connect(musica); }
    cancion.play().catch(() => {}); cancionNivel.gain.setTargetAtTime(1.6, ctx.currentTime, .6);
  } else if (cancion) {
    cancionNivel.gain.setTargetAtTime(.0001, ctx.currentTime, .3);
    setTimeout(() => { if (!quiereCancion) cancion.pause(); }, 1500);
  }
}
// Mientras habla la voz en off o suena una canción de una pregunta, la música baja
export function voz(habla) { if (ctx) musica.gain.setTargetAtTime(habla ? BAJO : NIVEL, ctx.currentTime, .15); }

// ---------- instrumentos ----------
const hz = m => 440 * 2 ** ((m - 69) / 12);
function tono(dest, midi, t, dur, { tipo = 'triangle', vol = .2, ataque = .008, filtro = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = hz(midi);
  let x = o; if (filtro) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; o.connect(f); x = f; }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(dur, ataque + .02));
  x.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
}
function ruido(dest, t, dur, { vol = .15, tipo = 'bandpass', desde = 1000, hasta = desde, q = 1, ataque = .005 } = {}) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruidoBuf; s.loop = true;
  f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(desde, t); f.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
function bombo(dest, t, vol = .5, grave = 45) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(grave, t + .14);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .4);
  o.connect(g).connect(dest); o.start(t); o.stop(t + .45);
}
const platillo = (dest, t, vol = .12, dur = 1.2) => ruido(dest, t, dur, { tipo: 'highpass', desde: 6000, vol });
const acorde = (dest, notas, t, dur, o) => notas.forEach(m => tono(dest, m, t, dur, o));

// ---------- efectos ----------
const efecto = f => (...x) => { if (!puede()) return; f(a(), ...x); };

// Entre pregunta y pregunta. En la ronda rápida, un soplo suave que sube y un golpe brillante cuando aparece el número. En la escalera, como la cortinilla: un
// barrido que baja mientras se apagan las luces, y el golpe grave cuando se enciende el foco (al 41 % de 4,4 s, o de 5,4 s en la final)
export const cortinilla = efecto((t, rapida, final) => {
  if (rapida) ruido(efectos, t, 1, { desde: 300, hasta: 4000, vol: .13, ataque: .8, q: 2 });
  else ruido(efectos, t, 1.45, { desde: 3000, hasta: 160, vol: .16, ataque: .9, q: 2 });
  const golpe = t + (rapida ? .95 : final ? 2.24 : 1.83);
  if (final) { // la pregunta 10: más grave y más larga
    acorde(efectos, [33, 40, 45, 48, 52], golpe, 2.6, { tipo: 'sawtooth', vol: .06, filtro: 700 }); bombo(efectos, golpe, .9, 32); bombo(efectos, golpe + .5, .6, 30);
    platillo(efectos, golpe, .1, 2.4);
  } else if (rapida) { acorde(efectos, [60, 64, 67, 72, 76], golpe, 1.1, { tipo: 'sawtooth', vol: .05, filtro: 2600 }); bombo(efectos, golpe, .6); platillo(efectos, golpe, .14); }
  else { acorde(efectos, [45, 57, 60, 64], golpe, 1.8, { tipo: 'sawtooth', vol: .06, filtro: 900 }); bombo(efectos, golpe, .8, 38); platillo(efectos, golpe, .08, 1.8); }
});
// Cada respuesta que aparece
export const revela = efecto((t, i, retraso = 0) => tono(efectos, [72, 76, 79, 84][i], t + retraso, .3, { vol: .12 }));
// Se descubre la respuesta correcta de la ronda rápida: un arpegio que sube y un brillo
export const descubre = efecto(t => {
  [67, 72, 76, 79, 84].forEach((m, i) => tono(efectos, m, t + i * .055, .5, { vol: .1 }));
  acorde(efectos, [60, 67, 72, 76], t + .28, 1.2, { tipo: 'sine', vol: .07 }); platillo(efectos, t + .28, .07, 1.1); bombo(efectos, t + .28, .45);
});
// Se acaba el tiempo
export const campana = efecto(t => {
  for (const [m, v] of [[60, .16], [72, .07], [79, .05], [88, .03]]) tono(efectos, m, t, 1.6, { tipo: 'sine', vol: v });
  bombo(efectos, t, .4);
});
export const acierto = efecto(t => {
  [72, 76, 79].forEach((m, i) => tono(efectos, m, t + i * .08, .25, { vol: .14 }));
  acorde(efectos, [72, 76, 79, 84], t + .24, 1.1, { vol: .07 }); platillo(efectos, t + .24, .06, .8);
});
export const fallo = efecto(t => {
  tono(efectos, 55, t, .3, { tipo: 'sawtooth', vol: .1, filtro: 800 }); tono(efectos, 49, t + .3, .9, { tipo: 'sawtooth', vol: .1, filtro: 600 });
  bombo(efectos, t + .3, .6, 35);
});
// Respuesta definitiva y empates: un zumbido grave que crece
export const suspense = efecto(t => {
  tono(efectos, 33, t, 3, { tipo: 'sawtooth', vol: .08, ataque: 2, filtro: 300 });
  ruido(efectos, t, 3, { tipo: 'lowpass', desde: 200, hasta: 1400, vol: .1, ataque: 2.4 });
});
// El 50 %: un zarpazo por cada respuesta que se va
export const tacha = efecto(t => {
  // a la vez que cada respuesta que se va (screen.js, opciones)
  for (const d of [0, .9]) { ruido(efectos, t + d, .25, { desde: 5000, hasta: 400, vol: .12 }); tono(efectos, 76, t + d, .2, { tipo: 'square', vol: .05, filtro: 2000 }); }
});
// Llega la opinión de quien ayuda
export const opina = efecto(t => { tono(efectos, 79, t, .35, { tipo: 'sine', vol: .12 }); tono(efectos, 86, t + .12, .6, { tipo: 'sine', vol: .1 }); });
export const fanfarria = efecto(t => {
  const o = { tipo: 'sawtooth', vol: .09, filtro: 2200 };
  [[67, 0, .14], [67, .17, .14], [67, .34, .14], [72, .51, 1.3]].forEach(([m, d, dur]) => tono(efectos, m, t + d, dur, o));
  acorde(efectos, [48, 60, 64, 67], t + .51, 1.4, { ...o, vol: .05 }); bombo(efectos, t + .51, .7); platillo(efectos, t + .51, .14, 1.6);
});
// Redoble antes de cada puesto del podio
export const redoble = efecto((t, dur = 1.3) => {
  for (let x = 0; x < dur; x += .055) ruido(efectos, t + x, .06, { desde: 1800, vol: .03 + .09 * x / dur, q: .8 });
  platillo(efectos, t + dur, .16, 1.4); bombo(efectos, t + dur, .7);
});
export const tic = efecto((t, agudo) => tono(efectos, agudo ? 93 : 86, t, .06, { tipo: 'square', vol: .05, filtro: 4000 }));

// ---------- música de fondo ----------
// Cada patrón pinta un paso de semicorchea: i es el número de paso desde que empezó, d lo que dura un paso.
const PATRONES = {
  // La sala de espera: tranquila
  sala: { bpm: 92, paso(c, t, i, d) {
    const s = i % 16, compas = Math.floor(i / 16) % 4, raiz = [53, 50, 46, 48][compas], tri = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]][compas];
    if (s === 0) { acorde(c, tri.map(x => raiz + x), t, d * 16, { vol: .035, ataque: .4 }); tono(c, raiz - 12, t, d * 8, { tipo: 'sine', vol: .12 }); }
    if (s % 4 === 2) tono(c, raiz + 12 + tri[(i / 4 | 0) % 3], t, d * 3, { tipo: 'sine', vol: .05 });
    if (s === 0 || s === 10) bombo(c, t, .18);
  } },
  // Mientras se responde en la ronda rápida: alegre y con prisa
  rapida: { bpm: 132, paso(c, t, i, d) {
    const s = i % 16, compas = Math.floor(i / 16) % 4, raiz = [48, 45, 41, 43][compas], tri = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]][compas];
    if (s % 4 === 0) bombo(c, t, .32);
    if (s === 4 || s === 12) ruido(c, t, .12, { desde: 1600, vol: .08 });
    if (s % 2 === 1) ruido(c, t, .035, { tipo: 'highpass', desde: 7500, vol: .04 });
    if ([0, 3, 6, 8, 11, 14].includes(s)) tono(c, raiz - 12, t, d * 1.6, { tipo: 'square', vol: .07, filtro: 500 });
    if (s % 2 === 0) tono(c, raiz + 12 + tri[(s / 2) % 3] + (s >= 8 ? 12 : 0), t, d * 1.8, { vol: .045 });
  } },
  // La escalera: un latido grave que se acelera con cada nivel
  tension: { bpm: 70, paso(c, t, i, d, nivel) {
    const s = i % 16, compas = Math.floor(i / 16) % 4, raiz = [45, 45, 41, 40][compas] - (nivel >= 10 ? 12 : 0); // la última, una octava más grave
    if (s === 0) acorde(c, [raiz - 12, raiz, raiz + 7], t, d * 16, { tipo: 'sawtooth', vol: .03, ataque: .8, filtro: 420 });
    if (nivel >= 10 && s === 0) tono(c, raiz - 12, t, d * 16, { tipo: 'sine', vol: .14, ataque: .5 });
    if (s === 0 || s === 8) bombo(c, t, .4, 40);
    if (s === 3 || s === 11) bombo(c, t, .22, 40);
    if (s % 4 === 0) tono(c, compas % 2 ? 80 : 81, t, .12, { tipo: 'sine', vol: .022 });
  } },
};
// nombre: sala, rapida, tension o null para callar; nivel acelera la tensión
export function bucle(nombre, nivel = 1) {
  const k = nombre ? `${nombre}:${nivel}` : null;
  if (k === bucleActual || (k && !puede())) return;
  bucleActual = k; clearInterval(temporizador); temporizador = null;
  if (capa) { const c = capa; c.gain.setTargetAtTime(.0001, ctx.currentTime, .15); setTimeout(() => c.disconnect(), 1500); capa = null; }
  if (!nombre) return;
  a(); capa = ctx.createGain(); capa.connect(musica);
  const P = PATRONES[nombre], d = 60 / (P.bpm * (nombre === 'tension' ? 1 + (nivel - 1) * .045 : 1)) / 4, c = capa;
  prox = ctx.currentTime + .08; n = 0;
  temporizador = setInterval(() => { while (prox < ctx.currentTime + .3) { P.paso(c, prox, n++, d, nivel); prox += d; } }, 70);
}
