const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export const euros = (n) => `${nf.format(Math.round(n))} €`;
export const milliards = (n) => `${nf1.format(n / 1e9)} Md€`;
export const nombre = (n) => nf.format(n);

export function dateLongue(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** « 2026-Q2 » → « 2e trimestre 2026 », « 2026-11 » → « novembre 2026 », « 2025 » → « 2025 ». */
export function periode(date) {
  const [annee, reste] = date.split('-');
  if (!reste) return annee;
  if (reste.startsWith('Q')) return `${reste[1] === '1' ? '1er' : `${reste[1]}e`} trimestre ${annee}`;
  return `${MOIS[Number(reste) - 1]} ${annee}`;
}

export function valeurSerie(v, unite) {
  const decimales = { 'Md€': 1, '% du PIB': 1, '%': 2, points: 2 }[unite] ?? 0;
  return `${v.toLocaleString('fr-FR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} ${unite}`;
}
