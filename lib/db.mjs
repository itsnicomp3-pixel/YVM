// Almacenamiento local en data/db.json: el perfil del DJ, los lugares encontrados y los mensajes.
// Un solo DJ por instalación (versión local). Para varios usuarios, este archivo se cambia por una base de datos.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'data');
const FILE = join(DIR, 'db.json');

const vacio = () => ({ perfil: null, lugares: {}, mensajes: [], busquedas: [] });
let cache = null;
let cola = Promise.resolve();

export async function leer() {
  if (cache) return cache;
  if (!existsSync(FILE)) { cache = vacio(); return cache; }
  try { cache = { ...vacio(), ...JSON.parse(await readFile(FILE, 'utf8')) }; }
  catch { cache = vacio(); }
  return cache;
}

// Escrituras en fila y atómicas (archivo temporal + rename), para no corromper el JSON.
export function guardar(cambio) {
  cola = cola.then(async () => {
    const db = await leer();
    await cambio(db);
    await mkdir(DIR, { recursive: true });
    const tmp = FILE + '.tmp';
    await writeFile(tmp, JSON.stringify(db, null, 2));
    await rename(tmp, FILE);
    return db;
  });
  return cola;
}

export const nuevoId = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
