// Revisión de las preguntas antes de jugar: leer, corregir, añadir y retirar, en el PC o en varios móviles a la vez.
// No enseña nada del juego. Dos puertos, como la partida: el del PC entra sin más; por el de la wifi hace falta la clave,
// distinta en cada arranque, que va en el QR que muestra el PC.
import http from 'node:http';
import path from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import QRCode from 'qrcode';
import { claveVoz, escribirCSV, fallo, leerCSV, mismaPregunta } from './banks.js';

const RAIZ = path.join(import.meta.dirname, '..'), DATOS = process.env.DATA_DIR || path.join(RAIZ, 'data'), CONTENIDO = process.env.CONTENT_DIR || path.join(RAIZ, 'content');
const PUERTO = Number(process.env.SCREEN_PORT || 8091), PUERTO_MOVIL = Number(process.env.PHONE_PORT || 8090);
const CLAVE = randomBytes(12).toString('base64url'), ENLACE = process.env.LAN_IP ? `http://${process.env.LAN_IP}:${PUERTO_MOVIL}/#${CLAVE}` : '';
const huella = x => createHash('sha256').update(String(x ?? '')).digest();
const version = f => huella(JSON.stringify(Object.entries(f).filter(([, x]) => x).sort())).toString('hex').slice(0, 12);
const RUTAS = { familiar: path.join(DATOS, 'family.csv'), general: path.join(CONTENIDO, 'general.csv') };
const BASE = ['id', 'pregunta', 'correcta', 'falsa1', 'falsa2', 'falsa3', 'dificultad'], EDITABLES = [...BASE.slice(1), 'persona', 'decada', 'tema', 'comentario', 'estado', 'nota'];
const PROPIAS = { familiar: ['persona', 'foto', 'video', 'zoom', 'cancion', 'recuerdo', 'pie', 'comentario', 'no_despues_de'], general: ['decada', 'tema'] };
const audio = t => path.join(DATOS, 'voice', claveVoz(t) + '.mp3');

// Las notas de las preguntas generales van aparte, en data/: su CSV está en el repo, que es público, y una nota puede nombrar a alguien
const NOTAS = path.join(DATOS, 'general-notes.json');
const notas = () => (existsSync(NOTAS) ? JSON.parse(readFileSync(NOTAS, 'utf8')) : {});
function leer(b) {
  const filas = existsSync(RUTAS[b]) ? leerCSV(RUTAS[b]) : []; if (b !== 'general') return filas;
  const n = notas(); return filas.map(f => ({ ...f, nota: n[f.id] ?? f.nota ?? '' }));
}
function guardar(b, filas) {
  let col = [...new Set([...BASE, ...PROPIAS[b], ...filas.flatMap(Object.keys), 'estado', 'nota'])];
  if (b === 'general') {
    col = col.filter(k => k !== 'nota');
    writeFileSync(NOTAS + '.tmp', JSON.stringify(Object.fromEntries(filas.filter(f => f.nota).map(f => [f.id, f.nota])), null, 2) + '\n'); renameSync(NOTAS + '.tmp', NOTAS);
  }
  escribirCSV(RUTAS[b], col, filas);
}
const conVoz = f => ({ ...f, version: version(f), voz: [f.pregunta, f.correcta, f.falsa1, f.falsa2, f.falsa3, ...(f.comentario ? [f.comentario] : [])].every(t => existsSync(audio(t))) });

function cambiar({ banco, id, datos, version: vista }) {
  if (!Object.hasOwn(RUTAS, banco) || !datos || typeof datos !== 'object') return { error: 'Petición no válida' };
  const filas = leer(banco); let f = filas.find(x => x.id === id);
  if (id && !f) return { error: 'Esa pregunta ya no existe' };
  if (f && vista !== version(f)) return { error: 'Otra persona acaba de cambiarla. Ya ves su versión: revisa y vuelve a guardar.', fila: conVoz(f) };
  const limpio = Object.fromEntries(EDITABLES.filter(k => typeof datos[k] === 'string').map(k => [k, datos[k].replace(/\s+/g, ' ').trim().slice(0, 300)]));
  if (limpio.estado && !['bien', 'fuera'].includes(limpio.estado)) return { error: 'Estado no válido' };
  if (limpio.decada && !/^(60|70|80|90|2000|2010)$/.test(limpio.decada)) return { error: 'Elige la década' }; // también al cambiar una que ya existe
  if (!f) {
    const pre = banco === 'familiar' ? 'P' : `G${limpio.decada || ''}`;
    if (banco === 'general' && !/^(60|70|80|90|2000|2010)$/.test(limpio.decada || '')) return { error: 'Elige la década' };
    const n = Math.max(0, ...filas.filter(x => x.id.startsWith(pre)).map(x => Number(x.id.slice(pre.length)) || 0)) + 1;
    f = { id: pre + String(n).padStart(2, '0') }; filas.push(f);
  }
  const nueva = { ...f, ...limpio }, error = fallo(nueva);
  if (error) return { error: { 'fila incompleta': 'Faltan la pregunta o alguna de las cuatro respuestas', 'opciones repetidas': 'Hay dos respuestas iguales', 'dificultad no válida': 'Elige la dificultad' }[error] ?? 'Fila no válida' };
  if (filas.some(x => x !== f && mismaPregunta(x) === mismaPregunta(nueva))) return { error: 'Ya hay otra pregunta igual' };
  Object.assign(f, limpio); guardar(banco, filas);
  return { fila: conVoz(f) };
}

const PAGINAS = { '/': ['review.html', 'text/html'], '/review.js': ['review.js', 'text/javascript'], '/review.css': ['review.css', 'text/css'], '/fonts/bricolage.woff2': ['fonts/bricolage.woff2', 'font/woff2'] };
const atender = esPC => async (req, res) => {
  const json = (n, x) => { res.writeHead(n, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(x)); };
  try {
    // Solo peticiones a este PC por su nombre: otra web abierta en el navegador no puede leer ni cambiar las preguntas
    if (esPC && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return json(403, { error: 'Solo desde este PC' });
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/healthz') return res.writeHead(200).end('ok');
    const p = PAGINAS[u.pathname];
    if (!esPC && !p && !timingSafeEqual(huella(req.headers['x-clave'] ?? u.searchParams.get('k')), huella(CLAVE))) return json(401, { error: 'Escanea otra vez el QR del PC' });
    if (req.method === 'POST' && u.pathname === '/api/pregunta') {
      if (req.headers['content-type'] !== 'application/json') return json(415, { error: 'Petición no válida' });
      let s = ''; for await (const x of req) { s += x; if (s.length > 20000) return json(413, { error: 'Demasiado largo' }); }
      const r = cambiar(JSON.parse(s)); return json(r.fila && r.error ? 409 : r.error ? 400 : 200, r);
    }
    if (u.pathname === '/api/preguntas') {
      const gente = path.join(DATOS, 'people.json');
      return json(200, { enlace: esPC ? ENLACE : '', familiar: leer('familiar').map(conVoz), general: leer('general').map(conVoz), personas: existsSync(gente) ? JSON.parse(readFileSync(gente, 'utf8')).map(p => p.nombre) : [] });
    }
    if (u.pathname === '/voz') { const a = audio(u.searchParams.get('t') || ''); if (existsSync(a)) { res.writeHead(200, { 'content-type': 'audio/mpeg' }); return res.end(readFileSync(a)); } }
    if (esPC && ENLACE && u.pathname === '/qr') { res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' }); return res.end(await QRCode.toString(ENLACE, { type: 'svg', margin: 2 })); }
    if (!p) return json(404, { error: 'No encontrado' });
    res.writeHead(200, { 'content-type': p[1] + (p[1].startsWith('text') ? '; charset=utf-8' : ''), 'cache-control': 'no-cache' }); res.end(readFileSync(path.join(RAIZ, 'public', p[0])));
  } catch (e) { console.error(e.message); if (!res.headersSent) json(400, { error: 'No se ha podido guardar' }); }
};
const pc = http.createServer(atender(true)), moviles = http.createServer(atender(false));
for (const s of [pc, moviles]) s.on('error', e => { console.error(e.message); process.exit(1); });
moviles.listen(PUERTO_MOVIL, '0.0.0.0');
pc.listen(PUERTO, process.env.SCREEN_HOST || '127.0.0.1', () => console.log(`\n  Revisión de preguntas: http://localhost:${PUERTO}\n  En el móvil: con el QR de «Revisar con el móvil»\n\n  Listo. Para cerrar: Ctrl+C\n`));
for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => process.exit(0));
