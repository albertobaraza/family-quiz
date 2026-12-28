import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Nombre del archivo de audio de un texto
export const claveVoz = t => createHash('sha1').update(t).digest('hex').slice(0, 16);

export function escribirCSV(ruta, columnas, filas) {
  const c = x => (/[",\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
  writeFileSync(ruta + '.tmp', [columnas, ...filas.map(f => columnas.map(k => f[k] ?? ''))].map(l => l.map(c).join(',')).join('\n') + '\n');
  renameSync(ruta + '.tmp', ruta);
}

export function leerCSV(ruta) {
  const s = readFileSync(ruta, 'utf8').replace(/^\uFEFF/, '');
  const filas = []; let fila = [], campo = '', dentro = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (dentro) {
      if (c === '"' && s[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') dentro = false;
      else campo += c;
    } else if (c === '"') dentro = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const cab = filas.shift().map(x => x.trim());
  return filas.filter(f => f.some(x => x.trim())).map(f => Object.fromEntries(cab.map((k, i) => [k, (f[i] ?? '').trim()])));
}

const DIF = { 'fácil': 'facil', facil: 'facil', media: 'media', 'difícil': 'dificil', dificil: 'dificil' };
// Qué es cada archivo de la carpeta de medios, por su extensión. index.js sirve cada uno con su tipo
export const CLASE = { jpg: 'imagen', jpeg: 'imagen', png: 'imagen', webp: 'imagen', gif: 'imagen', avif: 'imagen',
  mp4: 'video', m4v: 'video', webm: 'video', mov: 'video', mp3: 'audio', m4a: 'audio', ogg: 'audio', wav: 'audio', aac: 'audio', opus: 'audio' };
// Cuándo dos filas son la misma pregunta: el mismo texto con lo mismo a la vista. «¿Qué ciudad es esta?» puede ir con
// varias fotos, o con la misma foto y otro zoom. La usa también la revisión (review.js)
export const mismaPregunta = f => [f.pregunta, f.foto || f.video || f.cancion || '', f.foto ? (f.zoom || '').replace(/\s+/g, ' ').trim() : ''].join('|').toLowerCase();
export const clase = archivo => CLASE[String(archivo).split('.').pop().toLowerCase()] || '';
const lista = s => (s || '').split('|').map(x => x.trim()).filter(Boolean);

// Lo que le falta a una fila para poder jugarse, o null
export function fallo(f) {
  const opciones = [f.correcta, f.falsa1, f.falsa2, f.falsa3];
  if (!f.id || !f.pregunta || opciones.some(o => !o)) return 'fila incompleta';
  if (new Set(opciones.map(o => o.toLowerCase())).size < 4) return 'opciones repetidas';
  if (!DIF[(f.dificultad || '').toLowerCase()]) return 'dificultad no válida';
  return null;
}

// Lo que acompaña a una pregunta, de sus columnas, en una forma sola que usan el juego y la tele:
//   visual:  la foto (columna foto) o el vídeo (columna video) que se ve con la pregunta, o null. Una foto puede llevar zoom,
//            «x y escala» (el punto, en % del ancho y del alto, y cuánto se acerca): empieza acercada a ese punto y se aleja
//            entera al descubrir la buena; con «poco a poco» al final, se va alejando mientras corre el tiempo
//   sonido:  la canción o el audio (columna cancion) que suena con la pregunta, o ''
//   despues: lo que se ve tras descubrir la buena, antes de seguir (columna recuerdo): fotos y vídeos separados por «|», uno
//            detrás de otro, cada uno con su pie (columna pie, separados igual; si hay uno solo, va con todos)
// Si falta la foto, el vídeo o la canción de la pregunta (o no es lo que dice su columna, o su zoom no se entiende), la pregunta
// no se juega: sin ellos no tiene respuesta (falta: true). Si falta un recuerdo, se juega sin él
export function medios(f, carpeta, mal = () => {}) {
  let falta = false;
  const hay = (a, quiere, imprescindible = true) => {
    if (!a) return false;
    const y = imprescindible ? 'no se usa la pregunta' : 'se juega sin él';
    let error = !quiere.includes(clase(a)) ? `${a} no es ${quiere.join(' ni ')}` : /(^|[\\/])\.\.([\\/]|$)/.test(a) || !existsSync(`${carpeta}/${a}`) ? `falta el archivo ${a}` : '';
    if (!error && !statSync(`${carpeta}/${a}`).isFile()) error = `${a} no es un archivo`;
    if (error) { mal(`${error}: ${y}`); if (imprescindible) falta = true; return false; }
    return true;
  };
  let visual = null;
  if (f.foto && f.video) mal('tiene foto y vídeo: se usa la foto');
  if (hay(f.foto, ['imagen'])) { const z = zoom(f.zoom, mal); if (z === false) falta = true; visual = { tipo: 'imagen', archivo: f.foto, zoom: z || null }; }
  else if (!f.foto && hay(f.video, ['video'])) visual = { tipo: 'video', archivo: f.video, zoom: null };
  if (f.zoom && visual?.tipo !== 'imagen') mal('el zoom es para una foto: se ignora');
  let sonido = ''; // con un vídeo, que ya suena, la canción ni se busca: si faltara, la pregunta se juega igual
  if (f.cancion && visual?.tipo === 'video') mal('un vídeo ya suena: se ignora la canción');
  else if (hay(f.cancion, ['audio'])) sonido = f.cancion;
  const pies = lista(f.pie), despues = [];
  lista(f.recuerdo).forEach((a, i) => { if (hay(a, ['imagen', 'video'], false)) despues.push({ tipo: clase(a), archivo: a, pie: pies.length === 1 ? pies[0] : pies[i] || '' }); });
  if (pies.length > 1 && pies.length !== lista(f.recuerdo).length) mal('no hay un pie por cada recuerdo');
  if (pies.length && !lista(f.recuerdo).length) mal('tiene pie pero no recuerdo: el pie no se ve');
  return { visual, sonido, despues, falta };
}
function zoom(s, mal) {
  if (!s) return null;
  const m = /^\s*(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s*(poco a poco)?\s*$/i.exec(s);
  const [x, y, escala] = m ? [m[1], m[2], m[3]].map(n => +n.replace(',', '.')) : [];
  if (!m || x > 100 || y > 100 || escala < 1.2 || escala > 12) { mal(`zoom «${s}» no válido (x y escala, como «40 30 4»): no se usa la pregunta`); return false; }
  return { x, y, escala, pocoAPoco: !!m[4] };
}

// Devuelve las preguntas válidas y los avisos de las que no lo son
export function cargarBanco(ruta, nombre, carpetaMedios) {
  const avisos = [], preguntas = [], vistos = new Set(), textos = new Set();
  if (!existsSync(ruta)) return { preguntas, avisos: [`No existe el banco ${nombre}`] };
  for (const f of leerCSV(ruta)) {
    if (f.estado === 'fuera') continue; // retirada en la revisión
    const opciones = [f.correcta, f.falsa1, f.falsa2, f.falsa3];
    const mal = m => avisos.push(`${nombre} ${f.id || '(sin id)'}: ${m}`);
    const error = fallo(f); if (error) { mal(`${error}, no se usa`); continue; }
    if (vistos.has(f.id)) { mal('identificador repetido, no se usa'); continue; }
    // Dos preguntas con el mismo texto valen si cada una va con su foto, su vídeo o su canción («¿Quién es este bebé?»)
    const texto = mismaPregunta(f);
    if (textos.has(texto)) { mal('pregunta duplicada, no se usa'); continue; }
    const dificultad = DIF[f.dificultad.toLowerCase()];
    const p = { id: f.id, banco: nombre, texto: f.pregunta, opciones, dificultad, decada: f.decada || '', tema: f.tema || '',
      persona: lista(f.persona), comentario: f.comentario || '', noDespuesDe: lista(f.no_despues_de), medios: medios(f, carpetaMedios, mal) };
    if (p.medios.falta) continue;
    vistos.add(f.id); textos.add(texto); preguntas.push(p);
  }
  const n = d => preguntas.filter(p => p.dificultad === d).length;
  for (const [d, min] of [['facil', 9], ['media', 12], ['dificil', 9]])
    if (n(d) < min) avisos.push(`${nombre}: hay ${n(d)} preguntas de dificultad ${d}; para tres concursantes de Millonario hacen falta ${min}`);
  return { preguntas, avisos };
}
