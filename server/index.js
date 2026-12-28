import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { pipeline } from 'node:stream';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { cargarBanco, claveVoz } from './banks.js';
import { Juego } from './game.js';
import { Guardado } from './store.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRIV = process.env.DATA_DIR || path.join(RAIZ, 'data'), PUB = path.join(RAIZ, 'public'), MEDIOS = path.join(PRIV, 'media');
// Dos puertos: el de los móviles se publica en la wifi; el de la pantalla, solo en este PC (docker-compose.yml).
// Quién puede mandar en la partida y ver los datos de la familia lo decide el puerto, porque dentro de un contenedor
// la dirección de origen no lo dice: Docker puede hacer que todas las conexiones parezcan venir de su pasarela.
const PUERTO = Number(process.env.PHONE_PORT || 8090), PUERTO_PC = Number(process.env.SCREEN_PORT || 8091), HOST_PC = process.env.SCREEN_HOST || '127.0.0.1';
mkdirSync(MEDIOS, { recursive: true });
const json = (r, d) => (existsSync(r) ? JSON.parse(readFileSync(r, 'utf8')) : d);

// Dirección del PC en la wifi, para el QR. En un contenedor la da scripts/run.sh: desde dentro solo se ve la red de Docker.
function direccion() {
  if (process.env.LAN_IP) return process.env.LAN_IP;
  const c = Object.entries(os.networkInterfaces()).flatMap(([n, l]) => l.filter(x => x.family === 'IPv4' && !x.internal).map(x => ({ n, ip: x.address })))
    .filter(x => !/^(docker|br-|veth|virbr|tun|tap|wg|ppp|tailscale|zt)/.test(x.n) && !x.ip.startsWith('169.254.'));
  const nota = x => (/^wl/.test(x.n) ? 0 : /^(en|eth)/.test(x.n) ? 1 : 2);
  return c.sort((a, b) => nota(a) - nota(b))[0]?.ip ?? '127.0.0.1';
}
const base = () => `http://${direccion()}:${PUERTO}`;

const familiar = cargarBanco(path.join(PRIV, 'family.csv'), 'familiar', MEDIOS), general = cargarBanco(path.join(RAIZ, 'content/general.csv'), 'general', MEDIOS);
const avisos = [...familiar.avisos, ...general.avisos];
const personas = json(path.join(PRIV, 'people.json'), []);
const bd = new Guardado(path.join(PRIV, 'games.db'));
const juego = new Juego({ bancos: { familiar: familiar.preguntas, general: general.preguntas }, frases: json(path.join(RAIZ, 'content/final-phrases.json')), personas,
  alCambiar: S => { bd.guardar(S); difundir(); } });

// ---------- el anfitrión, de la aplicación ----------
// Su código solo viaja en el QR de la tele: largo y al azar, para que nadie lo adivine ni lo copie de la pantalla, y cambia en cuanto
// un móvil lo usa (un QR fotografiado ya no sirve). El token, que sí se guarda, es el del último móvil que ha entrado con él: con él
// vuelve tras recargar o reiniciar. modo: cómo se llevan las partidas, con anfitrión ('persona') o solo con la voz en off ('voz').
const nuevoCodigoAnf = () => randomBytes(12).toString('base64url');
const anf = { codigo: nuevoCodigoAnf(), token: bd.ajuste('anfitrion.token'), modo: bd.ajuste('modo') === 'voz' ? 'voz' : 'persona' };
// La canción que suena en el menú mientras se espera: un archivo de la familia en data/, si lo hay (docs/QUESTIONS.md)
const musicaEspera = () => ['mp3', 'm4a', 'ogg', 'wav'].map(e => 'waiting-music.' + e).find(x => existsSync(path.join(PRIV, x)));
const esAnf = w => w.rol === 'pres' && !!w.token && w.token === anf.token;
const anfConectado = () => [...wss.clients].some(x => x.readyState === 1 && esAnf(x));
// Una partida guardada pasa al anfitrión de ahora, y se lleva como diga el ajuste de ahora; si no ha cambiado, la voz sigue como estaba
const conAnf = S => Object.assign(S, { codigoPres: anf.codigo, modo: anf.modo, voz: S.modo === anf.modo ? S.voz : anf.modo === 'voz' });

// ---------- web ----------
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg', ogg: 'audio/ogg', m4a: 'audio/mp4', wav: 'audio/wav',
  mp4: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  gif: 'image/gif', avif: 'image/avif', m4v: 'video/mp4', mov: 'video/mp4', aac: 'audio/aac', opus: 'audio/ogg' }; // los medios que acepta banks.js (CLASE)
const GRACIA = Number(process.env.GRACIA_MS ?? 6000); // cuánto espera el servidor a un móvil que se ha cortado antes de darlo por ido
const DE_MOVIL = /^\/(phone\.js|common\.js|icons\.js|style\.css|fonts\/[\w-]+\.woff2)$/;

function archivo(req, res, carpeta, nombre) {
  const r = path.join(carpeta, nombre);
  if (!r.startsWith(carpeta + path.sep) || !existsSync(r) || !statSync(r).isFile()) { res.writeHead(404).end('No encontrado'); return; }
  const n = statSync(r).size, cab = { 'content-type': TIPOS[path.extname(r).slice(1).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' };
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (m && +m[1] < n) {
    const a = +m[1], b = m[2] ? Math.min(+m[2], n - 1) : n - 1;
    res.writeHead(206, { ...cab, 'content-range': `bytes ${a}-${b}/${n}`, 'content-length': b - a + 1 }); pipeline(createReadStream(r, { start: a, end: b }), res, () => {});
  } else { res.writeHead(200, { ...cab, 'content-length': n }); pipeline(createReadStream(r), res, () => {}); } // un archivo que no se puede leer corta esa respuesta, no el programa
}
const atender = esPC => async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
    if (p === '/healthz') return res.writeHead(200).end('ok');
    if (p === '/') return archivo(req, res, PUB, esPC ? 'screen.html' : 'phone.html');
    if (p === '/favicon.ico') return res.writeHead(204).end();
    // La pantalla del juego, las fotos y los audios solo se sirven al propio PC
    if (/^\/(voz|qr|foto-familia|musica-espera|medios\/.*)$/.test(p)) {
      if (!esPC) return res.writeHead(403).end('Solo desde el PC del juego');
      if (p === '/voz') return archivo(req, res, path.join(PRIV, 'voice'), claveVoz(u.searchParams.get('t') || '') + '.mp3');
      if (p === '/musica-espera') return archivo(req, res, PRIV, musicaEspera() || 'no-hay'); // la canción del menú, de la familia
      if (p === '/foto-familia') { const f = ['jpg', 'jpeg', 'png', 'webp'].map(e => 'family-photo.' + e).find(x => existsSync(path.join(PRIV, x))); return archivo(req, res, PRIV, f || 'no-hay'); }
      if (p === '/qr') {
        const pres = u.searchParams.has('pres'), c = pres ? anf.codigo : juego.S?.codigo;
        // La dirección lleva el código de la partida: el navegador puede guardarlo y no vuelve a pedirlo cada vez que se repinta la sala
        res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'private, max-age=43200' });
        return res.end(await QRCode.toString(`${base()}/?s=${c}`, { type: 'svg', margin: 2, color: { dark: '#0a1238', light: '#ffffff' } }));
      }
      return archivo(req, res, MEDIOS, p.slice(8));
    }
    // Por el puerto de los móviles, solo lo que carga su página: ni la pantalla, ni sus controles, ni la revisión.
    if (!esPC && !DE_MOVIL.test(p)) return res.writeHead(404).end('No encontrado');
    archivo(req, res, PUB, p.slice(1));
  } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
};
const moviles = http.createServer(atender(false)), pantalla = http.createServer(atender(true));

// ---------- móviles y PC en tiempo real ----------
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
for (const s of [moviles, pantalla]) s.on('upgrade', (req, socket, cab) => wss.handleUpgrade(req, socket, cab, w => { w.local = s === pantalla; wss.emit('connection', w, req); }));
const enviar = (w, m) => { if (w.readyState === 1) w.send(JSON.stringify(m)); };
function vista(w) {
  const S = juego.S;
  const recuperable = !S && !!juego.anterior && juego.anterior.fase !== 'cierre', bancos = { familiar: familiar.preguntas.length, general: general.preguntas.length };
  if (w.rol === 'pc') return { ...juego.vistaPC(), web: base(), avisos: S ? undefined : avisos, recuperable, anf: { codigo: anf.codigo, conectado: anfConectado(), modo: anf.modo }, bancos, espera: !!musicaEspera() };
  if (!S) return esAnf(w) ? { rol: 'pres', fase: 'inicio', modo: anf.modo, bancos, recuperable } : { rol: 'fuera', sinPartida: true };
  if (esAnf(w)) return juego.vistaPres();
  if (w.rol === 'jugador' && S.jugadores[w.id]?.token === w.token && w.token) return juego.vistaJugador(w.id);
  // En pausa, los nombres de quien se ha quedado fuera se pueden volver a tocar (vuelve), también los de los invitados
  if (w.codigo === S.codigo) {
    const fuera = S.pausa ? Object.values(S.jugadores).filter(j => juego.recuperable(j)) : [], vuelve = (n, familia) => fuera.some(j => j.familia === familia && j.nombre === n);
    return { rol: 'entrada', personas: personas.map(p => ({ nombre: p.nombre, vuelve: vuelve(p.nombre, true), cogido: !vuelve(p.nombre, true) && juego.jugadores.some(j => j.familia && j.nombre === p.nombre) })),
      invitados: fuera.filter(j => !j.familia).map(j => j.nombre) };
  }
  return { rol: 'fuera' };
}
// El anfitrión entra o sale: con partida, la partida lo sabe; sin ella, la tele y su móvil se enteran igual
function anfCambia() { if (juego.S) juego.presentador(anfConectado()); else difundir(); }
function difundir() { for (const w of wss.clients) if (w.rol) enviar(w, { t: 'estado', v: vista(w) }); }
const otra = (w, f) => [...wss.clients].some(x => x !== w && x.readyState === 1 && f(x));

// Entre partida y partida nadie vuelve a escanear: cada móvil que jugaba la partida anterior entra solo en la nueva, con su
// nombre (y sus pestañas con él). Si su nombre no puede entrar, al menos le sale la lista para elegir, sin escribir el código
const reunidos = new Map(); // sesión de la partida anterior → sesión en esta
function reune(w) {
  const S = juego.S; if (!S || !w.token || esAnf(w)) return false;
  let token = reunidos.get(w.token);
  if (!token) {
    const j = Object.values(juego.anterior?.jugadores ?? {}).find(x => x.token === w.token && !x.libre); if (!j) return false;
    const r = juego.entrar(j.familia ? { persona: j.nombre } : { nombre: j.nombre });
    if (r.error) { w.rol = 'fuera'; w.codigo = S.codigo; return true; }
    token = r.jugador.token; reunidos.set(w.token, token);
  }
  const j = Object.values(S.jugadores).find(x => x.token === token); if (!j) return false;
  Object.assign(w, { rol: 'jugador', id: j.id, token, codigo: S.codigo }); juego.conexion(j.id, true);
  enviar(w, { t: 'token', token, codigo: S.codigo }); return true;
}

function mensaje(w, m) {
  const S = juego.S;
  if (m.t === 'hola') {
    if (m.rol === 'pc') { if (!w.local) return w.close(); w.rol = 'pc'; return enviar(w, { t: 'estado', v: vista(w) }); }
    w.rol = 'fuera'; w.codigo = String(m.codigo || '');
    if (m.token && m.token === anf.token) { w.rol = 'pres'; w.token = m.token; return anfCambia(); }
    if (!S && m.token) w.token = m.token; // sin partida, el móvil de un jugador guarda su sesión, por si se recupera la partida
    if (S && m.token) {
      const j = Object.values(S.jugadores).find(x => x.token === m.token);
      if (j) { w.rol = 'jugador'; w.id = j.id; w.token = j.token; juego.conexion(j.id, true); return; }
      w.token = m.token; if (reune(w)) return difundir(); // un móvil de la partida anterior que vuelve con la nueva ya creada
      w.token = undefined;
    }
    // Un solo anfitrión: el último móvil que entra con su código (escaneado o escrito, sin sesión) se queda los controles.
    // El que los ha perdido vuelve con su sesión vieja: la olvida y pide el código, sin quitárselos al otro al reconectar
    if (w.codigo === anf.codigo && m.token) { w.codigo = ''; enviar(w, { t: 'token', token: null, codigo: '' }); return enviar(w, { t: 'estado', v: vista(w) }); }
    if (w.codigo === anf.codigo) {
      const habia = anfConectado(); // si otro móvil llevaba la partida, la tele lo avisa
      anf.token = w.token = randomUUID(); bd.ajuste('anfitrion.token', anf.token); w.rol = 'pres';
      anf.codigo = nuevoCodigoAnf(); if (S) S.codigoPres = anf.codigo;
      enviar(w, { t: 'token', token: w.token, codigo: w.codigo });
      if (habia) for (const x of wss.clients) if (x.rol === 'pc') enviar(x, { t: 'aviso', texto: 'Otro móvil lleva ahora la partida' });
      return anfCambia();
    }
    // Quien prueba códigos a ciegas se queda sin conexión al quinto que no existe
    if (w.codigo && w.codigo !== S?.codigo && ++w.fallos >= 5) return w.close();
    enviar(w, { t: 'estado', v: vista(w) });
    if (S && w.codigo && w.codigo !== S.codigo) enviar(w, { t: 'aviso', texto: 'Ese código no es de esta partida' });
    return;
  }
  // Crear una partida: desde el PC o desde el móvil del anfitrión. Cómo se lleva y quién es el anfitrión vienen de la aplicación
  if (m.t === 'crear' && !S && (w.rol === 'pc' || esAnf(w))) {
    juego.crear({ ...m, modo: anf.modo }, { codigo: anf.codigo, token: anf.token, conectado: anfConectado() }); reunidos.clear();
    for (const x of wss.clients) if (x.readyState === 1 && x.rol && x.rol !== 'pc') reune(x);
    return difundir();
  }
  if (m.t === 'ajuste' && (w.rol === 'pc' || esAnf(w)) && ['persona', 'voz'].includes(m.modo)) {
    anf.modo = m.modo; bd.ajuste('modo', m.modo);
    if (S) { S.modo = m.modo; S.voz = m.modo === 'voz'; return juego.cambio(); } // también para la partida en curso
    return difundir();
  }
  // Terminar la partida y volver al menú: desde el PC o desde el móvil del anfitrión
  if (m.t === 'nueva' && (w.rol === 'pc' || esAnf(w))) { if (S) { S.abandonada = true; bd.guardar(S); clearTimeout(juego.timer); juego.anterior = S; } juego.S = null; return difundir(); }
  // Terminar por error tiene vuelta: desde el inicio, el PC recupera la partida que se acaba de terminar, pausada y con sus puntos
  if (m.t === 'recuperar' && (w.rol === 'pc' || esAnf(w)) && !S && juego.anterior) {
    const A = juego.anterior; juego.anterior = null; delete A.abandonada; juego.restaurar(conAnf(A));
    for (const x of wss.clients) {
      const j = x.token && x.rol !== 'pres' && x.rol !== 'pc' && Object.values(A.jugadores).find(y => y.token === x.token);
      if (j) { Object.assign(x, { rol: 'jugador', id: j.id }); juego.conexion(j.id, true); }
      if (esAnf(x)) juego.presentador(true);
    }
    return difundir();
  }
  if (!S) return;
  if (m.t === 'entrar' && (w.rol === 'fuera' || (w.rol === 'jugador' && !S.jugadores[w.id])) && w.codigo === S.codigo) {
    const r = juego.entrar(m);
    if (r.error) return enviar(w, { t: 'aviso', texto: r.error });
    Object.assign(w, { rol: 'jugador', id: r.jugador.id, token: r.jugador.token });
    enviar(w, { t: 'token', token: w.token, codigo: S.codigo }); return difundir();
  }
  // En la sala, quien se ha equivocado de nombre puede salir y volver a elegir
  if (m.t === 'salir' && w.rol === 'jugador' && S.fase === 'sala' && S.jugadores[w.id]?.token === w.token) {
    const id = w.id; // todas sus pestañas vuelven a la lista, no solo la que ha tocado
    for (const x of wss.clients) if (x.rol === 'jugador' && x.id === id) { Object.assign(x, { rol: 'fuera', id: null, token: null, codigo: S.codigo }); enviar(x, { t: 'token', token: null, codigo: S.codigo }); }
    return juego.orden('expulsar', { id });
  }
  const manda = w.rol === 'pc' || esAnf(w);
  let aviso;
  // Liberar un nombre: su móvil, si sigue conectado, vuelve a la lista para elegir otro (antes de que la orden lo difunda)
  if (m.t === 'orden' && manda && m.a === 'expulsar' && juego.jugador(m.id))
    for (const x of wss.clients) if (x.rol === 'jugador' && x.id === m.id) { Object.assign(x, { rol: 'fuera', id: null, token: null, codigo: S.codigo }); enviar(x, { t: 'token', token: null, codigo: S.codigo }); }
  if (m.t === 'orden' && manda) aviso = ['leido', 'recuerdoVisto', 'podioVisto'].includes(m.a) && w.rol !== 'pc' ? undefined : juego.orden(m.a, m);
  else if (m.t === 'accion' && w.rol === 'jugador' && S.jugadores[w.id]?.token === w.token) aviso = juego.accion(w.id, m.a, m);
  if (typeof aviso === 'string') enviar(w, { t: 'aviso', texto: aviso });
  // Un toque que llega con una vista atrasada no hace nada, pero le devuelve el estado: el siguiente toque ya acierta
  else if (aviso === false) enviar(w, { t: 'estado', v: vista(w) });
}
wss.on('connection', w => {
  w.vivo = true; w.fallos = 0;
  w.on('pong', () => (w.vivo = true)); w.on('error', () => {});
  w.on('message', d => { try { const m = JSON.parse(d); if (m && typeof m === 'object') mensaje(w, m); } catch (e) { console.error('Mensaje no procesado:', e instanceof SyntaxError ? 'no es JSON' : e.message); } });
  // Un móvil que se corta suele volver en un momento (al desbloquearlo, al cambiar de wifi): hasta pasados unos segundos sigue
  // contando como conectado, para que su pregunta o la votación no se cierren sin él
  w.on('close', () => setTimeout(() => {
    if (!juego.S) { if (esAnf(w)) difundir(); return; } // sin partida, la tele ve igualmente que el anfitrión se ha ido
    if (w.rol === 'jugador' && juego.S.jugadores[w.id] && !otra(w, x => x.token === w.token)) juego.conexion(w.id, false);
    if (esAnf(w) && !otra(w, x => x.token === w.token)) juego.presentador(false);
  }, GRACIA));
});
// En desarrollo (./scripts/run.sh dev, npm run dev), las páginas abiertas se recargan solas al guardar algo de public/
if (process.argv.includes('--recarga')) {
  // Mirando cada segundo, sin fiarse de que los avisos del sistema de archivos crucen la carpeta montada de Docker
  const huella = () => readdirSync(PUB, { recursive: true }).map(f => { const e = statSync(path.join(PUB, f)); return f + e.mtimeMs + ':' + e.size; }).join('|');
  let antes = huella();
  setInterval(() => { const h = huella(); if (h !== antes) { antes = h; for (const w of wss.clients) enviar(w, { t: 'recarga' }); } }, 1000).unref();
}
setInterval(() => { for (const w of wss.clients) { if (!w.vivo) { w.terminate(); continue; } w.vivo = false; w.ping(); } }, 8000).unref();
setInterval(() => { for (const w of wss.clients) enviar(w, { t: 'eco' }); }, 4000).unref(); // para que cada página sepa que sigue oyendo (common.js)

// Si la pregunta en curso se ha retirado en la revisión, la partida guardada ya no se puede seguir
const previa = bd.ultima(), sigue = previa && (!previa.q || juego.porId.has(previa.q.id));
if (sigue) juego.restaurar(conAnf(previa)); else if (previa) console.log('  La partida guardada usa una pregunta retirada: no se recupera.');
for (const s of [moviles, pantalla]) s.on('error', e => { console.error(e.message); process.exit(1); });
await Promise.all([new Promise(r => moviles.listen(PUERTO, '0.0.0.0', r)), new Promise(r => pantalla.listen(PUERTO_PC, HOST_PC, r))]);
console.log(`\n  FAMILY QUIZ\n\n  Pantalla del juego: http://localhost:${PUERTO_PC}\n  Móviles:            ${base()}\n\n  Preguntas: ${familiar.preguntas.length} familiares, ${general.preguntas.length} generales`);
if (sigue) console.log(`  Partida ${previa.codigo} recuperada donde estaba.`);
if (avisos.length) console.log(`  Avisos de las preguntas: ${avisos.length} (se ven en la pantalla del PC)`); // el detalle puede nombrar archivos de la familia: no va al log
console.log('\n  Listo. Para cerrar: Ctrl+C\n');
// Como proceso 1 de un contenedor, Node no se para solo con SIGTERM. La partida ya está guardada en cada paso.
for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => process.exit(0));
