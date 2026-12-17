/** Calcul partagé par l'API et le badge : dette officielle + temps écoulé × rythme d'un an. */
export function detteEstimee(d, maintenant = new Date()) {
  const secondes = Math.max(0, Math.floor((maintenant - new Date(d.referenceDate)) / 1000));
  return d.currentDebt + secondes * d.debtPerSecond;
}

export function reponseDette(d, maintenant = new Date()) {
  const dette = detteEstimee(d, maintenant);
  return {
    calcule_le: maintenant.toISOString(),
    dette_euros: dette,
    dette_milliards: Math.round(dette / 1e8) / 10,
    dette_par_habitant_euros: Math.round(dette / d.population),
    rythme_euros_par_seconde: d.debtPerSecond,
    nature: 'estimation',
    dernier_chiffre_officiel: {
      dette_euros: d.currentDebt,
      part_du_pib_pourcent: d.debtToGdpPercent,
      periode: d.referenceLabel,
      source: 'Insee, dette au sens de Maastricht',
    },
    methode: 'Dernier chiffre officiel, prolongé au rythme moyen observé sur un an.',
    licence: 'CC BY 4.0',
    citation: 'Source : dettefrancaise.fr, d’après l’Insee',
    documentation: 'https://dettefrancaise.fr/donnees',
  };
}

export function badge(d, { sombre = false, maintenant = new Date() } = {}) {
  const montant = (detteEstimee(d, maintenant) / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
  const [fond, encre, gris] = sombre ? ['#000', '#fff', '#b5b5b5'] : ['#fff', '#000', '#5c5c5c'];
  const jour = maintenant.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96" viewBox="0 0 360 96" role="img" aria-label="Dette publique de la France : ${montant} milliards d'euros">
<rect width="360" height="96" fill="${fond}"/><rect width="360" height="4" fill="${encre}"/><rect x=".5" y=".5" width="359" height="95" fill="none" stroke="${encre}"/>
<g font-family="Archivo,'Arial Narrow',Arial,sans-serif"><text x="16" y="28" font-size="13" fill="${gris}">Dette publique de la France, estimation</text>
<text x="16" y="62" font-size="32" font-weight="800" fill="${encre}">${montant} Md€</text>
<text x="16" y="83" font-size="12" fill="${gris}">${jour}, dettefrancaise.fr</text></g></svg>`;
}
