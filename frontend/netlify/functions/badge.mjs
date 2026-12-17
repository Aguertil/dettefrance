import donnees from '../../src/data/debtData.json' with { type: 'json' };
import { badge } from '../../src/data/estimation.js';

/** GET /badge.svg : image à intégrer (?theme=sombre). Régénérée toutes les heures. */
export default (requete) => {
  const sombre = new URL(requete.url).searchParams.get('theme') === 'sombre';
  return new Response(badge(donnees, { sombre }), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8', 'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600', 'Netlify-CDN-Cache-Control': 'public, max-age=3600', 'Netlify-Vary': 'query=theme',
    },
  });
};

export const config = { path: '/badge.svg', method: 'GET' };
