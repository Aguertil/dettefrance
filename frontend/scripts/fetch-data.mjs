/**
 * Récupère les séries officielles (Eurostat, BCE) et les écrit dans src/data/series/.
 *   node scripts/fetch-data.mjs
 *
 * Lancé chaque semaine par .github/workflows/donnees.yml. Si une source ne répond pas
 * ou renvoie moins de points qu'avant, l'ancien fichier est conservé : jamais de trou.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dossier = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/series');
const EUROSTAT = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';
const BCE = 'https://data-api.ecb.europa.eu/service/data/';

async function json(url) {
  let erreur;
  for (let essai = 0; essai < 4; essai += 1) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(45_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      erreur = e;
      await new Promise((ok) => setTimeout(ok, 1500 * (essai + 1)));
    }
  }
  throw new Error(`${url} : ${erreur.message}`);
}

/** Lit une table Eurostat et renvoie [{ <dimension>: code, valeur }]. */
async function eurostat(jeu, filtres) {
  const q = new URLSearchParams({ format: 'JSON', lang: 'fr' });
  for (const [k, v] of Object.entries(filtres)) for (const x of [].concat(v)) q.append(k, x);
  const d = await json(`${EUROSTAT}${jeu}?${q}`);
  const codes = d.id.map((dim) => {
    const index = d.dimension[dim].category.index;
    return Object.keys(index).sort((a, b) => index[a] - index[b]);
  });
  const lignes = Object.entries(d.value).map(([pos, valeur]) => {
    let reste = Number(pos);
    const ligne = { valeur };
    for (let i = d.id.length - 1; i >= 0; i -= 1) {
      ligne[d.id[i]] = codes[i][reste % d.size[i]];
      reste = Math.floor(reste / d.size[i]);
    }
    return ligne;
  });
  return { lignes, maj: d.updated.slice(0, 10) };
}

const serieTemps = ({ lignes }, f = (v) => v) =>
  lignes.map((l) => ({ date: l.time, valeur: f(l.valeur) })).sort((a, b) => a.date.localeCompare(b.date));

const APU = { geo: 'FR', sector: 'S13' };
const milliards = (v) => Math.round(v) / 1000; // millions → Md€, au million près
const oppose = (v) => Math.round(-v) / 1000;

async function simple(jeu, filtres, f) {
  const r = await eurostat(jeu, filtres);
  return { points: serieTemps(r, f), maj: r.maj };
}

async function tauxBce(pays) {
  const d = await json(`${BCE}IRS/M.${pays}.L.L40.CI.0000.EUR.N.Z?format=jsondata&startPeriod=1995-01`);
  const [serie] = Object.values(d.dataSets[0].series);
  const mois = d.structure.dimensions.observation[0].values;
  return Object.entries(serie.observations)
    .map(([i, o]) => ({ date: mois[i].id, valeur: o[0] }))
    .filter((p) => p.valeur != null)
    .sort((a, b) => a.date.localeCompare(b.date));
}

const FONCTIONS = {
  GF01: 'Services généraux (dont intérêts de la dette)', GF02: 'Défense', GF03: 'Ordre et sécurité publics',
  GF04: 'Affaires économiques', GF05: 'Environnement', GF06: 'Logement et équipements collectifs', GF07: 'Santé',
  GF08: 'Loisirs, culture et culte', GF09: 'Enseignement', GF10: 'Protection sociale (dont retraites)',
};
const PAYS = {
  BE: 'Belgique', BG: 'Bulgarie', CZ: 'Tchéquie', DK: 'Danemark', DE: 'Allemagne', EE: 'Estonie', IE: 'Irlande', EL: 'Grèce',
  ES: 'Espagne', FR: 'France', HR: 'Croatie', IT: 'Italie', CY: 'Chypre', LV: 'Lettonie', LT: 'Lituanie', LU: 'Luxembourg',
  HU: 'Hongrie', MT: 'Malte', NL: 'Pays-Bas', AT: 'Autriche', PL: 'Pologne', PT: 'Portugal', RO: 'Roumanie', SI: 'Slovénie',
  SK: 'Slovaquie', FI: 'Finlande', SE: 'Suède', EA21: 'Zone euro', EU27_2020: 'Union européenne',
};
const SECTEURS = { S1311: 'État et organismes centraux', S1313: 'Collectivités locales', S1314: 'Sécurité sociale' };

const dernier = (lignes) => lignes.map((l) => l.time).sort().at(-1);

/** Définition du catalogue : un identifiant = un fichier = une adresse d'API. */
const CATALOGUE = [
  { id: 'dette-trimestrielle', titre: 'Dette publique, par trimestre', unite: 'Md€', frequence: 'trimestrielle', source: 'Eurostat', jeu: 'gov_10q_ggdebt',
    lire: () => simple('gov_10q_ggdebt', { ...APU, na_item: 'GD', unit: 'MIO_EUR' }, milliards) },
  { id: 'dette-pib-trimestrielle', titre: 'Dette publique rapportée au PIB, par trimestre', unite: '% du PIB', frequence: 'trimestrielle', source: 'Eurostat', jeu: 'gov_10q_ggdebt',
    lire: () => simple('gov_10q_ggdebt', { ...APU, na_item: 'GD', unit: 'PC_GDP' }) },
  { id: 'dette-annuelle', titre: 'Dette publique en fin d’année', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10dd_edpt1',
    lire: () => simple('gov_10dd_edpt1', { ...APU, na_item: 'GD', unit: 'MIO_EUR' }, milliards) },
  { id: 'dette-pib-annuelle', titre: 'Dette publique rapportée au PIB, en fin d’année', unite: '% du PIB', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10dd_edpt1',
    lire: () => simple('gov_10dd_edpt1', { ...APU, na_item: 'GD', unit: 'PC_GDP' }) },
  { id: 'deficit', titre: 'Déficit public', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10dd_edpt1', note: 'Un nombre positif est un déficit.',
    lire: () => simple('gov_10dd_edpt1', { ...APU, na_item: 'B9', unit: 'MIO_EUR' }, oppose) },
  { id: 'deficit-pib', titre: 'Déficit public rapporté au PIB', unite: '% du PIB', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10dd_edpt1', note: 'Un nombre positif est un déficit.',
    lire: () => simple('gov_10dd_edpt1', { ...APU, na_item: 'B9', unit: 'PC_GDP' }, (v) => (v === 0 ? 0 : -v)) },
  { id: 'interets', titre: 'Intérêts de la dette publique', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10dd_edpt1', note: 'Toutes administrations publiques : État, Sécurité sociale, collectivités.',
    lire: () => simple('gov_10dd_edpt1', { ...APU, na_item: 'D41PAY', unit: 'MIO_EUR' }, milliards) },
  { id: 'depenses-publiques', titre: 'Dépenses publiques totales', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10a_main',
    lire: () => simple('gov_10a_main', { ...APU, na_item: 'TE', unit: 'MIO_EUR' }, milliards) },
  { id: 'recettes-publiques', titre: 'Recettes publiques totales', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10a_main',
    lire: () => simple('gov_10a_main', { ...APU, na_item: 'TR', unit: 'MIO_EUR' }, milliards) },
  { id: 'pib', titre: 'Produit intérieur brut, en euros courants', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'nama_10_gdp',
    lire: () => simple('nama_10_gdp', { geo: 'FR', na_item: 'B1GQ', unit: 'CP_MEUR' }, milliards) },
  { id: 'population', titre: 'Population au 1er janvier', unite: 'habitants', frequence: 'annuelle', source: 'Eurostat', jeu: 'demo_pjan',
    lire: () => simple('demo_pjan', { geo: 'FR', sex: 'T', age: 'TOTAL' }) },
  { id: 'taux-10-ans', titre: 'Taux d’emprunt de la France à 10 ans, moyenne du mois', unite: '%', frequence: 'mensuelle', source: 'BCE', jeu: 'IRS.M.FR.L.L40.CI.0000.EUR.N.Z',
    lire: async () => ({ points: await tauxBce('FR') }) },
  { id: 'ecart-allemagne', titre: 'Écart de taux à 10 ans entre la France et l’Allemagne', unite: 'points', frequence: 'mensuelle', source: 'BCE', jeu: 'IRS', note: 'Calcul : taux français moins taux allemand.',
    lire: async () => {
      const [fr, de] = await Promise.all([tauxBce('FR'), tauxBce('DE')]);
      const allemand = new Map(de.map((p) => [p.date, p.valeur]));
      return { points: fr.filter((p) => allemand.has(p.date)).map((p) => ({ date: p.date, valeur: Math.round((p.valeur - allemand.get(p.date)) * 100) / 100 })) };
    } },
  { id: 'dette-europe', titre: 'Dette publique des pays de l’Union européenne', unite: '% du PIB', frequence: 'trimestrielle', source: 'Eurostat', jeu: 'gov_10q_ggdebt', forme: 'classement',
    lire: async () => {
      const r = await eurostat('gov_10q_ggdebt', { sector: 'S13', na_item: 'GD', unit: 'PC_GDP', lastTimePeriod: 1 });
      const date = dernier(r.lignes);
      return { date, maj: r.maj, points: r.lignes.filter((l) => l.time === date && PAYS[l.geo]).map((l) => ({ code: l.geo, nom: PAYS[l.geo], valeur: l.valeur })).sort((a, b) => b.valeur - a.valeur) };
    } },
  { id: 'dette-par-administration', titre: 'Qui porte la dette publique', unite: 'Md€', frequence: 'trimestrielle', source: 'Eurostat', jeu: 'gov_10q_ggdebt', forme: 'classement', note: 'Avant déduction de ce que les administrations se doivent entre elles : la somme dépasse la dette totale.',
    lire: async () => {
      const r = await eurostat('gov_10q_ggdebt', { geo: 'FR', sector: Object.keys(SECTEURS), na_item: 'GD', unit: 'MIO_EUR', lastTimePeriod: 1 });
      const date = dernier(r.lignes);
      return { date, maj: r.maj, points: r.lignes.filter((l) => l.time === date).map((l) => ({ code: l.sector, nom: SECTEURS[l.sector], valeur: milliards(l.valeur) })).sort((a, b) => b.valeur - a.valeur) };
    } },
  { id: 'depenses-par-fonction', titre: 'À quoi servent les dépenses publiques', unite: 'Md€', frequence: 'annuelle', source: 'Eurostat', jeu: 'gov_10a_exp', forme: 'classement',
    lire: async () => {
      const r = await eurostat('gov_10a_exp', { ...APU, na_item: 'TE', unit: 'MIO_EUR', cofog99: Object.keys(FONCTIONS), lastTimePeriod: 3 });
      const annees = [...new Set(r.lignes.map((l) => l.time))].sort().reverse();
      const date = annees.find((a) => r.lignes.filter((l) => l.time === a).length === 10);
      return { date, maj: r.maj, points: r.lignes.filter((l) => l.time === date).map((l) => ({ code: l.cofog99, nom: FONCTIONS[l.cofog99], valeur: milliards(l.valeur) })).sort((a, b) => b.valeur - a.valeur) };
    } },
];

fs.mkdirSync(dossier, { recursive: true });
const index = [];
let echecs = 0;
for (const { lire, ...fiche } of CATALOGUE) {
  const fichier = path.join(dossier, `${fiche.id}.json`);
  const ancien = fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')) : null;
  let serie = ancien;
  try {
    const lu = await lire();
    const valide = lu.points.length > 0 && lu.points.every((p) => Number.isFinite(p.valeur));
    if (!valide || (ancien && lu.points.length < ancien.points.length * 0.9)) throw new Error(`réponse incomplète (${lu.points.length} points)`);
    const { points, ...reste } = lu;
    serie = { ...fiche, forme: fiche.forme || 'temps', ...reste, points };
    fs.writeFileSync(fichier, `${JSON.stringify(serie)}\n`);
    console.log(`✓ ${fiche.id} : ${points.length} points, jusqu'à ${serie.date || points.at(-1).date}`);
  } catch (e) {
    echecs += 1;
    console.error(`✗ ${fiche.id} : ${e.message}${ancien ? ' (ancien fichier conservé)' : ''}`);
  }
  if (serie) index.push(fiche.id);
}

/** Dernière valeur et valeur un an plus tôt : de quoi afficher la page sans charger les séries complètes. */
function resume(serie) {
  const { points, ...fiche } = serie;
  if (serie.forme !== 'temps') return { ...fiche, nombre: points.length, premier: points[0] };
  const fin = points.at(-1);
  const annee = String(Number(fin.date.slice(0, 4)) - 1);
  return { ...fiche, nombre: points.length, debut: points[0].date, dernier: fin, unAnAvant: points.find((p) => p.date === annee + fin.date.slice(4)) || null };
}
const lireSerie = (id) => JSON.parse(fs.readFileSync(path.join(dossier, `${id}.json`), 'utf8'));
fs.writeFileSync(path.join(dossier, 'resume.json'), `${JSON.stringify(index.map((id) => resume(lireSerie(id))), null, 1)}\n`);

/** Recale le compteur du site : historique, intérêts, et dette dès qu'un nouveau trimestre est publié. */
function majCompteur() {
  const fichier = path.join(dossier, '../debtData.json');
  const d = JSON.parse(fs.readFileSync(fichier, 'utf8'));
  const dette = lireSerie('dette-annuelle').points;
  const ratio = new Map(lireSerie('dette-pib-annuelle').points.map((p) => [p.date, p.valeur]));
  d.historicalData = dette.slice(-12).map((p) => ({ year: Number(p.date), debt: Math.round(p.valeur * 1000) * 1e6, gdpPercent: ratio.get(p.date) }));
  const interets = lireSerie('interets').points.at(-1);
  d.annualInterest = Math.round(interets.valeur * 1000) * 1e6;
  d.interestYear = Number(interets.date);
  d.interestPerSecond = Math.round(d.annualInterest / (365 * 86400));

  const trimestres = lireSerie('dette-trimestrielle').points;
  const fin = trimestres.at(-1);
  const [annee, t] = [Number(fin.date.slice(0, 4)), Number(fin.date.slice(-1))];
  const finTrimestre = new Date(Date.UTC(annee, t * 3, 0, 22));
  if (finTrimestre - new Date(d.referenceDate) > 40 * 86400_000) {
    const avant = trimestres.find((p) => p.date === `${annee - 1}-Q${t}`);
    d.referenceDate = finTrimestre.toISOString().replace('.000', '');
    d.referenceLabel = `fin ${['mars', 'juin', 'septembre', 'décembre'][t - 1]} ${annee}`;
    d.currentDebt = Math.round(fin.valeur * 1000) * 1e6;
    d.debtToGdpPercent = lireSerie('dette-pib-trimestrielle').points.at(-1).valeur;
    d.debtPerSecond = Math.round(((fin.valeur - avant.valeur) * 1e9) / (365 * 86400));
    d._sources = `Dette de Maastricht ${d.referenceLabel} : Insee, publiée par Eurostat (gov_10q_ggdebt). Population : Insee.`;
    console.log(`✓ compteur recalé sur ${d.referenceLabel}`);
  }
  fs.writeFileSync(fichier, `${JSON.stringify(d, null, 2)}\n`);
}
majCompteur();
if (echecs === CATALOGUE.length) process.exit(1);
