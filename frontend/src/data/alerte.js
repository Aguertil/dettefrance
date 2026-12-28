/** Alerte par e-mail : l'API est hébergée avec ScreenAPI (dépôt screenapi, /api/newsletter). */
const API = 'https://getscreenapi.com/api/newsletter';

/** action : 'subscribe' { email }, 'confirm' { token } ou 'unsubscribe' { token }. Lève une erreur lisible. */
export async function envoyerAlerte(action, donnees) {
  let reponse;
  try {
    // text/plain : requête simple, sans vérification CORS préalable
    reponse = await fetch(API, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ action, ...donnees }) });
  } catch {
    throw new Error('Le service ne répond pas. Réessayez dans quelques minutes.');
  }
  if (!reponse.ok) {
    const { error } = await reponse.json().catch(() => ({}));
    throw new Error(error || "L'opération a échoué. Réessayez dans quelques minutes.");
  }
}

/** Lit « #confirmer=… » ou « #desinscrire=… » dans l'adresse. Le jeton reste dans l'ancre : il n'est jamais envoyé au serveur du site. */
export function lireLien(ancre) {
  const m = /^#(confirmer|desinscrire)=([\w.-]{20,600})$/.exec(ancre || '');
  return m ? { action: m[1] === 'confirmer' ? 'confirm' : 'unsubscribe', token: m[2] } : null;
}
