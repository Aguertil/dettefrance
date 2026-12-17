/**
 * API publique statique, écrite dans dist/api/v1/ après le pré-rendu.
 * Une série = un fichier JSON et un fichier CSV, servis par le CDN avec CORS ouvert (voir netlify.toml).
 * La dette « à la seconde » vient des fonctions netlify/functions/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(racine, 'src/data/series');
const sortie = path.join(racine, 'dist/api/v1');
const SITE = 'https://dettefrancaise.fr';
const LICENCE = { nom: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.fr', citation: 'Source : dettefrancaise.fr, d’après Eurostat, l’Insee et la BCE' };

export function csv(serie) {
  const cellule = (v) => (/[",\n;]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const colonnes = serie.forme === 'temps' ? ['date', 'valeur'] : ['code', 'nom', 'valeur'];
  return `${[colonnes, ...serie.points.map((p) => colonnes.map((c) => p[c]))].map((l) => l.map(cellule).join(',')).join('\n')}\n`;
}

export function construire() {
  const lire = (f) => JSON.parse(fs.readFileSync(path.join(source, f), 'utf8'));
  fs.mkdirSync(path.join(sortie, 'series'), { recursive: true });
  const ecrire = (f, contenu) => fs.writeFileSync(path.join(sortie, f), typeof contenu === 'string' ? contenu : JSON.stringify(contenu));
  const ids = lire('index.json');
  const series = ids.map((id) => lire(`${id}.json`));
  for (const s of series) {
    ecrire(`series/${s.id}.json`, { ...s, licence: LICENCE });
    ecrire(`series/${s.id}.csv`, csv(s));
  }
  const fiches = lire('resume.json').map((r) => ({ ...r, json: `${SITE}/api/v1/series/${r.id}.json`, csv: `${SITE}/api/v1/series/${r.id}.csv` }));
  ecrire('index.json', { documentation: `${SITE}/donnees`, licence: LICENCE, dette: `${SITE}/api/v1/dette`, badge: `${SITE}/badge.svg`, widget: `${SITE}/widget.html`, openapi: `${SITE}/api/v1/openapi.json`, series: fiches });
  ecrire('tout.json', { licence: LICENCE, series });

  const point = { type: 'object', properties: { date: { type: 'string' }, code: { type: 'string' }, nom: { type: 'string' }, valeur: { type: 'number' } }, required: ['valeur'] };
  ecrire('openapi.json', {
    openapi: '3.1.0',
    info: { title: 'API dettefrancaise.fr', version: '1.0.0', description: 'Dette publique française : compteur et séries officielles. Gratuit, sans clé.', license: { name: LICENCE.nom, url: LICENCE.url } },
    servers: [{ url: SITE }],
    paths: {
      '/api/v1/dette': { get: { operationId: 'dette', summary: 'Dette publique estimée maintenant', responses: { 200: { description: 'Estimation et dernier chiffre officiel', content: { 'application/json': { schema: { type: 'object' } } } } } } },
      '/api/v1/index.json': { get: { operationId: 'catalogue', summary: 'Liste des séries, avec leur dernière valeur', responses: { 200: { description: 'Catalogue', content: { 'application/json': { schema: { type: 'object' } } } } } } },
      '/api/v1/series/{id}.json': { get: { operationId: 'serie', summary: 'Une série complète (le même chemin en .csv donne un tableur)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', enum: ids } }], responses: { 200: { description: 'Série', content: { 'application/json': { schema: { type: 'object', properties: { id: { type: 'string' }, titre: { type: 'string' }, unite: { type: 'string' }, source: { type: 'string' }, points: { type: 'array', items: point } } } } } } } } },
    },
  });
  console.log(`✓ API : ${series.length} séries en JSON et CSV`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) construire();
