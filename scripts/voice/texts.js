// Escribe en JSON todos los textos que dice la voz en off: [{clave, texto}]
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { cargarBanco, claveVoz } from '../../server/banks.js';
import { FIJOS } from '../../public/voice-lines.js';

const raiz = path.join(import.meta.dirname, '../..'), priv = process.env.DATA_DIR || path.join(raiz, 'data'), medios = path.join(priv, 'media');
const json = (r, d) => (existsSync(r) ? JSON.parse(readFileSync(r, 'utf8')) : d);
const t = new Set(Object.values(FIJOS));
for (const p of json(path.join(priv, 'people.json'), [])) t.add(p.nombre);
for (const f of Object.values(json(path.join(raiz, 'content/final-phrases.json'), {}))) for (const x of f.podio) t.add(x);
for (const [r, n] of [[path.join(priv, 'family.csv'), 'familiar'], [path.join(raiz, 'content/general.csv'), 'general']])
  for (const p of cargarBanco(r, n, medios).preguntas) { t.add(p.texto); p.opciones.forEach(o => t.add(o)); if (p.comentario) t.add(p.comentario); p.medios.despues.forEach(r => r.pie && t.add(r.pie)); } // el pie de una foto de recuerdo lo lee la voz
// Cómo se dicen las palabras de las preguntas generales, en el repo, y las de la familia, en data/
const pron = Object.entries({ ...json(path.join(raiz, 'content/pronunciation.json'), {}), ...json(path.join(priv, 'pronunciation.json'), {}) }).sort((a, b) => b[0].length - a[0].length);
const L = '[\\p{L}\\p{N}]';
const decir = s => pron.reduce((x, [a, b]) => x.replace(new RegExp(`(?<!${L})${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!${L})`, 'gu'), b), s).replace(/[«»]/g, '');
console.log(JSON.stringify([...t].map(x => ({ clave: claveVoz(x), texto: x, voz: decir(x) }))));
