/**
 * Évolution mécanique du ratio dette / PIB.
 * Chaque année : ratio = ratio précédent ÷ (1 + croissance en valeur) + déficit (en % du PIB).
 */
export function simuler({ ratio, deficit, croissance, annees }) {
  const suite = [ratio];
  for (let i = 0; i < annees; i += 1) suite.push(suite[i] / (1 + croissance / 100) + deficit);
  return suite;
}
