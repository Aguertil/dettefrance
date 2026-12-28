import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { csv } from '../scripts/build-api.mjs';
import { badge, detteEstimee, reponseDette } from '../src/data/estimation.js';
import { simuler } from '../src/data/simulation.js';
import { lireLien } from '../src/data/alerte.js';

const lire = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const serie = (id) => lire(`series/${id}.json`);
const d = lire('debtData.json');

test('chaque série a un titre, une source et des valeurs numériques', () => {
  const ids = lire('series/index.json');
  assert.ok(ids.length >= 16);
  for (const id of ids) {
    const s = serie(id);
    assert.ok(s.titre && s.unite && s.source && s.points.length >= 3, id);
    assert.ok(s.points.every((p) => Number.isFinite(p.valeur)), id);
    if (s.forme === 'temps') assert.deepEqual(s.points.map((p) => p.date), s.points.map((p) => p.date).toSorted(), id);
  }
});

test('les séries se recoupent : recettes − dépenses = − déficit', () => {
  const v = (id) => new Map(serie(id).points.map((p) => [p.date, p.valeur]));
  const [r, dep, def] = ['recettes-publiques', 'depenses-publiques', 'deficit'].map(v);
  for (const [annee, deficit] of def) assert.ok(Math.abs(dep.get(annee) - r.get(annee) - deficit) < 0.5, annee);
});

test('le compteur colle au dernier trimestre officiel', () => {
  // L'Insee publie un mois environ avant Eurostat : le compteur peut avoir un trimestre d'avance sur la série, jamais de retard
  const fin = serie('dette-trimestrielle').points.at(-1);
  const trimestre = `${d.referenceDate.slice(0, 4)}-Q${Math.ceil(Number(d.referenceDate.slice(5, 7)) / 3)}`;
  assert.ok(trimestre >= fin.date, `compteur en retard : ${trimestre} < ${fin.date}`);
  if (trimestre === fin.date) assert.ok(Math.abs(fin.valeur * 1e9 - d.currentDebt) < 1e9);
  assert.equal(d.annualInterest, Math.round(serie('interets').points.at(-1).valeur * 1000) * 1e6);
});

test('estimation : point de départ, une heure plus tard, jamais avant la référence', () => {
  const t0 = new Date(d.referenceDate);
  assert.equal(detteEstimee(d, t0), d.currentDebt);
  assert.equal(detteEstimee(d, new Date(+t0 + 3600_000)), d.currentDebt + 3600 * d.debtPerSecond);
  assert.equal(detteEstimee(d, new Date(+t0 - 1e9)), d.currentDebt);
  assert.equal(reponseDette(d, t0).nature, 'estimation');
  assert.match(badge(d, { maintenant: t0 }), /Md€/);
});

test('CSV : en-tête, virgules protégées', () => {
  assert.equal(csv({ forme: 'classement', points: [{ code: 'A', nom: 'a, "b"', valeur: 1.5 }] }), 'code,nom,valeur\nA,"a, ""b""",1.5\n');
  assert.match(csv(serie('dette-annuelle')), /^date,valeur\n1995,/);
});

test('simulateur : à croissance et déficit d’équilibre, le ratio ne bouge pas', () => {
  const r = simuler({ ratio: 100, deficit: 2, croissance: 2, annees: 10 });
  assert.equal(r.length, 11);
  assert.ok(Math.abs(r.at(-1) - 100) < 1);
  assert.ok(simuler({ ratio: 119, deficit: 5, croissance: 2, annees: 10 }).at(-1) > 119);
});

test('mandat en cours : même dette que le compteur', () => {
  const macron = lire('presidentsData.json').presidents.find((p) => p.name === 'Emmanuel Macron');
  assert.equal(macron.debtEnd, d.currentDebt);
  assert.ok(Math.abs(macron.debtEnd - macron.debtStart - macron.debtIncrease) < 10);
});

test('alerte : lecture des liens reçus par e-mail', () => {
  const jeton = 'a'.repeat(40);
  assert.deepEqual(lireLien(`#confirmer=${jeton}`), { action: 'confirm', token: jeton });
  assert.deepEqual(lireLien(`#desinscrire=${jeton}`), { action: 'unsubscribe', token: jeton });
  for (const faux of ['', undefined, '#confirmer=', `#autre=${jeton}`, `#confirmer=${jeton}<`]) assert.equal(lireLien(faux), null);
});
