import { $, esc, LETRAS, pon, avisar, conectar, confirmar, aciertos, yLista } from './common.js';
import { ico } from './icons.js';

const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guarda = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch {} };
let sesion = lee('family-quiz') || {}, codigo = new URLSearchParams(location.search).get('s') || sesion.codigo || '', v = { rol: 'nada' }, llega = 0, invitado = false;
if (sesion.codigo !== codigo) sesion = {};
const cab = $('.cab'), cuerpo = $('.cuerpo'), pie = $('footer');
// Sin conexión: una píldora arriba mientras dure (style.css, .sinconexion); lo demás se queda apagado detrás
document.body.insertAdjacentHTML('beforeend', `<div class="sinconexion" role="status">${ico('sinred')}Reconectando…</div>`);
const hola = () => ({ t: 'hola', codigo, token: sesion.token });
const manda = conectar(hola, m => {
  if (m.t === 'aviso') return avisar(m.texto);
  if (m.t === 'token') { sesion = { codigo: m.codigo, token: m.token }; codigo = m.codigo; guarda('family-quiz', sesion); return history.replaceState(null, '', '?s=' + m.codigo); } // al recargar, vuelve a esta partida
  if (m.t === 'estado') { v = m.v; llega = performance.now(); pinta(); }
}, c => document.body.classList.toggle('corte', c));

// Piezas: un icono grande para las pantallas de espera, una línea con icono, y la respuesta buena con su color
const emblema = (i, cls = '') => `<div class="emblema ${cls}">${ico(i)}</div>`;
const nota = (i, t) => `<p class="sub nota">${ico(i)}<span>${t}</span></p>`;
const MIRA = `${emblema('tele')}<p class="titulo big">Mira la tele</p>`;
const empatados = () => yLista(v.m?.empatados.map(esc) || []);
const sigue = () => nota('espera', 'Juegas en la siguiente');
const desempate = () => nota('personas', 'Pregunta rápida: ' + empatados());
const era = q => `<div class="op op${q.correcta} era"><b>${LETRAS[q.correcta]}</b><span>${esc(q.opciones[q.correcta])}</span>${ico('check')}</div>`;
// En la lectura con anfitrión, solo las respuestas que ya ha mostrado en la tele
const visibles = () => v.fase === 'lectura' && !v.automatico ? v.paso : 4;
const ops = (activas, marca, extra = () => '') => `<div class="ops">${v.q.opciones.map((o, i) => i >= visibles() ? '' : `<button class="op op${i} ${v.q.quitadas.includes(i) ? 'quitada' : ''} ${marca === i ? 'elegida' : ''} ${extra(i)}" data-op="${i}" ${activas && !v.q.quitadas.includes(i) ? '' : 'disabled style="opacity:' + (marca === i ? 1 : v.q.quitadas.includes(i) ? .16 : .6) + '"'}><b>${LETRAS[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
const COMODINES = [['c50', 'mitad', '50 %'], ['publico', 'publico', 'Público'], ['ayuda', 'llamada', 'Ayuda']];

function jugador() {
  const y = v.yo, q = v.q, txt = q ? `<p class="txt">${esc(q.texto)}</p>` : '';
  if (v.pausa) return `${emblema('pausa')}<p class="titulo big">Pausa</p>`;
  if (v.fase === 'cierre' && y.gana) return '<p class="titulo big">Por una vez, el móvil nos ha acercado en lugar de alejarnos</p>';
  if (v.fase === 'final' || v.fase === 'cierre') return `${emblema('trofeo')}<p class="titulo big">${y.gana ? '¡Has ganado!' : v.ganador ? 'Gana ' + esc(v.ganador) : 'Fin de la partida'}</p>${y.gana && v.premio ? nota('regalo', esc(v.premio)) : ''}${y.frase ? `<p class="txt">${esc(y.frase)}</p>` : ''}`;
  // El puesto llega al móvil cuando la tele ha terminado de descubrir el podio
  if (v.fase === 'finKahoot' && y.puesto == null) return MIRA;
  if (v.fase === 'finKahoot') return `${emblema('trofeo')}<p class="titulo big">Puesto ${y.puesto} de ${y.de}</p>${nota('estrella', y.puntos + ' puntos')}${y.frase ? `<p class="txt">${esc(y.frase)}</p>` : ''}`;
  if (v.fase === 'presenta') return y.concursa ? `${emblema('estrella')}<p class="titulo big">Te toca concursar</p>` : `<p class="titulo big">Concursa ${esc(v.m.lista[v.m.i].nombre)}</p>${nota('movil', 'Ten el móvil a mano')}`;
  if (v.fase === 'finTurno') return `<p class="titulo big">${esc(v.m.lista[v.m.i].nombre)}: ${aciertos(v.m.lista[v.m.i].final)}</p>`;
  if (v.fase === 'empate') return `<p class="titulo big">Empate</p>${v.m.empatados.includes(y.nombre) ? nota('reloj', 'Juegas tú: gana el primero que acierte') : desempate()}`;
  if (v.fase === 'sala') return `${emblema('check', 'bien')}<p class="titulo big">Ya estás dentro</p>${nota('tele', 'Mira la tele')}<button class="enlace" data-salir>No soy ${esc(y.nombre)}</button>`;
  if (!q || v.fase === 'recuerdo') return MIRA;
  const kahoot = q.limite;
  if (v.fase === 'lectura') return `${txt}${q.opciones ? ops(false) : ''}${kahoot && y.juega === false ? (q.desempate ? desempate() : sigue()) : v.voz || q.lleva === 'audio' ? nota('sonido', 'Escucha') : nota('tele', q.lleva === 'zoom' || q.lleva === 'imagen' ? 'Mira la foto en la tele' : q.lleva === 'video' ? 'Mira el vídeo en la tele' : 'Mira la tele')}`;
  if (kahoot) {
    if (v.fase === 'resultado') {
      if (q.desempate) return `${emblema('trofeo')}<p class="titulo big">${y.gana ? '¡Has ganado!' : v.ganador ? 'Gana ' + esc(v.ganador) : 'Nadie ha acertado'}</p>`;
      if (!y.delta) return sigue();
      const b = y.delta.bien;
      return `<p class="titulo big ${b ? 'bien' : 'mal'}">${ico(b ? 'check' : 'x')}${b ? '¡Bien!' : y.respuesta === null ? 'Sin respuesta' : 'No era esa'}</p>${b ? `<p class="pulso">+${y.delta.pts}</p>` : era(q)}`; // sin puesto: quién va ganando se descubre en el podio
    }
    if (v.fase === 'cerrada') return y.juega ? `<p class="titulo big">${ico('reloj')}¡Tiempo!</p>${y.respuesta !== null ? ops(false, y.respuesta) : nota('x', 'Sin respuesta')}` : sigue();
    if (y.respuesta !== null) return `<p class="titulo big">${ico('enviado')}Enviada</p>${ops(false, y.respuesta)}<p class="reloj mini"></p>`;
    return y.juega ? txt + ops(true) + '<p class="reloj mini"></p>' : q.desempate ? desempate() : sigue();
  }
  // Millonario
  const t = v.m.lista[v.m.i];
  if (v.fase === 'resultado') return `<p class="titulo big ${q.bien ? 'bien' : 'mal'}">${ico(q.bien ? 'check' : 'x')}${y.concursa ? '' : esc(t.nombre) + ': '}${q.bien ? '¡Correcto!' : 'No era esa'}</p>${era(q)}`;
  if (v.fase === 'definitiva') return `<p class="titulo big">${ico('candado')}Respuesta definitiva</p>${y.concursa ? '' : nota('persona', esc(t.nombre))}${ops(false, q.eleccion)}`;
  if (y.concursa) {
    if (v.ayudantes) return `<p class="txt">¿Quién te ayuda?</p><div class="nombres">${v.ayudantes.map(a => `<button data-ayudante="${a.id}">${ico('llamada')}${esc(a.nombre)}</button>`).join('')}</div>`;
    // Sin lista de ayudantes y sin nadie elegido: no hay nadie conectado que pueda ayudar
    const a = v.m.ayuda, n = v.m.voto?.abierto ? nota('publico', 'El público está votando') : a && !a.de ? nota('llamada', 'Nadie disponible para ayudar') : a && a.opinion === null ? nota('llamada', `${esc(a.de)} está pensando`) : a ? nota('llamada', `${esc(a.de)} cree que es la <b>${LETRAS[a.opinion]}</b>`) : y.mando ? '' : nota('voz', 'Toca una y dila en voz alta');
    return txt + ops(!v.m.voto?.abierto, q.eleccion) + n;
  }
  if (v.m.ayuda?.de === y.nombre && v.m.ayuda.opinion !== null) return `<p class="titulo big">${ico('enviado')}Enviada</p>${txt}${ops(false, v.m.ayuda.opinion)}`;
  if (y.ayuda) return `${nota('llamada', esc(t.nombre) + ' te pide ayuda')}${txt}${ops(true)}`;
  if (y.vota) return y.voto === null ? `${nota('publico', 'Vota para ayudar a ' + esc(t.nombre))}${txt}${ops(true)}<p class="reloj mini"></p>` : `${emblema('enviado')}<p class="titulo big">Voto enviado</p>`;
  return `${txt}${ops(false)}${nota('persona', 'Responde ' + esc(t.nombre))}`;
}
function pieJugador() {
  if (!v.yo.mando || v.fase !== 'abierta' || v.pausa || v.m.voto?.abierto || v.ayudantes) return '';
  const c = v.m.lista[v.m.i].com;
  return `<button class="oro" data-accion="definitiva" ${v.q.eleccion === null ? 'disabled' : ''}>${ico('candado')}Respuesta definitiva</button><div class="fila">${COMODINES.map(([k, i, x]) => `<button data-comodin="${k}" ${c[k] ? 'data-confirma="1"' : 'disabled'}>${ico(i)}<span>${x}</span></button>`).join('')}</div>`;
}
// Sin partida, el anfitrión la crea desde aquí; lo que elige se recuerda para la siguiente. Cuántas preguntas tiene el Kahoot solo se
// elige con las generales: el de la familia es siempre de 15 (server/game.js, KAHOOT_FAMILIAR)
let np = { formato: 'noche', banco: 'familiar', premio: '', cuantas: '20', ...lee('family-quiz-nueva') };
const elige = (k, l, act) => `<div class="fila">${l.map(([x, i, t]) => `<button ${k}="${x}" class="${act === x ? 'si' : ''}" aria-pressed="${act === x}">${ico(i)}<span>${t}</span></button>`).join('')}</div>`;
function nueva() {
  return `<p class="titulo big">Nueva partida</p>
    <p class="etq">Formato</p>${elige(`data-np="formato" data-val`, [['noche', 'estrella', 'Noche completa'], ['kahoot', 'reloj', 'Solo Kahoot'], ['millonario', 'trofeo', 'Solo Millonario']], np.formato)}
    ${np.formato !== 'millonario' && (!v.bancos.familiar || np.banco === 'general') ? `<p class="etq">Preguntas del Kahoot</p>${elige(`data-np="cuantas" data-val`, [['10', 'reloj', '10'], ['15', 'reloj', '15'], ['20', 'reloj', '20']], String(np.cuantas))}` : ''}
    ${v.bancos.familiar ? `<p class="etq">Preguntas</p>${elige(`data-np="banco" data-val`, [['familiar', 'casa', `De la familia <small>${v.bancos.familiar}</small>`], ['general', 'tele', `De los 60 a los 2010 <small>${v.bancos.general}</small>`]], np.banco)}` : ''}
    <label class="campo">${ico('regalo')}<input id="premio" maxlength="80" autocomplete="off" placeholder="Premio" aria-label="Premio" value="${esc(np.premio)}"></label>`;
}
function pieNueva() {
  return `<button class="oro" data-hacer="crear">${ico('play')}Crear la sala</button>${v.recuperable ? `<button class="enlace" data-hacer="recuperar">${ico('deshacer')}Recuperar la última partida</button>` : ''}`;
  // Quién lleva la partida no se elige aquí: con el móvil en la mano, es el anfitrión. La voz que lee se enciende en la partida, en «Más»
}
// El anfitrión: lleva la partida entera desde su móvil, con todo lo que se puede hacer desde el PC
const lista = n => `<ol class="lista">${v.ranking.slice(0, n).map(r => `<li><span>${esc(r.nombre)}</span><b>${r.puntos}</b></li>`).join('')}</ol>`;
// Cuántos van de cuántos: una barra y la cuenta; llena, en verde
const progreso = (i, n, de) => `<div class="progreso ${de && n >= de ? 'lleno' : ''}">${ico(i)}<div class="tira" role="progressbar" aria-valuemin="0" aria-valuemax="${de}" aria-valuenow="${n}"><i style="width:${de ? Math.min(100, Math.round(100 * n / de)) : 0}%"></i></div><b>${n}/${de}</b></div>`;
const TITULO = { presenta: 'persona', finTurno: 'estrella', empate: 'personas', final: 'trofeo', cierre: 'estrella', recuerdo: 'foto' };
const recuerdoTxt = () => { const r = v.rec; return !r ? 'Recuerdo' : (r.video ? 'Vídeo' : 'Foto') + (r.n > 1 ? ` ${r.i + 1} de ${r.n}` : ''); };
function anfitrion() {
  const q = v.q;
  if (v.pausa) return `${emblema('pausa')}<p class="titulo big">Pausa</p>${nota('movil', 'Quien haya cerrado el juego puede volver con el QR de la tele')}`;
  if (v.fase === 'sala') {
    const mil = v.parte === 'millonario';
    return `<p class="titulo big">${ico('personas')}${v.gente.length}</p>${mil
      ? `<p class="sub">Toca quién concursa</p><div class="nombres">${v.gente.map(g => `<button data-elegir="${g.id}" class="${g.elegido ? 'si' : ''}" aria-pressed="${!!g.elegido}">${ico(g.elegido ? 'check' : 'persona')}${esc(g.nombre)}</button>`).join('')}</div>`
      : `<div class="chips">${v.gente.map(g => `<span class="chip"><i class="punto ${g.conectado ? 'si' : ''}"></i>${esc(g.nombre)}</span>`).join('')}</div>`}`;
  }
  if (q && v.fase !== 'recuerdo' && v.fase !== 'finTurno') {
    const vis = visibles(), voto = v.m?.voto, ayuda = v.m?.ayuda;
    // Cuántos han elegido cada una (la rápida) o el porcentaje del público (el comodín), como barra de fondo de cada respuesta
    const total = q.reparto ? q.reparto.reduce((a, b) => a + b, 0) : 0;
    const dato = i => q.reparto ? [q.reparto[i], total ? Math.round(100 * q.reparto[i] / total) : 0] : voto?.pct ? [voto.pct[i] + '%', voto.pct[i]] : null;
    // Todas las respuestas a la vista para leerlas; las que aún no están en la tele, más tenues
    const marcar = v.fase === 'abierta' && v.m && !q.limite && !voto?.abierto; // en la escalera, por si el móvil de quien concursa falla
    const linea = (o, i) => `<b class="l op${i}">${LETRAS[i]}</b><span>${esc(o)}</span>${q.pista === i ? '<i class="pista" aria-hidden="true"></i>' : ''}${q.correcta === i ? ico('check') : ''}${q.eleccion === i && q.correcta === undefined ? ico('persona') : ''}${dato(i) ? `<small>${dato(i)[0]}</small>` : ''}`;
    const li = (o, i) => `<li class="${q.correcta === i ? 'ok' : ''} ${q.quitadas.includes(i) ? 'no' : ''} ${i >= vis ? 'pend' : ''} ${q.eleccion === i ? 'marcada' : ''}" ${dato(i) ? `style="--p:${dato(i)[1]}%"` : ''}>${marcar && !q.quitadas.includes(i) ? `<button data-marca="${i}">${linea(o, i)}</button>` : linea(o, i)}</li>`;
    const extra = voto?.abierto ? progreso('publico', voto.total, voto.de)
      : ayuda ? nota('llamada', ayuda.opinion !== null ? `${esc(ayuda.de)} cree que es la <b>${LETRAS[ayuda.opinion]}</b>` : ayuda.de ? `${esc(ayuda.de)} está pensando` : v.ayudantes ? 'Eligiendo quién ayuda' : 'Nadie disponible para ayudar') : '';
    // Qué lleva la pregunta, para que el anfitrión sepa qué está pasando en la tele (sin los archivos, que solo van a la tele)
    const lleva = { imagen: ['foto', 'Con foto'], zoom: ['foto', 'Foto con zoom: se aleja al descubrir la buena'], video: ['play', 'Con vídeo'], audio: ['nota', 'Con canción'] }[q.lleva];
    return `<div class="leer">${lleva ? `<p class="lleva">${ico(lleva[0])}${lleva[1]}</p>` : ''}<p><b>${esc(q.texto)}</b></p>${q.opciones ? `<ol>${q.opciones.map(li).join('')}</ol>${marcar ? '<p class="sub chico">Marca la que diga</p>' : ''}` : ''}${q.comentario ? `<p>${esc(q.comentario)}</p>` : ''}</div>
      ${v.ayudantes ? `<p class="sub">¿Quién ayuda?</p><div class="nombres">${v.ayudantes.map(a => `<button data-orden="ayudante" data-id="${a.id}">${ico('llamada')}${esc(a.nombre)}</button>`).join('')}</div>` : ''}
      ${v.fase === 'abierta' && (q.limite || voto?.abierto) ? `<div class="enmarcha"><p class="pulso reloj"></p>${q.limite ? progreso('enviado', q.respondidos, q.participantes) : ''}</div>` : ''}${v.fase === 'cerrada' ? nota('reloj', '¡Tiempo!') : ''}${v.ranking && v.fase === 'resultado' ? lista(3) : ''}${extra}${v.automatico && v.fase === 'lectura' ? nota('voz', 'La voz en off está leyendo') : ''}`;
  }
  if (v.fase === 'finKahoot' && v.ranking) return `<p class="titulo big">${ico('trofeo')}Clasificación</p>${lista(20)}`;
  const t = v.m?.lista[v.m.i];
  const x = { presenta: 'Turno de ' + esc(t?.nombre), finTurno: `${esc(t?.nombre)}: ${aciertos(t?.final)}`, empate: 'Empate', final: v.ganador ? 'Gana ' + esc(v.ganador) : 'Fin de la partida', cierre: 'Gracias por llevar la partida', recuerdo: recuerdoTxt() }[v.fase] || '';
  return `${TITULO[v.fase] ? emblema(TITULO[v.fase]) : ''}<p class="titulo big">${x}</p>`;
}
// Abajo: la pausa y el botón principal; debajo, lo que toca en este momento; y plegado en «Más», lo que se usa poco
function pieAnfitrion() {
  const b = (a, i, t, x = '') => `<button data-orden="${a}" ${x}>${ico(i)}<span>${t}</span></button>`, t = v.m?.lista[v.m.i], mil = v.fase === 'abierta' && t && !v.q.desempate && !v.pausa, abierto = !!v.m?.voto?.abierto;
  let ahora = '';
  if (v.fase === 'lectura' && !v.automatico && !v.pausa && v.paso < 4) ahora += b('respuestas', 'unaauna', 'Una a una', 'data-cual="una"');
  if (mil) ahora += COMODINES.map(([k, i, x]) => b('comodin', i, x, `data-cual="${k}" ${t.com[k] && !abierto ? 'data-confirma="1"' : 'disabled'}`)).join('');
  if (v.fase === 'definitiva' && !v.automatico && !v.q.desempate) ahora += b('volver', 'cambiar', 'Cambiar respuesta');
  if (v.fase === 'recuerdo' && v.rec?.video || ['lectura', 'abierta'].includes(v.fase) && v.q?.repetible && !v.pausa) ahora += b('repetir', 'repetir', v.fase === 'recuerdo' ? 'Repetir' : v.q.lleva === 'video' ? 'Repetir vídeo' : 'Repetir canción');
  if (v.fase === 'presenta') ahora += b('sustituir', 'saltar', 'No concursa', 'data-confirma="1"');
  const fin = ['final', 'cierre'].includes(v.fase);
  // En pausa, el principal ya dice «Continuar» y hace lo mismo: el botón de pausa sobra
  // Durante la partida, cada botón en su sitio: lo que no toca deja su hueco, y nada se mueve de un momento a otro
  const juego = enJuego();
  const pausa = ['lectura', 'abierta', 'recuerdo'].includes(v.fase) && !v.pausa ? `<button class="cuadro" data-orden="pausar" aria-label="Pausa" title="Pausa">${ico('pausa')}</button>` : juego ? '<i class="cuadro hueco"></i>' : '';
  // Con la frase final ya no queda nada que avanzar: el botón grande es el de otra partida, en vez de un «Fin» apagado
  const principal = v.fase === 'cierre' ? `<button class="oro" data-orden="nueva" data-confirma="1">${ico('casa')}Otra partida</button>`
    : `<button class="oro" data-orden="avanzar" ${v.principal.listo ? '' : 'disabled'}>${ico(v.principal.ico)}${v.principal.texto}</button>`;
  // «Más», por apartados: lo que cambia en la tele, lo de este móvil, lo que corta la partida (en rojo y con dos toques) y quién
  // está dentro. Cada ajuste es un interruptor que dice para qué sirve y si está puesto, no un botón que hay que adivinar
  const sw = (x, si, i, t, d) => `<button class="interr ${si ? 'si' : ''}" ${x} role="switch" aria-checked="${si}"><span class="ico-aj">${ico(i)}</span><span><b>${t}</b><small>${d}</small></span><i class="llave" aria-hidden="true"></i></button>`;
  const tele = sw('data-orden="voz"', v.voz, v.voz ? 'voz' : 'sinvoz', 'Voz en off', 'La tele lee las preguntas')
    + sw('data-orden="musica"', v.musica, v.musica ? 'sonido' : 'mudo', 'Sonido', 'Música y efectos')
    + sw('data-orden="calma"', v.calma, 'calma', 'Calma', 'Sin movimientos rápidos');
  // La pantalla completa es la de este móvil, no la de la tele: más sitio y sin la barra del navegador (un iPhone no la deja)
  const completa = document.fullscreenEnabled ? sw('data-pantalla', !!document.fullscreenElement, 'pantalla', 'Pantalla completa', 'Sin la barra del navegador') : '';
  const corta = (['lectura', 'abierta', 'cerrada', 'resultado'].includes(v.fase) ? b('anular', 'anular', 'Anular pregunta', 'data-confirma="1"') : '')
    + (fin ? '' : v.fase === 'sala' ? b('nueva', 'casa', 'Volver al inicio', 'data-confirma="1"') : b('nueva', 'salir', 'Terminar partida', 'data-confirma="1"'));
  const apartado = (i, t, x) => `<section class="aj"><p class="etq">${ico(i)}${t}</p>${x}</section>`;
  const mas = apartado('tele', 'En la tele', `<div class="interrs">${tele}</div>`)
    + (completa ? apartado('movil', 'En este móvil', `<div class="interrs">${completa}</div>`) : '')
    + (corta ? apartado('bandera', 'Partida', `<div class="rejilla peligro">${corta}</div>`) : '')
    + apartado('personas', `Jugadores · ${v.gente.length}`, v.gente.length ? `<div class="chips">${v.gente.map(g => `<button class="chip" data-orden="expulsar" data-id="${g.id}" data-confirma="1" title="Liberar a ${esc(g.nombre)}"><i class="punto ${g.conectado ? 'si' : ''}"></i>${esc(g.nombre)}</button>`).join('')}</div><p class="sub chico">Dos toques en un nombre lo liberan, para otro móvil</p>` : '<p class="sub chico">Aún no ha entrado nadie</p>');
  return `${pausa || principal ? `<div class="mando">${pausa}${principal}</div>` : ''}
    ${ahora ? `<div class="fila">${ahora}</div>` : v.fase === 'final' ? `<div class="fila">${b('nueva', 'casa', 'Otra partida', 'data-confirma="1"')}</div>` : juego ? '<div class="fila"><i class="hueco"></i></div>' : ''}
    <details class="mas"><summary>${ico('mas')}Más</summary><div class="panel">${mas}</div></details>`;
}
// Cada vez que cambia el momento, lo nuevo entra con un pequeño movimiento (style.css, .cambia); el resultado, además, vibra
let momento = '', tCambia, kMando = '', tMando = 0;
function cambia() {
  const k = [v.rol, v.fase, v.q?.id, !!v.q?.opciones, v.m?.i, v.yo?.respuesta, v.yo?.voto, v.yo?.vota, v.yo?.ayuda, v.yo?.puesto == null, v.pausa].join('|');
  if (k === momento) return; momento = k;
  cuerpo.classList.remove('cambia'); void cuerpo.offsetWidth; cuerpo.classList.add('cambia');
  clearTimeout(tCambia); tCambia = setTimeout(() => cuerpo.classList.remove('cambia'), 1200);
  const bien = v.yo?.delta ? v.yo.delta.bien : v.yo?.concursa ? v.q?.bien : null;
  if (v.rol === 'jugador' && v.fase === 'resultado' && bien != null) navigator.vibrate?.(bien ? 80 : [90, 70, 90]);
  // Te toca: votar, ayudar o concursar
  if (v.rol === 'jugador' && (v.yo?.vota && v.yo.voto === null || v.yo?.ayuda || v.fase === 'presenta' && v.yo?.concursa)) navigator.vibrate?.([200, 100, 200]);
}
// Los gestos, para llevar la partida sin mirar el móvil: valen en toda la pantalla, y el hueco entre la pregunta y los botones los recuerda.
// Hacia arriba, lo siguiente: otra respuesta mientras se leen, si no, el botón principal (en pausa, continuar); hacia abajo, la pausa. Cada gesto vibra a su
// manera, y uno que no hace nada vibra largo. No lleva nada de dos toques (anular, comodines, terminar): eso, siempre con la vista
const gestoArriba = () => v.fase === 'lectura' && !v.automatico && !v.pausa && v.paso < 4 ? { a: 'una', t: 'Respuesta ' + LETRAS[v.paso] }
  : v.principal?.listo ? { a: 'avanzar', t: v.principal.texto } : null;
const gestoAbajo = () => !v.pausa && ['lectura', 'abierta', 'recuerdo'].includes(v.fase) ? { a: 'pausar', t: 'Pausa' } : null; // en pausa, solo arriba: «Continuar» una vez, no dos
const enJuego = () => v.rol === 'pres' && !['inicio', 'sala', 'cierre'].includes(v.fase); // con el ganador también: deslizar lleva a la frase final
function gestos() {
  const fila = (f, g) => `<p class="${g ? '' : 'nada'}"><b class="flecha">${f}</b>${g ? esc(g.t) : '—'}</p>`;
  return `<div class="gestos" aria-label="Gestos: desliza en cualquier parte hacia arriba para seguir y hacia abajo para la pausa"><small>Desliza en cualquier parte</small>${fila('↑', gestoArriba())}${fila('↓', gestoAbajo())}</div>`;
}
// El gesto vale en toda la pantalla, aunque empiece encima de un botón: un dedo que se ha movido no pulsa ese botón
// «Más» abierto en la partida: alto como el hueco que queda encima de los botones, con o sin la barra del navegador, y si no
// cabe, se desliza (style.css). Se mide al abrirlo y cada vez que cambia el tamaño de la pantalla
function altoMas() {
  const p = document.querySelector('.juego details.mas[open] .panel'), pie = p?.closest('footer'); if (!p || !pie) return;
  p.style.maxHeight = Math.max(160, pie.getBoundingClientRect().top - 8 - 12) + 'px';
  const fin = () => p.classList.toggle('sigue', p.scrollTop + p.clientHeight < p.scrollHeight - 4); // abajo hay más: se difumina el borde
  fin(); p.onscroll = fin;
}
document.addEventListener('toggle', e => { if (e.target.matches?.('details.mas')) altoMas(); }, true);
addEventListener('resize', altoMas); visualViewport?.addEventListener('resize', altoMas); document.addEventListener('fullscreenchange', () => setTimeout(altoMas, 100));
let toque = null, tGesto = 0, tCierra = -1e9;
// Con «Más» abierto, lo de detrás no se toca: un toque fuera del menú solo lo cierra, sin pulsar nada ni valer como gesto
document.addEventListener('pointerdown', e => {
  const mas = document.querySelector('details.mas[open]');
  if (mas && !mas.contains(e.target)) { mas.open = false; tCierra = performance.now(); toque = null; e.preventDefault(); e.stopPropagation(); }
}, true);
document.addEventListener('pointerdown', e => { toque = document.body.classList.contains('juego') && !e.target.closest?.('details.mas') ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
document.addEventListener('pointercancel', () => { toque = null; });
document.addEventListener('click', e => { const t = performance.now(); if (t - tGesto < 500 || t - tCierra < 800) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('pointerup', e => {
  if (!toque || v.rol !== 'pres') return;
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y, dt = performance.now() - toque.t; toque = null;
  if (Math.hypot(dx, dy) > 30) tGesto = performance.now(); // ya no es un toque
  if (Math.abs(dy) < 50 || Math.abs(dy) < 1.4 * Math.abs(dx) || dt > 1200) return; // un toque o un gesto torcido: nada
  const g = dy < 0 ? gestoArriba() : gestoAbajo(), z = $('.gestos');
  // Lo mismo que el botón: tras cada cambio, un momento de espera, para que dos gestos seguidos no se salten un paso
  if (!g || performance.now() - tMando < 600) { navigator.vibrate?.(300); z?.classList.add('no'); return setTimeout(() => z?.classList.remove('no'), 400); }
  if (g.a === 'una') manda({ t: 'orden', a: 'respuestas', cual: 'una' });
  else if (g.a === 'avanzar') manda({ t: 'orden', a: 'avanzar', fase: v.fase, paso: v.paso, pausa: v.pausa, rec: v.rec?.i });
  else manda({ t: 'orden', a: 'pausar' });
  tMando = performance.now();
  navigator.vibrate?.(g.a === 'pausar' ? [70, 80, 70] : 50);
  z?.classList.add('si'); setTimeout(() => $('.gestos')?.classList.remove('si'), 400);
});
const ANFITRION = `<b>${ico('movil')}Anfitrión</b>`;
function pinta() {
  let c = '', m = '', p = '';
  document.body.dataset.rol = v.rol; // el anfitrión, pegado arriba (style.css)
  document.body.classList.toggle('juego', enJuego()); // y durante la partida, tres zonas fijas: lo que se lee, los gestos y los botones
  if (v.rol === 'jugador') { c = `<b>${ico('persona')}${esc(v.yo.nombre)}</b>${v.parte === 'kahoot' && v.fase !== 'sala' ? `<span class="pill">${ico('estrella')}${v.yo.puntos}</span>` : ''}`; m = jugador(); p = pieJugador(); }
  else if (v.rol === 'pres' && v.fase === 'inicio') { c = ANFITRION; m = nueva(); p = pieNueva(); }
  else if (v.rol === 'pres') { c = `${ANFITRION}${v.q && !v.q.desempate ? `<span class="pill" title="Pregunta ${v.q.n} de ${v.q.total}">${v.q.n}<small>/${v.q.total}</small></span>` : ''}`; m = enJuego() ? `<div class="contenido">${anfitrion()}</div>${gestos()}` : anfitrion(); p = pieAnfitrion(); }
  else if (v.rol === 'entrada') {
    m = invitado ? `<p class="titulo big">¿Cómo te llamas?</p><input id="nombre" maxlength="16" autocomplete="off" aria-label="Tu nombre"><button class="oro" data-hacer="nombre">${ico('siguiente')}Entrar</button><button class="suave" data-hacer="lista">${ico('atras')}Volver a la lista</button>`
      : `<p class="titulo big">¿Quién eres?</p>${v.invitados.length || v.personas.some(x => x.vuelve) ? nota('deshacer', 'Si ya jugabas, toca tu nombre: vuelves con tus puntos') : ''}<div class="nombres">${v.invitados.map(n => `<button class="vuelve" data-vuelve="${esc(n)}">${esc(n)}</button>`).join('')}${v.personas.map(x => `<button class="${x.vuelve ? 'vuelve' : ''}" data-persona="${esc(x.nombre)}" ${x.cogido ? 'disabled' : ''}>${x.cogido ? ico('movil') : ''}${esc(x.nombre)}</button>`).join('')}</div>${v.personas.some(x => x.cogido) ? '<p class="sub chico">¿Tu nombre está ocupado? Pide una pausa, o que el anfitrión lo libere</p>' : ''}<button class="suave" data-hacer="invitado">${ico('persona')}No estoy en la lista</button>`;
  } else if (v.rol === 'fuera') m = v.sinPartida ? `${emblema('espera')}<p class="titulo big">Aún no hay partida</p>${nota('tele', 'Cuando la tele muestre el código, escríbelo aquí')}`
    : `<p class="titulo big">Family Quiz</p>${nota('tele', 'Escribe el código de la tele')}<input id="codigo" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Código"><button class="oro" data-hacer="codigo">${ico('siguiente')}Entrar</button>`;
  pon(cab, c); pon(cuerpo, m); cambia(); reloj();
  // Un doble toque del anfitrión no se salta un paso: el principal espera un momento tras cada cambio
  const km = v.fase + '|' + v.paso + '|' + v.pausa + '|' + (v.rec?.i ?? ''); if (km !== kMando) { kMando = km; tMando = performance.now(); } // el reloj, relleno ya, sin esperar a la siguiente vuelta
  const abierto = pie.querySelector('details')?.open && pie.dataset.k === momento; pon(pie, p); pie.dataset.k = momento; if (abierto && pie.querySelector('details')) pie.querySelector('details').open = true;
  altoMas();
}
function reloj() {
  const r = $('.reloj'); if (r && v.restante != null) { const s = String(Math.ceil(Math.max(0, v.restante - (v.pausa ? 0 : performance.now() - llega)) / 1000)); if (r.textContent !== s) r.textContent = s; }
}
setInterval(reloj, 200);

const acciones = { crear: () => { guarda('family-quiz-nueva', np); const banco = v.bancos.familiar ? np.banco : 'general'; manda({ t: 'crear', ...np, bancoK: banco, bancoM: banco }); }, recuperar: () => manda({ t: 'recuperar' }), codigo: () => { codigo = $('#codigo').value.trim(); if (codigo) manda({ t: 'hola', codigo }); }, nombre: () => manda({ t: 'entrar', nombre: $('#nombre').value }), invitado: () => { invitado = true; pinta(); $('#nombre').focus(); }, lista: () => { invitado = false; pinta(); } };
document.addEventListener('fullscreenchange', () => pinta());
document.addEventListener('input', e => { if (e.target.id === 'premio') np.premio = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && acciones[e.target.id]) acciones[e.target.id](); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !confirmar(b)) return;
  const d = b.dataset, acc = (a, x = {}) => manda({ t: 'accion', a, ...x });
  if ((d.orden === 'avanzar' || d.orden === 'respuestas') && performance.now() - tMando < 600) return;
  if ('pantalla' in d) (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => avisar('Este móvil no deja poner la pantalla completa'));
  else if (d.hacer) acciones[d.hacer]();
  else if (d.persona) manda({ t: 'entrar', persona: d.persona });
  else if (d.vuelve) manda({ t: 'entrar', nombre: d.vuelve });
  else if ('salir' in d) manda({ t: 'salir' });
  else if (d.np) { np[d.np] = d.val; pinta(); }
  else if (d.marca !== undefined) manda({ t: 'orden', a: 'marcar', op: +d.marca });
  else if (d.orden === 'avanzar') manda({ t: 'orden', a: 'avanzar', fase: v.fase, paso: v.paso, pausa: v.pausa, rec: v.rec?.i }); // si ya ha cambiado, un doble toque no se salta un paso
  else if (d.op !== undefined) { navigator.vibrate?.(30); acc('responder', { op: +d.op, q: v.q.id }); }
  else if (d.ayudante) acc('ayudante', { id: d.ayudante });
  else if (d.comodin) acc('comodin', { cual: d.comodin });
  else if (d.accion) acc(d.accion);
  else if (d.elegir) manda({ t: 'orden', a: 'elegir', id: d.elegir });
  else if (d.orden === 'nueva') manda({ t: 'nueva' });
  else if (d.orden) manda({ t: 'orden', a: d.orden, id: d.id, cual: d.cual });
});
