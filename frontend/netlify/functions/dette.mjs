import donnees from '../../src/data/debtData.json' with { type: 'json' };
import { reponseDette } from '../../src/data/estimation.js';

/** GET /api/v1/dette : la dette estimée au moment de l'appel. */
export default () => Response.json(reponseDette(donnees), {
  headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=10', 'Netlify-CDN-Cache-Control': 'public, max-age=10' },
});

export const config = { path: '/api/v1/dette', method: 'GET' };
