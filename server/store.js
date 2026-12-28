import { DatabaseSync } from 'node:sqlite';

export class Guardado {
  constructor(ruta) {
    this.db = new DatabaseSync(ruta);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
      CREATE TABLE IF NOT EXISTS partidas (codigo TEXT, creada INTEGER, guardado INTEGER, estado TEXT, PRIMARY KEY (codigo, creada));
      CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT)`);
    this.poner = this.db.prepare('INSERT OR REPLACE INTO partidas VALUES (?,?,?,?)');
  }
  // Los ajustes de la aplicación, que no son de ninguna partida: el anfitrión y cómo se llevan las partidas
  ajuste(clave, valor) {
    if (valor === undefined) return this.db.prepare('SELECT valor FROM ajustes WHERE clave = ?').get(clave)?.valor ?? null;
    this.db.prepare('INSERT OR REPLACE INTO ajustes VALUES (?, ?)').run(clave, valor === null ? null : String(valor));
  }
  guardar(S) { S.creada ??= Date.now(); S.guardado = Date.now(); this.poner.run(S.codigo, S.creada, S.guardado, JSON.stringify(S)); }
  ultima() {
    const f = this.db.prepare('SELECT estado FROM partidas ORDER BY guardado DESC LIMIT 1').get();
    if (!f) return null;
    const S = JSON.parse(f.estado);
    return Date.now() - S.guardado < 12 * 3600e3 && S.fase !== 'cierre' && !S.abandonada ? S : null;
  }
}
