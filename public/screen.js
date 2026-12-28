import { $, esc, LETRAS, pon, avisar, conectar, confirmar, animar, aciertos, yLista } from './common.js';
import { FIJOS } from './voice-lines.js';
import * as sonido from './sound.js';
import * as medios from './medios.js';
import { ico } from './icons.js';

let ultimoCerco = '', teclaAntes = { a: '', t: 0 };
let v = { fase: 'nada' }, llega = 0, clave = '', turno = 0, audio = null, leidas = 4, revelado = 3, verPres = false, desde = 0;
const escena = $('.escena'), tapa = $('.tapa'), mandos = $('#mandos');
const manda = conectar(() => ({ t: 'hola', rol: 'pc' }), m => { if (m.t === 'aviso') return avisar(m.texto); if (m.t === 'estado') { const ya = anfDentro(); const primera = v.fase === 'nada'; v = m.v; llega = performance.now(); if (!ya && !primera && anfDentro()) anfLlega(); sonido.poner(v.musica !== false); ambiente(); novedad(); pintaPronto(); sonidosComodin(); } }, c => { if (c && v.fase !== 'nada') avisar('Reconectando…'); if (!c && pendiente) { const p = pendiente; pendiente = null; manda(p); } });
// Una ráfaga de mensajes (veinte móviles entrando a la vez) se pinta una vez por fotograma, con el último estado
let aPintar = 0; const pintaPronto = () => { aPintar ||= requestAnimationFrame(() => { aPintar = 0; pinta(); }); };
const orden = (a, d = {}) => manda({ t: 'orden', a, ...d });
// Las órdenes que manda la tele sola (fin de la lectura, del podio, del recuerdo) no se pierden en un corte: salen al volver
let pendiente = null;
const sola = (a, d = {}) => { if (!manda({ t: 'orden', a, ...d })) pendiente = { t: 'orden', a, ...d }; };

// ---------- voz en off ----------
const pausa = ms => new Promise(r => setTimeout(r, ms));
function sonar(src, max) {
  return new Promise(fin => {
    audio = new Audio(src); const a = audio; let hecho = false;
    sonido.voz(true);
    const ya = ok => { if (!hecho) { hecho = true; sonido.voz(false); fin(ok); } };
    a.onended = () => ya(true); a.onerror = () => ya(false); a.onpause = () => ya(true);
    if (max) setTimeout(() => a.pause(), max);
    a.play().catch(() => ya(false));
  });
}
async function decir(texto) {
  if (v.voz && await sonar('/voz?t=' + encodeURIComponent(texto))) return;
  await pausa(500 + String(texto).length * (v.voz ? 65 : 55)); // sin audio: pausa de lectura
}
const hablar = async (sigue, ...t) => { if (!v.voz) return; for (const x of t) { if (!sigue()) return; await decir(x); } };

// Cuando el móvil del anfitrión se conecta, su QR ya no hace falta: se quita solo
const anfDentro = () => !!v.anf?.conectado;
function anfLlega() {
  const d = $('.cinta details.app'), habia = verPres || d?.open; // solo se avisa si había un QR a la vista
  verPres = false; if (d) d.open = false; if (!habia) return;
  avisar('Anfitrión conectado');
}
// Cada vez que cambia el momento de la partida, empieza su guion
function novedad() {
  const k = [v.codigo, v.fase, v.paso, v.q?.id, v.m?.i, v.m?.lista[v.m.i]?.id, v.pausa, v.voz, v.automatico, v.m?.voto?.abierto, v.q?.medios?.rep, v.recuerdo?.i, v.recuerdo?.rep].join('|');
  if (k === clave) return;
  const antes = clave.split('|');
  // Con la voz, «Repetir» mientras se leen las respuestas o corre el tiempo: solo vuelve a sonar el vídeo o la canción; lo que
  // se estaba leyendo sigue (en la lectura de la pregunta, paso 0, ya lo hace el guion, que la repite tras la pregunta)
  const soloRep = antes.length === 13 && k.split('|').every((x, i) => i === 10 || x === antes[i]);
  if (soloRep && v.automatico && !v.pausa && !(v.fase === 'lectura' && v.paso === 0) && ['lectura', 'abierta'].includes(v.fase)) {
    clave = k; const cm = suenaPregunta(v.q); if (cm) medios.reproducir(cm, v.q.medios.rep); return;
  }
  clave = k; const yo = ++turno, sigue = () => yo === turno;
  if (audio) { audio.pause(); audio = null; }
  leidas = 4; revelado = 3;
  desde = antes[1] === 'lectura' && v.fase === 'lectura' && antes[3] === String(v.q?.id ?? '') ? +antes[2] || 0 : 0; // respuestas que ya se veían
  if (antes[1] !== v.fase) verPres = false;
  ambiente();
  // También bajo la cortinilla: lo de la pregunta nueva empieza a cargarse ya, y lo de antes calla ya, no cuando se pinte
  medios.preparar(mediosDe(v)); estadoMedios();
  if (v.pausa || !navigator.userActivation?.hasBeenActive) return;
  if (antes[1] !== v.fase) efectos();
  guion(sigue, antes[1] === v.fase, v.fase === 'lectura' && v.paso === 0 && antes[3] !== String(v.q?.id ?? ''));
}
// La canción del menú se puede parar con su botón (o la B); este PC se acuerda
let esperaSi = (() => { try { return localStorage.getItem('family-quiz-espera') !== 'no'; } catch { return true; } })();
// La primera vez que alguien toca la tele, el navegador ya deja sonar: entra la música de ese momento
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => setTimeout(() => ambiente()), { once: true, capture: true });
// La música de fondo de cada momento
function ambiente() {
  const q = v.q, rapida = v.parte === 'kahoot' || q?.desempate;
  const callar = v.pausa || !navigator.userActivation?.hasBeenActive || v.musica === false;
  const espera = ['inicio', 'sala'].includes(v.fase) && !!v.espera; // en el menú y en la sala, la canción de espera, si la hay
  sonido.espera(!callar && espera && esperaSi);
  if (callar) return sonido.bucle(null);
  if (v.fase === 'sala') return sonido.bucle(espera ? null : 'sala'); // sin canción, la música de la sala de siempre
  if (medios.suena()) return sonido.bucle(null); // un vídeo o una canción de la pregunta: la música de fondo calla
  if (v.fase === 'abierta') return sonido.bucle(rapida ? 'rapida' : 'tension', q?.n);
  sonido.bucle(null);
}
// Lo que suena al entrar en cada momento
function efectos() {
  const q = v.q;
  if (v.fase === 'cerrada') { sonido.campana(); if (!v.automatico) setTimeout(() => v.fase === 'cerrada' && sonido.suspense(), 1200); }
  else if (v.fase === 'resultado') { if (v.parte === 'kahoot' || q.desempate) sonido.descubre(); else setTimeout(q.bien ? sonido.acierto : sonido.fallo, 700); } // a la vez que se resuelve la elegida (style.css)
  else if (v.fase === 'definitiva' || v.fase === 'empate') sonido.suspense();
  else if (v.fase === 'presenta') sonido.fanfarria();
  else if (v.fase === 'finTurno') { const f = v.m.lista[v.m.i].final; if (f === 10) sonido.fanfarria(); else if (f > 0) sonido.acierto(); }
  else if (v.fase === 'final' && v.ganador) { sonido.redoble(); setTimeout(confeti, 1300); }
}
// Entre pregunta y pregunta, una cortinilla con su número; en la escalera, el nivel que se juega
let tapando = false, tTapa, cubierta = Promise.resolve(), cubriendo = false; // cubierta: se cumple cuando la cortinilla se va
// Sin movimientos rápidos: si el sistema lo pide, o si el anfitrión lo activa («Calma», en «Más») para quien se marea
const sistemaQuieto = matchMedia('(prefers-reduced-motion: reduce)');
const esQuieto = () => sistemaQuieto.matches || !!v.calma;
function cortinilla(q) {
  const rapida = v.parte === 'kahoot' || q.desempate, t = v.m?.lista[v.m.i];
  const [arriba, abajo] = q.desempate ? ['Pregunta rápida', yLista(v.m.empatados)] : rapida ? [`Pregunta ${q.n}`, `de ${q.total}`]
    : q.n === 10 ? ['La pregunta final', t ? 'Para ' + t.nombre : ''] : [`Pregunta ${q.n}`, t ? 'Para ' + t.nombre : ''];
  const final = !rapida && q.n === 10;
  const el = document.createElement('div'); el.className = 'cortinilla ' + (rapida ? 'c-rapida' : 'c-escalera') + (final ? ' c-final' : '');
  el.innerHTML = `<div><h1 class="titulo">${esc(arriba)}</h1><p>${esc(abajo)}</p>${rapida ? '<span class="fichas"><i></i><i></i><i></i><i></i></span>' : ''}</div>`;
  document.body.append(el); sonido.cortinilla(rapida, final);
  // Mientras las bandas entran, la tele sigue con lo de antes: la pregunta nueva se pinta ya tapada, sin asomarse antes de tiempo
  // (el fundido del Kahoot tapa la pantalla al 30 % de su animación, el apagón de la escalera al 34 %, y la tarjeta quieta de
  // «Calma», que dura lo mismo, al 15 %: style.css @keyframes funde, iris, calmaTapa)
  const dura = rapida ? 2600 : final ? 5400 : 4400; el.style.setProperty('--dura', dura + 'ms');
  tapando = cubriendo = true; clearTimeout(tTapa); tTapa = setTimeout(() => {
    tapando = false; pinta();
    // y ya en su sitio: la entrada de cada cosa se da por hecha, para que al irse las bandas no haya nada moviéndose
    // (menos el bloque de la escalera, que sube cuando la luz ya se ha abierto: style.css @keyframes bloque)
    // (ni lo de los medios, que va por su cuenta: el zoom de una foto que se aleja con el tiempo, un vídeo)
    for (const a of escena.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().endTime !== Infinity && !a.effect.target?.closest?.('.escalera, [data-medio]')) a.finish();
  }, dura * (esQuieto() ? .15 : .38) + 80);
  // No se levanta hasta que la foto o el vídeo de la pregunta se pueden ver: si aún cargan, se queda tapando un poco más (3 s como
  // mucho), para que no aparezcan de golpe ni cambie el tamaño de nada ya a la vista
  const fin = cubierta = new Promise(r => setTimeout(async () => {
    const ya = medios.listos(escena), a = el.getAnimations({ subtree: true });
    if (await Promise.race([ya.then(() => true), pausa(30).then(() => false)]) === false) {
      a.forEach(x => x.pause()); await Promise.race([ya, pausa(3000)]); a.forEach(x => x.play());
    }
    setTimeout(() => { el.remove(); if (cubierta === fin) cubriendo = false; r(); }, dura * .26); // lo de debajo ya hizo su entrada tapado: al irse, la pregunta está quieta
  }, dura * .74));
  return fin;
}
async function guion(sigue, misma, nuevaQ) {
  const q = v.q, T = FIJOS;
  if (v.fase === 'lectura' && v.automatico) {
    if (v.paso === 0) {
      if (nuevaQ) { await cortinilla(q); if (!sigue()) return; }
      if (q.desempate) await pausa(300);
      // La pregunta, y luego su vídeo o su canción entera (si ya había empezado, tras una pausa, no se vuelve a leer: sigue)
      const cm = suenaPregunta(q);
      if (!cm || !medios.empezado?.(cm)) { await decir(q.texto); if (!sigue()) return; }
      if (cm) { await medios.reproducir(cm, q.medios.rep, { max: 60000 }); if (!sigue()) return; }
      await pausa(1200); // un respiro entre la pregunta y las respuestas
    } else {
      // Las respuestas se leen sin su letra, con un silencio entre una y otra
      for (let i = 0; i < 4; i++) {
        if (i) { await pausa(800); if (!sigue()) return; }
        leidas = i + 1; pinta(); sonido.revela(i);
        await decir(q.opciones[i]); if (!sigue()) return;
      }
      await pausa(600);
    }
    if (sigue()) sola('leido', { q: q.id, paso: v.paso });
  } else if (v.fase === 'lectura' && v.paso === 0 && nuevaQ) await cortinilla(q);
  else if (v.fase === 'lectura' && q.opciones) for (let i = desde; i < v.paso; i++) sonido.revela(i, (i - desde) * .1);
  else if (v.fase === 'cerrada') await hablar(sigue, T.tiempo);
  else if (v.fase === 'abierta' && v.m?.voto?.abierto) await hablar(sigue, T.voto);
  else if (v.fase === 'definitiva') await hablar(sigue, T.definitiva);
  else if (v.fase === 'resultado' && !misma) {
    const c = q.opciones[q.correcta], extra = q.comentario ? [q.comentario] : [];
    if (v.parte === 'kahoot' || q.desempate) await hablar(sigue, ...(q.desempate && !v.ganador ? [T.tiempo] : []), T.correcta, c, ...extra);
    else await hablar(sigue, ...(q.bien ? [T.acierto] : [T.fallo, T.correcta, c]), ...extra);
  } else if (v.fase === 'finKahoot') {
    revelado = 0; pinta();
    const r = v.ranking.slice(0, 3), t = [T.primero, T.segundo, T.tercero];
    await hablar(sigue, T.clasificacion); await pausa(v.voz ? 600 : 1800);
    for (let i = r.length - 1; i >= 0; i--) {
      if (!sigue()) return;
      const redoble = i === 0 ? 2.6 : 1.5; // el primero se hace esperar más
      sonido.redoble(redoble); await Promise.all([hablar(sigue, t[i]), pausa(redoble * 1000)]); if (!sigue()) return;
      revelado = r.length - i; pinta(); if (i === 0) { confeti(); sonido.fanfarria(); }
      if (i === 0 && v.voz) { await pausa(1500); if (!sigue()) return; } // el nombre, después de la fanfarria
      await hablar(sigue, r[i].nombre, r[i].frase); await pausa(v.voz ? 700 : i ? 1800 : 2600);
    }
    if (sigue()) { revelado = 3; pinta(); sola('podioVisto'); }
  } else if (v.fase === 'presenta') { if (v.voz) await pausa(1600); await hablar(sigue, T.turno, v.m.lista[v.m.i].nombre); }
  else if (v.fase === 'empate') await hablar(sigue, T.empate);
  else if (v.fase === 'final' && v.ganador) await hablar(sigue, T.ganador, v.ganador, ...(v.premio ? [T.premio] : []));
  else if (v.fase === 'cierre') { await pausa(4000); if (sigue()) await hablar(sigue, T.cierre); }
  else if (v.fase === 'recuerdo') {
    // Un vídeo, entero; una foto, 8 s (y su pie, si la voz lo lee). Con la voz en off, al acabar pasa solo al siguiente
    const r = v.recuerdo, fin = () => sigue() && v.automatico && sola('recuerdoVisto', { q: q.id, i: r.i });
    if (r.tipo === 'video') { await medios.reproducir(`r:${q.id}:${r.i}`, r.rep); return fin(); }
    if (r.pie) await hablar(sigue, r.pie); await pausa(8000); fin();
  }
  // Con anfitrión, el vídeo o la canción de la pregunta suenan en cuanto se va la cortinilla, aunque ya se estén mostrando las
  // respuestas; si se repite, otra vez desde el principio. Con la voz, los arranca la lectura (arriba)
  const cm = q && !v.automatico && ['lectura', 'abierta'].includes(v.fase) ? suenaPregunta(q) : '';
  if (cm) { await cubierta; if (sigue()) medios.reproducir(cm, q.medios.rep); }
}

// Oscurece la pantalla menos un círculo sobre el elemento; sin elemento, se abre
function cerco(el) {
  const c = $('#cerco'); if (!c) return;
  if (!el) return c.classList.remove('on');
  let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
  for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } // sin las transformaciones de las animaciones
  c.style.setProperty('--fx', x + 'px'); c.style.setProperty('--fy', y + 'px');
  // El radio alcanza también lo que acompaña al foco (las reglas, los resultados de antes), para que nada quede a medias en la
  // sombra: el degradado es claro hasta el 55 % del radio, y en vertical mide .62 del horizontal
  let r = Math.max(el.offsetWidth * .75, innerHeight * (v.fase === 'presenta' ? .7 : .3));
  for (const o of v.fase === 'presenta' ? el.parentElement.children : []) {
    let ox = 0, oy = 0; for (let e = o; e; e = e.offsetParent) { ox += e.offsetLeft; oy += e.offsetTop; }
    for (const [px, py] of [[ox, oy], [ox + o.offsetWidth, oy], [ox, oy + o.offsetHeight], [ox + o.offsetWidth, oy + o.offsetHeight]])
      r = Math.max(r, Math.hypot((px - x) / .5, (py - y) / (.5 * .62)));
  }
  c.style.setProperty('--radio', r + 'px');
  c.classList.add('on');
}
// Los comodines de la escalera, con su sonido: el 50 % tacha, el público redobla, la ayuda suena al llegar
let ultimoCom = '';
function sonidosComodin() {
  const q = v.q, m = v.m;
  if (!q?.opciones || !m || v.parte !== 'millonario' || q.desempate) { ultimoCom = ''; return; }
  const antes = ultimoCom.split('|'), k = [q.id, q.quitadas.length, !!m.voto?.pct, m.ayuda?.opinion ?? ''];
  ultimoCom = k.join('|');
  if (antes[0] !== String(q.id)) return;
  if (+antes[1] < q.quitadas.length) sonido.tacha();
  if (antes[2] === 'false' && m.voto?.pct) sonido.redoble(1.4);
  if (antes[3] === '' && m.ayuda?.opinion != null) sonido.opina();
}

// ---------- pantallas ----------
// Marca lo que se anima al aparecer (common.js, animar); d retrasa su entrada, en segundos
const A = (k, d) => ` data-a="${esc(v.codigo + '|' + k)}"${d ? ` style="--retraso:${d}s"` : ''}`;
const luces = '<div class="bombillas">' + '<i></i>'.repeat(17) + '</div>';
// Un grupo de botones de radio; cada opción, [valor, texto, icono]
const seg = (n, t, ops, d) => `<fieldset data-de="${n}"><legend>${t}</legend><div class="seg">${ops.map(([k, x, i]) => `<label><input type="radio" name="${n}" value="${k}"${k === d ? ' checked' : ''}><span>${i ? ico(i) : ''}${x}</span></label>`).join('')}</div></fieldset>`;
// El inicio: el título y un botón; los ajustes, plegados en una línea que los resume, se abren en un panel por encima
// El anfitrión y cómo se llevan las partidas: ajustes de la aplicación, no de la partida, arriba en el inicio; al lado, la pantalla completa
function appAnf() {
  const a = v.anf; if (!a) return '';
  const voz = a.modo === 'voz', estado = voz ? 'Voz en off' : a.conectado ? 'Anfitrión conectado' : 'Anfitrión sin conectar';
  const punto = `<i class="punto ${a.conectado ? 'si' : ''}"></i>`;
  return `<span></span><div class="arriba"><details class="app"><summary title="${estado}">${ico(voz ? 'voz' : 'movil')}<span>${voz ? 'Voz en off' : 'Anfitrión'}</span>${voz ? '' : punto}</summary><div class="opc">
    <div class="anf${voz ? ' apagado' : ''}"><div class="qr"><img src="/qr?pres&c=${a.codigo}&w=${encodeURIComponent(v.web)}" alt="Código QR del anfitrión"></div>
    <div class="anf-txt"><h2 class="titulo">Anfitrión</h2>
    <p class="como">Quien lleva la partida escanea este código con la cámara de su móvil</p>
    <p class="nota">Ábrelo en el navegador de siempre, no en una pestaña privada</p>
    ${mismaWifi()}
    <p class="estado-anf ${a.conectado ? 'si' : ''}">${punto}${a.conectado ? 'Conectado' : 'Esperando al móvil…'}</p></div></div>
    <div class="pie-app"><label class="vozoff${voz ? ' si' : ''}"><input type="checkbox" name="appVoz"${voz ? ' checked' : ''}><span class="llave"></span>
    <span><b>Voz en off</b><small>Sin anfitrión: la tele lee y pasa sola</small></span></label>
    <button type="button" class="oro" data-cierra>${ico('check')} Listo</button></div></div></details>
    ${v.espera ? `<button class="solo musica ${esperaSi ? 'si' : ''}" data-orden="espera" aria-pressed="${esperaSi}" title="${esperaSi ? 'Pausar la música (B)' : 'Poner la música (B)'}" aria-label="${esperaSi ? 'Pausar la música' : 'Poner la música'}">${ico(esperaSi ? 'pausa' : 'play')}</button>` : ''}
    <button class="solo" data-orden="pantalla" title="Pantalla completa (F)" aria-label="Pantalla completa">${ico('pantalla')}</button></div>`;
}
// Los ajustes de la última partida se recuerdan para la siguiente
const AJUSTES = 'family-quiz-ajustes';
const previos = () => { try { return JSON.parse(localStorage.getItem(AJUSTES)) || {}; } catch { return {}; } };
// Lo que manda es el cartel, en medio del escenario; lo de empezar va abajo, en una línea discreta, y con el móvil del anfitrión
// conectado (que es desde donde se crea la partida) se apaga aún más, hasta que se le acerca el ratón
const inicio = (p = previos()) => `<form class="inicio"><div class="cartel">${luces}<h1 class="titulo">Family Quiz</h1>${luces}</div>
  <div class="acciones"><button class="oro empezar">${ico('play')} Crear la sala</button>${v.recuperable ? `<button type="button" class="recuperar" data-recupera>${ico('deshacer')} Recuperar la última partida</button>` : ''}
  <details class="ajustes"><summary title="Cambiar los ajustes">${ico('ajustes')}<span class="resumen"></span></summary><div class="opc">
  ${seg('formato', 'Formato', [['noche', 'Noche completa', 'estrella'], ['kahoot', 'Solo Kahoot', 'reloj'], ['millonario', 'Solo Millonario', 'trofeo']], p.formato || 'noche')}
  ${seg('cuantas', 'Preguntas del Kahoot', [['10', '10'], ['15', '15'], ['20', '20']], String(p.cuantas || 20))}
  ${v.bancos.familiar ? seg('banco', 'Preguntas', [['familiar', `De la familia (${v.bancos.familiar})`, 'casa'], ['general', `De los 60 a los 2010 (${v.bancos.general})`, 'tele']], p.banco || 'familiar') : ''}
  <fieldset><legend>Premio</legend><input type="text" name="premio" maxlength="80" placeholder="Una caja de bombones" value="${esc(p.premio || '')}"></fieldset>
  ${v.avisos?.length ? `<details class="notas"><summary>Avisos de las preguntas (${v.avisos.length})</summary>${v.avisos.map(a => `<p>${esc(a)}</p>`).join('')}</details>` : ''}<button type="button" class="oro" data-cierra>${ico('check')} Listo</button></div></details></div></form>`;
// Junto a cada QR que se escanea: un móvil con datos, o en otra red, no llega a este PC
const mismaWifi = () => `<p class="wifi">${ico('wifi')} Con el móvil en la misma wifi que este PC</p>`;
// Cada nombre, con un punto verde si su móvil está conectado y una estrella si va a concursar
const gente = () => `<div class="gente">${v.gente.map(g => `<button data-gente="${g.id}" class="${g.conectado ? '' : 'no'} ${g.elegido ? 'si' : ''}"${A('persona:' + g.id)}><i class="punto ${g.conectado ? 'si' : ''}"></i>${esc(g.nombre)}${g.elegido ? ico('estrella') : ''}</button>`).join('')}</div>`;
const sala = () => `<div class="sala"${A('sala')}><img src="/qr?c=${v.codigo}&w=${encodeURIComponent(v.web)}" alt="Código QR para entrar"><div class="opc"><h1 class="titulo grande">Escanea y entra</h1><p>o escribe <b>${esc(v.web.replace('http://', ''))}</b> y este código</p><div class="codigo">${v.codigo}</div>${mismaWifi()}
  <p class="cuantos">${v.gente.length ? `${ico('personas')} <b>${v.gente.length}</b>` : `${ico('espera')} Esperando a la familia`}</p>${gente()}${v.parte === 'millonario' ? `<p class="pista">${ico('estrella')} Pulsa un nombre para que concurse</p>` : ''}${v.modo === 'persona' && !v.anf.conectado ? `<button class="pista" data-orden="pres">${ico('movil')} Anfitrión <kbd>M</kbd></button>` : ''}</div></div>`;
// En pausa: el QR de la sala, para quien ha cerrado el juego en su móvil, y quién falta
const volver = () => { const faltan = v.gente.filter(g => !g.conectado); return `<div class="volver"><img src="/qr?c=${v.codigo}&w=${encodeURIComponent(v.web)}" alt="Código QR para volver a entrar"><div><h2>¿Se te ha cerrado el juego?</h2>
  <p>Escanea y toca tu nombre: vuelves con tus puntos</p><p class="dir">o escribe <b>${esc(v.web.replace('http://', ''))}</b> y el código <b>${v.codigo}</b></p>${mismaWifi()}
  ${faltan.length ? `<div class="faltan"><span>Sin conexión</span>${faltan.slice(0, 8).map(g => `<b>${esc(g.nombre)}</b>`).join('')}${faltan.length > 8 ? `<span>y ${faltan.length - 8} más</span>` : ''}</div>` : ''}</div></div>`; };
function opciones() {
  const q = v.q, escalera = v.parte === 'millonario' && !q.desempate;
  // Los cuatro huecos están desde el principio, apagados: la pregunta no salta cuando llegan las respuestas, y cada una se
  // enciende en su sitio; en la escalera con un brillo (style.css, @keyframes enciende), en el Kahoot dándose la vuelta (volteo)
  if (!q.opciones) return v.fase === 'lectura' ? `<div class="ops">${LETRAS.slice(0, 4).map((l, i) => `<div class="op op${i} vacia"><b>${l}</b><span></span></div>`).join('')}</div>` : '';
  return `<div class="ops">${q.opciones.map((o, i) => {
    // Las que se ven: con la voz, las que ya ha leído; con anfitrión, las que ha ido mostrando
    const c = ['op', 'op' + i], vis = v.fase !== 'lectura' ? 4 : v.automatico ? leidas : v.paso, unaAUna = v.fase === 'lectura' && (v.automatico || desde > 0 || vis < 4);
    if (i >= vis) c.push('oculta'); if (v.fase === 'lectura' && vis < 4 && i === vis - 1) c.push('leyendo');
    if (q.quitadas.includes(i)) c.push('quitada'); if (q.eleccion === i) c.push('elegida');
    if (v.m?.ayuda?.opinion === i && q.correcta === undefined) c.push('opina');
    if (q.correcta !== undefined) c.push(i === q.correcta ? 'acierta' : 'falla');
    const clave = q.quitadas.includes(i) ? A(`quita:${q.id}:${i}`, q.quitadas.indexOf(i) * .9) : i < vis ? A(`op:${q.id}:${i}`, unaAUna ? Math.max(0, i - desde) * .12 : i * .12) : '';
    const marca = v.fase === 'abierta' && v.parte === 'millonario' && !q.limite && !v.m?.voto?.abierto && !q.quitadas.includes(i) ? ` data-marca="${i}"` : ''; // el PC puede marcar lo que dice quien concursa
    return `<div class="${c.join(' ')}"${clave}${marca}><b>${LETRAS[i]}</b><span>${esc(o)}</span>${q.reparto ? `<em>${q.reparto[i]}</em>` : ''}${i === q.correcta && escalera ? ico('check') : ''}</div>`; // en la rápida, la buena ya se distingue: crece, se enmarca en blanco y las demás se apagan
  }).join('')}</div>`;
}
// ---------- los medios de cada pregunta (medios.js) ----------
// Una pregunta es de una de tres formas, la misma en todos sus momentos (lectura, tiempo, resultado), para que nada salte:
// sencilla; con su foto o su vídeo a un lado (con-medio); o con su canción (con-sonido), con una nota encima de la pregunta.
// Las claves: q:<id> lo que se ve, s:<id> lo que solo suena, r:<id>:<n> cada recuerdo de después
const forma = q => q.medios?.visual ? ' con-medio' : q.medios?.sonido ? ' con-sonido' : '';
function medioPregunta() {
  const q = v.q, m = q.medios; if (!m) return '';
  return m.visual ? medios.hueco('q:' + q.id, m.visual) : m.sonido ? medios.hueco('s:' + q.id, { tipo: 'audio', archivo: m.sonido }) : '';
}
const suenaPregunta = q => q.medios?.visual?.tipo === 'video' ? 'q:' + q.id : q.medios?.sonido ? 's:' + q.id : '';
// Lo que la tele tiene que tener cargado ahora: lo de la pregunta y, ya en el resultado, sus recuerdos
function mediosDe(v) {
  const q = v.q, m = q?.medios; if (!m || !['lectura', 'abierta', 'cerrada', 'definitiva', 'resultado', 'recuerdo'].includes(v.fase)) return [];
  return [...(m.visual ? [['q:' + q.id, m.visual]] : m.sonido ? [['s:' + q.id, { tipo: 'audio', archivo: m.sonido }]] : []), ...m.despues.map((r, i) => [`r:${q.id}:${i}`, r])];
}
// Lo que queda del tiempo ahora mismo: lo que decía el mensaje, menos lo que ha pasado desde que llegó
const estadoMedios = () => medios.estado(v, { restante: v.restante == null ? null : v.restante - (v.pausa ? 0 : performance.now() - llega), quieto: esQuieto() });
medios.alCambiarSonido(() => ambiente());
// Bajo la cortinilla la escena aún tiene lo de antes: no se mide, se deja pendiente para cuando pinta() ponga la pregunta nueva
medios.alCambiarTamano(() => { if (tapando) { encajada = ''; return; } encaja(true); ultimoCerco = ''; pintaPronto(); });
const enun = () => `<h2 class="enun ${v.q.texto.length > 85 ? 'largo' : ''}"${A('enun:' + v.q.id)}>${esc(v.q.texto)}</h2>`;
const crono = `<span class="reloj"></span><div class="barra"><i></i></div>`;
// Cuántos han respondido (o votado): un punto por persona, encendido si ya lo ha hecho; con mucha gente, la cuenta
const cuenta = (n, de) => `${ico('enviado')}${de > 0 && de <= 12 ? `<span class="puntitos">${'<i class="si"></i>'.repeat(Math.min(n, de))}${'<i></i>'.repeat(Math.max(0, de - n))}</span>` : `<b>${n}</b>/${de}`}`;
const hueco = '<span class="cuenta"></span>'; // lo rellena pinta() sin rehacer la escena
function kahoot() {
  const q = v.q;
  // Las tres, con la misma forma (la foto, la pregunta, las respuestas y el marcador): al acabar el tiempo y al descubrir la buena
  // nada cambia de sitio. En el resultado, el marcador lleva el comentario, o quién gana la pregunta rápida; sin clasificación
  // entre preguntas: quién va ganando no se sabe hasta el podio
  if (v.fase === 'resultado') return `<div class="pregunta res${forma(q)}"${A('res:' + q.id)}>${medioPregunta()}${enun()}${opciones()}<div class="marcador">${q.desempate ? `<span class="titulo grande"${A('gana:' + q.id)}>${v.ganador ? ico('corona') + ' ' + esc(v.ganador) : 'Nadie ha acertado'}</span>` : q.comentario ? `<span class="medio centro"${A('coment:' + q.id)}>${esc(q.comentario)}</span>` : ''}</div></div>`;
  // Cerrada: ya nadie responde y se ve cuántos han elegido cada una, pero aún no cuál es la buena
  if (v.fase === 'cerrada') return `<div class="pregunta cerrada${forma(q)}">${medioPregunta()}${enun()}${opciones()}<div class="marcador"><span class="titulo grande tiempo"${A('tiempo:' + q.id)}>¡Tiempo!</span>${hueco}</div></div>`;
  return `<div class="pregunta${forma(q)}">${medioPregunta()}${enun()}${opciones()}<div class="marcador">${v.fase === 'abierta' ? crono + hueco : ''}</div></div>`;
}
function millonario() {
  const q = v.q, t = v.m.lista[v.m.i], voto = v.m.voto, ay = v.m.ayuda; let abajo = '';
  if (voto?.abierto) abajo = crono + hueco;
  else if (ay && !ay.de) abajo = `<span>${ico('llamada')} ${ay.nadie ? 'Nadie disponible para ayudar' : `${esc(t.nombre)} elige quién le ayuda`}</span>`;
  else if (ay && ay.opinion === null) abajo = `<span>${ico('llamada')} ${esc(ay.de)} está pensando…</span>`;
  else if (ay) abajo = `<span class="medio"${A(`opina:${q.id}`)}>${ico('llamada')} ${esc(ay.de)}: la <b>${LETRAS[ay.opinion]}</b></span>`;
  // En el resultado ya lo dicen los colores de las respuestas: debajo, solo el comentario de la pregunta, si lo tiene
  if (v.fase === 'resultado') abajo = q.comentario ? `<span class="medio">${esc(q.comentario)}</span>` : '';
  const col = ['a', 'b', 'c', 'd'];
  const barras = voto?.pct ? `<div class="votos"${A('votos:' + q.id)}>${voto.pct.map((p, i) => `<div>${p}%<i style="height:${p * .12}vh;background:var(--${col[i]})"></i>${LETRAS[i]}</div>`).join('')}</div>` : '';
  return `<div class="mill ${v.fase}"><div class="pregunta${forma(q)}"${v.fase === 'resultado' ? A('res:' + q.id) : ''}>${medioPregunta()}${enun()}${opciones()}${barras}<div class="marcador">${abajo}</div></div>
    <aside><ol class="escalera"${A(`escalera:${v.m.i}:${q.n}`)}>${Array.from({ length: 10 }, (_, i) => i + 1).map(n => { const gana = v.fase === 'resultado' && q.bien && n === q.n; return `<li class="${n <= t.nivel ? 'hecho' : ''} ${n === q.n ? 'ahora' : ''} ${gana ? 'gana' : ''}"${gana ? A('gana:' + q.id) : ''}><span>${n}</span></li>`; }).join('')}</ol></aside></div>`;
}
// Lo que cuenta en la escalera: cuántas acierta y, para desempatar, cuántos comodines gasta
const comodinesUsados = t => { const n = Object.values(t.com).filter(x => !x).length; return n === 0 ? 'sin comodines' : n === 1 ? '1 comodín' : n + ' comodines'; };
const COMODINES = [['c50', '50 %', 'mitad', '1'], ['publico', 'Público', 'publico', '2'], ['ayuda', 'Ayuda', 'llamada', '3']];
const comodines = t => `<div class="comodines">${COMODINES.map(([k, x, i]) => `<span class="${t.com[k] ? '' : 'gastado'}" title="${x}">${ico(i)}${x}</span>`).join('')}</div>`;
// La clasificación de la ronda en grupo: del cuarto para abajo, todos de una vez; la emoción, en el podio, del tercero al primero
function podio() {
  const r = v.ranking, n = Math.min(3, r.length), resto = r.slice(3);
  const puesto = i => {
    if (i >= n) return '<div class="puesto"></div>';
    const x = r[i], ver = n - i <= revelado;
    return `<div class="puesto p${i + 1}"><div class="quien"${ver ? A('podio:' + i) : ''}>${ver ? `<span class="nombre">${esc(x.nombre)}</span><b>${x.puntos}</b><p>${esc(x.frase)}</p>` : ''}</div>`
      + `<div class="peana"${A('peana:' + i, [.25, 0, .5][i])}><span class="titulo">${i + 1}</span></div></div>`;
  };
  return `<div class="clasif"${A('clasif')}><h1 class="titulo">Clasificación</h1><div class="podio">${[1, 0, 2].map(puesto).join('')}</div>`
    + (resto.length ? `<ol class="resto">${resto.map((x, i) => `<li${A('resto:' + i, .4 + i * .04)}><span>${i + 4}</span><span>${esc(x.nombre)}</span><b>${x.puntos}</b></li>`).join('')}</ol>` : '') + '</div>';
}
// Las reglas se dicen una vez, con el primero; a los siguientes los acompaña cómo les fue a los anteriores
function presenta() {
  return `<div class="centro escena presenta"${A('presenta:' + v.m.i)}><p class="antes">Millonario · ${v.m.i + 1} de ${v.m.lista.length}</p>${luces}<h1 class="titulo enorme">${esc(v.m.lista[v.m.i].nombre)}</h1>${luces}${v.m.i === 0 ? `<ul class="reglas"><li>${ico('bandera')}<span><b>10</b> preguntas</span></li><li>${ico('x')}<span>Al primer fallo, se acaba</span></li><li>${ico('mitad')}<span>Si hay empate, gana quien use menos comodines</span></li></ul>` : ''}<div class="hechos">${v.m.lista.filter((_, i) => i < v.m.i).map(t => `<span>${esc(t.nombre)} <b>${ico('check')}${t.final}</b><small>${comodinesUsados(t)}</small></span>`).join('')}</div></div>`;
}
function finTurno() { const t = v.m.lista[v.m.i]; return `<div class="centro escena sello"${A('finTurno:' + v.m.i)}><h1 class="titulo grande">${esc(t.nombre)}</h1><p class="enorme titulo">${t.final === 10 ? '¡Los diez!' : aciertos(t.final)}</p><p class="medio">${comodinesUsados(t)}</p></div>`; }
// Sin ganador (no quedaba nadie para el Millonario), solo el fin
// El ganador de la noche; sin data-a (gana()), la misma pantalla quieta, para el cierre
const gana = (a = '') => !v.ganador ? `<div class="centro escena sello"${a}>${luces}<h1 class="titulo enorme">Fin de la partida</h1>${luces}</div>` : `<div class="centro escena sello"${a}><p class="medio">${ico('trofeo', 'copa-chica')} Gana la noche</p>${luces}<h1 class="titulo enorme">${esc(v.ganador)}</h1>${luces}${v.premio ? `<p class="medio">${ico('regalo')} ${esc(v.premio)}</p>` : ''}</div>`;
const final = () => gana(A('final'));
// Cada recuerdo, a pantalla completa, entra fundiéndose desde negro; con varios, uno detrás de otro y cuál va en una esquina
const rec = () => { const r = v.recuerdo, k = `${v.q.id}:${r.i}`; return `<div class="recuerdo"${A('rec:' + k)}>${medios.hueco('r:' + k, r, 'pantalla')}${r.pie ? `<p>${esc(r.pie)}</p>` : ''}${r.n > 1 ? `<span class="cuantos">${r.i + 1} / ${r.n}</span>` : ''}</div>`; };
// El cierre sale del ganador, con el mismo fondo: el trofeo crece y sube a lo alto, el ganador se funde y aparece la frase.
// despega() pone cada cosa donde estaba en la pantalla del ganador
const cierre = () => `<div class="cierre"><div class="adios">${gana()}</div><div class="copa">${ico('trofeo')}</div><h1 class="titulo frase">Por una vez, el móvil nos ha acercado en lugar de alejarnos</h1></div>`;
function despega({ copa, ganador }) {
  const ad = $('.cierre .adios'); if (ad && ganador) Object.assign(ad.style, { inset: 'auto', left: ganador.left + 'px', top: ganador.top + 'px', width: ganador.width + 'px', height: ganador.height + 'px' });
  const c = $('.cierre .copa .ico'); if (!c || !copa?.width || esQuieto()) return;
  const r = c.getBoundingClientRect();
  c.animate([{ transform: `translate(${copa.left - r.left}px, ${copa.top - r.top}px) scale(${copa.width / r.width})` }, { transform: 'none' }], { duration: 1800, delay: 1100, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'backwards' }); // cuando ya se ha fundido lo demás (style.css, .cierre .adios)
}

function pinta() {
  if (v.fase === 'nada' || tapando) return;
  const q = v.q, enQ = q && ['lectura', 'abierta', 'cerrada', 'definitiva', 'resultado'].includes(v.fase);
  let cab = '';
  if (enQ) cab = v.parte === 'kahoot' || q.desempate ? `<span>${q.desempate ? '<b>Pregunta rápida</b> · ' + yLista(v.m.empatados.map(esc)) : `Pregunta <b>${q.n}</b> de ${q.total}`}</span><span>${q.decada ? `Años ${esc(q.decada)} · ${esc(q.tema)}` : ''}</span>`
    : `<span><b>${esc(v.m.lista[v.m.i].nombre)}</b>${q.decada ? ` · Años ${esc(q.decada)} · ${esc(q.tema)}` : ''}</span>${comodines(v.m.lista[v.m.i])}`;
  if (v.fase === 'inicio') cab = appAnf();
  const abierto = $('.cinta details')?.open; pon($('.cinta'), cab); if (abierto && $('.cinta details')) $('.cinta details').open = true;
  const P = { inicio, sala, finKahoot: podio, presenta, finTurno, final, recuerdo: rec, cierre, empate: () => `<div class="centro escena sello"${A('empate:' + v.m.empatados.join())}><h1 class="titulo enorme">Empate</h1><p class="medio">${yLista(v.m.empatados.map(esc))}: gana el primero que acierte</p></div>` };
  const antes = escena._html;
  const vuelo = v.fase === 'cierre' && !escena.querySelector('.cierre') ? { copa: escena.querySelector('.copa-chica')?.getBoundingClientRect(), ganador: escena.querySelector('.sello')?.getBoundingClientRect() } : null;
  pon(escena, enQ ? (v.parte === 'kahoot' || q.desempate ? kahoot() : millonario()) : (P[v.fase] || (() => ''))()); animar(escena);
  medios.montar(escena, new Set(mediosDe(v).map(x => x[0]))); estadoMedios();
  const nuevo = escena._html !== antes;
  if (vuelo && nuevo) despega(vuelo);
  // (el recuerdo tapa la pantalla entera: el fondo se queda como estaba, y al volver a la pregunta no tiene que reaparecer)
  document.body.dataset.ronda = ['inicio', 'sala', 'cierre'].includes(v.fase) ? '' : v.fase === 'recuerdo' ? document.body.dataset.ronda : v.parte === 'kahoot' || q?.desempate ? 'rapida' : 'escalera';
  document.body.classList.toggle('calma', !!v.calma);
  document.body.dataset.fase = v.fase; // los fondos ilustrados de cada pantalla (style.css, #fondo .f-inicio…)
  document.body.dataset.final = enQ && v.parte === 'millonario' && !q.desempate && q.n === 10 ? 'si' : '';
  // El foco: se cierra sobre el nombre de quien concursa y sobre la respuesta definitiva
  const foco = v.fase === 'presenta' ? $('.presenta .enorme') : v.fase === 'definitiva' && !q?.desempate ? $('.mill .op.elegida') : null;
  const kc = [v.fase, q?.id, q?.eleccion, v.m?.i].join('|'); if (nuevo || kc !== ultimoCerco) { ultimoCerco = kc; cerco(foco); } // medir solo si ha cambiado
  if (v.fase === 'inicio') { escena.querySelector('form.inicio')?.classList.toggle('con-anf', anfDentro()); ajustesInicio(); } // sin rehacer el formulario: lo que se está eligiendo no se pierde
  if (nuevo) encaja(); // medir solo cuando cambia lo que se ve: cada medida obliga al navegador a recolocarlo todo
  // Los contadores cambian con cada respuesta: solo cambia su texto, no la escena
  const cu = $('.cuenta'); if (cu) {
    const [n, de] = v.m?.voto?.abierto ? [v.m.voto.total, v.m.voto.de] : q ? [q.respondidos, q.participantes] : [0, 0], k = n + '/' + de;
    if (cu.dataset.k !== k) { cu.dataset.k = k; cu.title = `${n} de ${de}`; cu.innerHTML = cuenta(n, de); }
  }
  // mandos: el icono y, en lo principal, una palabra; la tecla, pequeña al lado. Los de solo icono llevan su nombre en title y aria-label
  const b = (a, i, t, k, x = '') => `<button data-orden="${a}" ${x}>${ico(i)}${t} ${k ? `<kbd>${k}</kbd>` : ''}</button>`;
  const s = (a, i, t, k, x = '', cl = '') => `<button class="solo ${cl}" data-orden="${a}" title="${t}${k ? ` (${k})` : ''}" aria-label="${t}" ${x}>${ico(i)}${k ? `<kbd>${k}</kbd>` : ''}</button>`;
  let h = '';
  if (v.fase !== 'inicio') {
    const p = `${ico(v.principal.ico)}${v.principal.texto}`;
    if (v.principal.listo) h += `<button class="oro" data-orden="avanzar">${p} <kbd>espacio</kbd></button>`; else if (v.fase !== 'cierre' && v.fase !== 'final') h += `<button disabled>${p}</button>`;
    if (v.fase === 'lectura' && !v.automatico && !v.pausa && v.paso < 4) h += v.paso === 0 ? b('una', 'unaauna', 'Una a una', 'U') : b('resto', 'ojo', 'El resto', 'R');
    // Lo que no tiene vuelta (anular, cambiar de concursante, gastar un comodín) pide dos toques, como en el móvil del anfitrión
    if (['lectura', 'abierta', 'recuerdo'].includes(v.fase)) h += v.pausa ? s('pausar', 'play', 'Continuar', 'P') : s('pausar', 'pausa', 'Pausa', 'P');
    if (['lectura', 'abierta', 'cerrada', 'resultado'].includes(v.fase)) h += b('anular', 'anular', 'Anular', 'X', 'data-confirma="1"');
    if (v.fase === 'abierta' && v.parte === 'millonario' && !q.desempate) { const c = v.m.lista[v.m.i].com; h += COMODINES.map(([k, x, i, t]) => b(k, i, x, t, c[k] && !v.m.voto?.abierto && !v.pausa ? 'data-confirma="1"' : 'disabled')).join(''); }
    if (v.fase === 'definitiva' && !v.automatico && !q.desempate) h += b('volver', 'cambiar', 'Cambiar respuesta', '');
    if (v.fase === 'presenta') h += b('sustituir', 'saltar', 'No concursa', 'N', 'data-confirma="1"');
    if (v.fase === 'recuerdo' && v.recuerdo.tipo === 'video' || ['lectura', 'abierta'].includes(v.fase) && q.repetible) h += s('repetir', 'repetir', 'Repetir', v.fase === 'lectura' ? '' : 'R');
    h += '<i class="hueco"></i>'; // lo de la partida, a un lado; lo de la tele, al otro
    if (v.fase !== 'cierre') h += s('voz', v.voz ? 'voz' : 'sinvoz', v.voz ? 'Silenciar voz' : 'Activar voz', 'V', '', v.voz ? '' : 'off')
      + s('musica', v.musica !== false ? 'sonido' : 'mudo', v.musica !== false ? 'Quitar sonido' : 'Poner sonido', 'B', '', v.musica !== false ? '' : 'off')
      + `<button class="solo" data-orden="pres" title="Móvil del anfitrión (M)" aria-label="Móvil del anfitrión">${ico('movil')}<i class="punto ${v.anf.conectado ? 'si' : ''}"></i><kbd>M</kbd></button>`;
    if (v.fase === 'sala' && v.espera) h += s('espera', esperaSi ? 'pausa' : 'play', esperaSi ? 'Pausar la canción' : 'Poner la canción', '', `aria-pressed="${esperaSi}"`);
    h += v.fase === 'sala' ? s('nueva', 'casa', 'Volver al inicio', '', v.gente.length ? 'data-confirma="1"' : '') : ['final', 'cierre'].includes(v.fase) ? b('nueva', 'casa', 'Otra partida', '', 'data-confirma="1"') : s('nueva', 'salir', 'Terminar partida', '', 'data-confirma="1"');
    h += s('pantalla', 'pantalla', 'Pantalla completa', 'F');
  }
  pon(mandos, h);
  // tapas
  let c = '';
  // Tras recargar la página, el navegador pide un clic antes de dejar sonar nada: un aviso pequeño en una esquina, sin tapar la partida
  // (en pausa, la pausa manda: si no, tras recargar la tele en pausa solo se vería el aviso pequeño y no la pausa)
  const chica = v.fase !== 'inicio' && !v.pausa && !navigator.userActivation?.hasBeenActive;
  if (chica) c = `<button class="oro" data-orden="seguir">${ico('play')} Continuar la partida</button>`;
  else if (verPres) c = `<h1 class="titulo grande">${ico('movil')} Anfitrión</h1><img src="/qr?pres&c=${v.anf.codigo}&w=${encodeURIComponent(v.web)}" alt="Código QR del anfitrión"><p class="estado"><i class="punto ${v.anf.conectado ? 'si' : ''}"></i>${v.anf.conectado ? 'Conectado' : 'Solo quien lleve la partida'}</p>${mismaWifi()}<button class="oro" data-orden="pres">${ico('x')} Ocultar <kbd>M</kbd></button>`;
  else if (v.pausa) c = `<h1 class="titulo enorme">${ico('pausa')} Pausa</h1><button class="oro" data-orden="pausar">${ico('play')} Continuar <kbd>P</kbd></button>${volver()}`;
  pon(tapa, c); tapa.hidden = !c; tapa.classList.toggle('chica', chica);
}
// Reduce la letra lo justo para que todo quepa en la pantalla
// Una pregunta se encaja al salir y otra vez cuando llegan sus respuestas, y ya no cambia: ni al acabar el tiempo («¡Tiempo!»
// entra creciendo) ni al descubrir la buena, que no tienen por qué mover la letra. Lo fuerzan un cambio de tamaño de la
// ventana o de un medio que acaba de cargar
let encajada = '';
function encaja(forzar) {
  const q = v.q, k = q && ['lectura', 'abierta', 'cerrada', 'definitiva', 'resultado'].includes(v.fase) ? `${v.codigo}|${q.id}|${q.opciones ? 1 : 0}|${v.m?.voto?.pct ? 1 : 0}|${v.parte === 'millonario' && !q.desempate ? [v.fase === 'resultado' && q.comentario ? 1 : 0, v.m?.voto?.abierto ? 1 : 0, v.m?.ayuda ? 1 : 0].join('') : ''}` : ''; // en la escalera, lo que sale bajo las respuestas (el comentario, el reloj del voto, la ayuda) también tiene que caber
  if (forzar !== true && k && k === encajada) return;
  encajada = k;
  escena.style.fontSize = '';
  for (let k = 97; k >= 55 && escena.scrollHeight > escena.clientHeight + 1; k -= 3) escena.style.fontSize = k + '%';
}
addEventListener('resize', () => encaja(true)); addEventListener('load', e => e.target.closest?.('.escena') && encaja(true), true); document.fonts.ready.then(() => encaja(true));
function ajustesInicio() {
  const f = $('form'); if (!f) return; const d = new FormData(f);
  // La línea que resume los ajustes: lo elegido en cada uno, tal como se lee en su botón
  const elegido = n => f.querySelector(`[data-de=${n}] input:checked + span`)?.textContent.replace(/ \(\d+\)$/, '');
  const premio = String(d.get('premio') || '').trim();
  // El Kahoot de la familia es siempre de 15 (server/game.js, KAHOOT_FAMILIAR): cuántas preguntas, solo se elige con las generales
  const fam = d.get('banco') === 'familiar', solo = d.get('formato') === 'millonario';
  const fc = f.querySelector('[data-de=cuantas]'); if (fc) fc.hidden = solo || fam;
  const cuantas = !solo && (fam || d.get('cuantas')) ? `Kahoot de ${fam ? 15 : d.get('cuantas')}` : '';
  $('.ajustes .resumen').innerHTML = [elegido('formato'), cuantas, elegido('banco')].filter(Boolean).map(esc).concat(premio ? [ico('regalo') + ' ' + esc(premio)] : []).join(' · ');
}
let ultimoTic = 0;
function reloj() {
  const r = $('.reloj');
  if (r && v.restante != null) {
    const ms = Math.max(0, v.restante - (v.pausa ? 0 : performance.now() - llega));
    const seg = Math.ceil(ms / 1000);
    if (r.textContent !== String(seg)) r.textContent = seg; r.classList.toggle('fin', ms <= 5000); $('.barra').classList.toggle('fin', ms <= 5000); $('.barra i').style.transform = `scaleX(${ms / v.limite})`;
    if (seg !== ultimoTic && seg <= 5 && seg > 0 && !v.pausa) sonido.tic(seg <= 3);
    ultimoTic = seg;
  }
  requestAnimationFrame(reloj);
}
reloj();

// ---------- controles ----------
function haz(a) {
  if (['c50', 'publico', 'ayuda'].includes(a)) return orden('comodin', { cual: a });
  if (a === 'pres') { verPres = !verPres; return pinta(); }
  if ((a === 'una' || a === 'resto' || a === 'avanzar') && cubriendo) return; // mientras la cortinilla tapa, un segundo espacio no se salta la lectura
  if (a === 'una' || a === 'resto') return orden('respuestas', { cual: a === 'una' ? 'una' : 'todas' });
  if (a === 'avanzar') return orden('avanzar', { fase: v.fase, paso: v.paso, pausa: v.pausa, rec: v.recuerdo?.i });
  if (a === 'pantalla') return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (a === 'nueva') return manda({ t: 'nueva' });
  if (a === 'espera') { esperaSi = !esperaSi; try { localStorage.setItem('family-quiz-espera', esperaSi ? 'si' : 'no'); } catch {} ambiente(); return pinta(); }
  if (a === 'seguir') { clave = ''; novedad(); medios.reanudar(); return pinta(); }
  orden(a);
}
document.addEventListener('submit', e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const banco = v.bancos.familiar ? d.banco : 'general'; manda({ t: 'crear', ...d, bancoK: banco, bancoM: banco }); // la noche entera, de una sola batería de preguntas
  try { localStorage.setItem(AJUSTES, JSON.stringify(d)); } catch {}
  navigator.wakeLock?.request('screen').catch(() => {});
});
document.addEventListener('change', e => { if (e.target.name === 'appVoz') return manda({ t: 'ajuste', modo: e.target.checked ? 'voz' : 'persona' }); ajustesInicio(); }); document.addEventListener('input', ajustesInicio);
document.addEventListener('click', e => {
  const o = e.target.closest('[data-marca]'); if (o) return orden('marcar', { op: +o.dataset.marca });
  if (e.target.closest('[data-recupera]')) return manda({ t: 'recuperar' });
  const b = e.target.closest('button'); if (!b) return;
  if ('cierra' in b.dataset) b.closest('details').open = false;

  if (b.dataset.orden && confirmar(b)) { b.blur(); haz(b.dataset.orden); }
  if (b.dataset.gente) { if (v.parte === 'millonario') orden('elegir', { id: b.dataset.gente }); else avisar('Mayúsculas + clic: liberar el nombre'); if (e.shiftKey) orden('expulsar', { id: b.dataset.gente }); }
});
// Los mandos de la tele se apartan solos: aparecen al mover el ratón o pulsar una tecla, y se van a los pocos segundos
let tReposo;
function despierta() {
  document.body.classList.remove('reposo'); clearTimeout(tReposo);
  tReposo = setTimeout(() => { if (!mandos.matches(':hover') && v.fase !== 'inicio') document.body.classList.add('reposo'); else despierta(); }, 3500);
}
for (const ev of ['mousemove', 'keydown', 'pointerdown']) addEventListener(ev, despierta, { passive: true });
despierta();
document.addEventListener('keydown', e => {
  if (v.fase === 'inicio' && e.key.toLowerCase() === 'b' && !e.repeat && !e.target.matches?.('input')) { e.preventDefault(); return haz('espera'); }
  if (v.fase === 'inicio' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return;
  const a = { ' ': 'avanzar', Enter: 'avanzar', p: 'pausar', v: 'voz', x: 'anular', 1: 'c50', 2: 'publico', 3: 'ayuda', n: 'sustituir', u: 'una', r: v.fase === 'lectura' ? 'resto' : 'repetir', m: 'pres', f: 'pantalla', b: 'musica' }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!a) return; e.preventDefault();
  // Lo que no tiene vuelta pide pulsar la tecla dos veces
  const dos = { anular: 'anular la pregunta', sustituir: 'cambiar de concursante', c50: 'usar el 50 %', publico: 'preguntar al público', ayuda: 'pedir ayuda' }[a];
  if (dos && !(teclaAntes.a === a && performance.now() - teclaAntes.t < 3000)) { teclaAntes = { a, t: performance.now() }; return avisar(`Pulsa ${e.key.toUpperCase()} otra vez para ${dos}`); }
  teclaAntes = { a: '', t: 0 };
  if (!tapa.hidden && !v.pausa && a === 'avanzar') haz(verPres ? 'pres' : 'seguir'); else haz(a);
});

// ---------- nieve en la sala de espera ----------
const cv = $('#nieve'), g = cv.getContext('2d');
// Confeti para quien gana: sale de abajo, sube y cae
let confetis = [];
function confeti() {
  if (esQuieto()) return;
  const colores = ['#f2c14e', '#ffe3a0', '#c93345', '#2566d8', '#1c8453', '#f4f6ff'];
  for (let i = 0; i < 220; i++) {
    const lado = i % 2;
    confetis.push({ x: lado ? 1.02 : -.02, y: .9, vx: (lado ? -1 : 1) * (.004 + Math.random() * .012), vy: -.012 - Math.random() * .016,
      giro: Math.random() * 6, vg: (Math.random() - .5) * .3, t: 5 + Math.random() * 7, color: colores[i % colores.length] });
  }
}
// ---------- nieve ----------
// Copos a distintas distancias: los lejanos, pequeños, tenues y lentos; los cercanos, grandes y rápidos; y unos pocos muy cerca,
// desenfocados. Los mece un viento que cambia despacio y a ráfagas, más a los cercanos. Todo va por tiempo, no por fotograma.
function sprite(tam, duro) {
  const c = document.createElement('canvas'); c.width = c.height = tam; const x = c.getContext('2d'), r = tam / 2;
  const gr = x.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(duro, '#ffffffd0'); gr.addColorStop(1, '#ffffff00');
  x.fillStyle = gr; x.fillRect(0, 0, tam, tam); return c;
}
const nitido = sprite(32, .35), suave = sprite(64, .05);
let copos = [], nieveVis = 0, ultimo = performance.now(), reloj0 = 0;
function copo(arriba) {
  const z = Math.random(), cerca = Math.random() < .045; // profundidad: 0 lejos, 1 cerca
  return { x: Math.random() * cv.width, y: arriba ? -30 : Math.random() * cv.height, z: cerca ? 1.6 + Math.random() * .8 : z,
    fase: Math.random() * 6.3, meneo: .6 + Math.random() * 1.2, giro: .3 + Math.random() * .7 };
}
function poblar() {
  const n = Math.round(cv.width * cv.height / 7500);
  while (copos.length < n) copos.push(copo(false)); copos.length = n;
}
// El viento: varias ondas lentas sumadas, y de vez en cuando una ráfaga
const viento = t => 14 * Math.sin(t * .11) + 9 * Math.sin(t * .27 + 1.3) + 22 * Math.max(0, Math.sin(t * .07 + 4)) ** 6;
(function nieva(ahora) {
  const dt = Math.min(.05, ((ahora ?? performance.now()) - ultimo) / 1000); ultimo = ahora ?? performance.now(); reloj0 += dt;
  if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; poblar(); }
  if (!copos.length) poblar();
  // La nieve entra y sale poco a poco: en el inicio, la sala, el final y el cierre
  const si = ['inicio', 'sala', 'cierre', 'final'].includes(v.fase);
  nieveVis = Math.max(0, Math.min(1, nieveVis + (si ? dt / 1.5 : -dt / .8)));
  // Sin nieve ni confeti, el lienzo se esconde: una capa a pantalla completa menos que pintar en cada fotograma
  if (!nieveVis && !confetis.length) { if (!cv.hidden) { g.clearRect(0, 0, cv.width, cv.height); cv.hidden = true; } return requestAnimationFrame(nieva); }
  cv.hidden = false;
  g.clearRect(0, 0, cv.width, cv.height);
  if (nieveVis > 0) {
    const w = viento(reloj0), esc = cv.height / 900;
    for (const c of copos) {
      const z = c.z, tam = (z > 1.5 ? 14 + (z - 1.5) * 18 : 1.2 + z * z * 4.2) * esc;
      if (!esQuieto()) {
        c.fase += dt * c.meneo;
        c.y += (18 + z * 52) * esc * dt * (z > 1.5 ? 1.3 : 1);
        c.x += (w * (.25 + z * .75) + Math.sin(c.fase) * 10 * c.giro * (.4 + z)) * esc * dt;
        if (c.y > cv.height + tam) Object.assign(c, copo(true), { y: -tam });
        if (c.x > cv.width + tam) c.x -= cv.width + tam * 2; else if (c.x < -tam) c.x += cv.width + tam * 2;
      }
      g.globalAlpha = nieveVis * (z > 1.5 ? .22 : .28 + z * .6);
      g.drawImage(z > 1.5 ? suave : nitido, c.x - tam, c.y - tam, tam * 2, tam * 2);
    }
    g.globalAlpha = 1;
  }
  for (const c of confetis) {
    const k = dt * 60; // el confeti se pensó a 60 fotogramas por segundo
    c.vy += .00035 * k; c.x += c.vx * k; c.y += c.vy * k; c.vx *= .985 ** k; c.giro += c.vg * k;
    g.save(); g.translate(c.x * cv.width, c.y * cv.height); g.rotate(c.giro); g.scale(1, Math.cos(c.giro * 1.7));
    g.fillStyle = c.color; g.fillRect(-c.t, -c.t / 2, c.t * 2, c.t); g.restore();
  }
  confetis = confetis.filter(c => c.y < 1.1);
  requestAnimationFrame(nieva);
})();
// Los dos paneles del inicio (la partida y el anfitrión) no se abren a la vez: abrir uno cierra el otro
document.addEventListener('toggle', e => { const d = e.target; if (d.open && d.matches?.('.app, .ajustes')) for (const o of document.querySelectorAll('details.app, details.ajustes')) if (o !== d) o.open = false; }, true);
