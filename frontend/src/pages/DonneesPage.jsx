import { lazy, Suspense, useEffect, useState } from 'react';
import { usePageMeta, SITE_URL, BRAND } from '../seo/usePageMeta';
import resume from '../data/series/resume.json';
import europe from '../data/series/dette-europe.json';
import fonctions from '../data/series/depenses-par-fonction.json';
import administrations from '../data/series/dette-par-administration.json';
import debtData from '../data/debtData.json';
import { periode, valeurSerie } from '../data/format';
import { simuler } from '../data/simulation';

const SerieChart = lazy(() => import('../components/SerieChart'));
const temporelles = resume.filter((s) => s.forme === 'temps');
const API = `${SITE_URL}/api/v1`;
const WIDGET = `<iframe src="${SITE_URL}/widget.html" title="Compteur de la dette publique française" width="100%" height="130" style="border:0;max-width:640px" loading="lazy"></iframe>`;
const BADGE = `<a href="${SITE_URL}/"><img src="${SITE_URL}/badge.svg" width="360" height="96" alt="Dette publique de la France, dettefrancaise.fr"></a>`;

function variation(s) {
  if (!s.unAnAvant) return '';
  const ecart = s.dernier.valeur - s.unAnAvant.valeur;
  const unite = s.unite === '% du PIB' ? 'points' : s.unite === '%' ? 'point' : s.unite;
  const texte = valeurSerie(Math.abs(ecart), s.unite).replace(s.unite, unite);
  return `${ecart < 0 ? '−' : '+'}${texte}`;
}

function Classement({ serie, accent = [] }) {
  const max = Math.max(...serie.points.map((p) => p.valeur));
  return (
    <ol className="classement">
      {serie.points.map((p) => (
        <li key={p.code} className={accent.includes(p.code) ? 'classement__accent' : undefined}>
          <span className="classement__nom">{p.nom}</span>
          <span className="classement__valeur">{valeurSerie(p.valeur, serie.unite)}</span>
          <span className="barre" aria-hidden="true"><span style={{ width: `${(p.valeur / max) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  );
}

function Explorateur() {
  const [id, setId] = useState('dette-pib-trimestrielle');
  const [serie, setSerie] = useState(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    let actif = true;
    fetch(`/api/v1/series/${id}.json`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((s) => { if (actif) { setSerie(s); setErreur(false); } })
      .catch(() => { if (actif) setErreur(true); });
    return () => { actif = false; };
  }, [id]);
  const attente = <div className="graphique-attente" style={{ minHeight: 360 }} />;
  const fiche = temporelles.find((s) => s.id === id);
  return (
    <>
      <div className="calcul" style={{ maxWidth: 560 }}>
        <label htmlFor="serie">Série à afficher</label>
        <select id="serie" value={id} onChange={(e) => setId(e.target.value)}>
          {temporelles.map((s) => <option key={s.id} value={s.id}>{s.titre}</option>)}
        </select>
      </div>
      {erreur
        ? <p className="note" role="alert">Le graphique n'a pas pu être chargé. Vous pouvez télécharger la série dans le tableau ci-dessous.</p>
        : serie ? <Suspense fallback={attente}><SerieChart serie={serie} /></Suspense> : attente}
      <p className="source">En {fiche.unite}. Source : {fiche.source}.{fiche.note ? ` ${fiche.note}` : ''}</p>
    </>
  );
}

function Simulateur() {
  const [deficit, setDeficit] = useState('5');
  const [croissance, setCroissance] = useState('2');
  const depart = Number(debtData.referenceDate.slice(0, 4));
  const lire = (t) => Number(String(t).replace(',', '.'));
  const [d, c] = [lire(deficit), lire(croissance)];
  const valide = deficit !== '' && croissance !== '' && d >= -10 && d <= 20 && c >= -10 && c <= 20;
  const suite = valide ? simuler({ ratio: debtData.debtToGdpPercent, deficit: d, croissance: c, annees: 10 }) : null;
  return (
    <div className="calcul">
      <label htmlFor="deficit">Déficit public chaque année, en % du PIB</label>
      <input id="deficit" inputMode="decimal" value={deficit} onChange={(e) => setDeficit(e.target.value)} />
      <label htmlFor="croissance">Croissance du PIB chaque année, inflation comprise, en %</label>
      <input id="croissance" inputMode="decimal" value={croissance} onChange={(e) => setCroissance(e.target.value)} />
      <div className="calcul__resultat" aria-live="polite">
        {suite ? (
          <>
            <p style={{ margin: 0 }}>Dette en {depart + 10}</p>
            <p className="simulateur__chiffre">{valeurSerie(suite.at(-1), '% du PIB')}</p>
            <p className="source">Dans cinq ans : {valeurSerie(suite[5], '% du PIB')}. Aujourd'hui : {valeurSerie(suite[0], '% du PIB')}.</p>
          </>
        ) : <p className="calcul__erreur" style={{ margin: 0 }}>Indiquez deux nombres entre −10 et 20.</p>}
      </div>
    </div>
  );
}

function Extrait({ titre, code }) {
  const [etat, setEtat] = useState('');
  const copier = async () => {
    try { await navigator.clipboard.writeText(code); setEtat('Copié'); } catch { setEtat('Sélectionnez le texte pour le copier'); }
  };
  return (
    <div className="extrait">
      <div className="extrait__haut"><h3>{titre}</h3><button type="button" className="bouton-texte" onClick={copier}>Copier</button><span role="status">{etat}</span></div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}

export default function DonneesPage() {
  usePageMeta({
    title: 'Données de la dette publique : séries, API gratuite et widget',
    description: `${resume.length} séries officielles sur la dette française à télécharger en CSV ou JSON : dette, déficit, intérêts, taux à 10 ans, comparaison européenne. API gratuite sans clé et compteur à intégrer sur votre site.`,
    path: '/donnees',
    jsonLd: resume.map((s) => ({
      '@context': 'https://schema.org', '@type': 'Dataset', name: s.titre, inLanguage: 'fr-FR', isAccessibleForFree: true,
      description: `${s.titre}, France, en ${s.unite}. Série ${s.frequence} publiée par ${s.source}, au format CSV et JSON.`,
      url: `${SITE_URL}/donnees`, license: 'https://creativecommons.org/licenses/by/4.0/', creator: { '@type': 'Organization', name: BRAND, url: `${SITE_URL}/` },
      distribution: [['application/json', 'json'], ['text/csv', 'csv']].map(([encodingFormat, ext]) => ({ '@type': 'DataDownload', encodingFormat, contentUrl: `${API}/series/${s.id}.${ext}` })),
    })),
  });

  return (
    <div className="conteneur">
      <h1 className="titre-page">Les chiffres, en libre-service</h1>
      <p className="chapo">
        {resume.length} séries officielles sur la dette et les comptes publics. Consultez-les ici, téléchargez-les ou affichez-les sur votre site. C'est gratuit et sans inscription.
      </p>

      <section className="section" aria-labelledby="t-evolution">
        <h2 id="t-evolution" className="section__titre">L'évolution, série par série</h2>
        <Explorateur />
      </section>

      <section className="section" aria-labelledby="t-series">
        <h2 id="t-series" className="section__titre">Télécharger les séries</h2>
        <div className="tableau-defile">
          <table className="tableau tableau--series">
            <thead><tr><th>Série</th><th className="nombre">Dernière valeur</th><th className="nombre">Sur un an</th><th>Source</th><th>Fichiers</th></tr></thead>
            <tbody>
              {resume.map((s) => (
                <tr key={s.id}>
                  <td><span className="tableau__nom">{s.titre}</span><span className="tableau__sous">{s.forme === 'temps' ? `${periode(s.dernier.date)}, depuis ${s.debut.slice(0, 4)}` : periode(s.date)}</span></td>
                  <td className="nombre">{s.forme === 'temps' ? valeurSerie(s.dernier.valeur, s.unite) : `${s.nombre} lignes`}</td>
                  <td className="nombre">{s.forme === 'temps' ? variation(s) : ''}</td>
                  <td>{s.source}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <a href={`/api/v1/series/${s.id}.csv`} aria-label={`${s.titre}, en CSV`} data-umami-event="telecharger-csv">CSV</a>{' '}
                    <a href={`/api/v1/series/${s.id}.json`} aria-label={`${s.titre}, en JSON`} style={{ marginLeft: 10 }}>JSON</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section deux-colonnes" aria-label="Comparaisons">
        <div>
          <h2 className="section__titre">La dette dans l'Union européenne</h2>
          <Classement serie={europe} accent={['FR']} />
          <p className="source">En % du PIB, {periode(europe.date)}. Source : Eurostat.</p>
        </div>
        <div>
          <h2 className="section__titre">À quoi sert l'argent public</h2>
          <Classement serie={fonctions} />
          <p className="source">Dépenses de toutes les administrations en {fonctions.date}. Source : Eurostat.</p>
          <h2 className="section__titre" style={{ marginTop: 44 }}>Qui porte la dette</h2>
          <Classement serie={administrations} />
          <p className="source">{periode(administrations.date)}. {administrations.note} Source : Eurostat.</p>
        </div>
      </section>

      <section className="section deux-colonnes" aria-labelledby="t-simu">
        <div>
          <h2 id="t-simu" className="section__titre">Et dans dix ans ?</h2>
          <p className="note">
            Choisissez un déficit et une croissance : le calcul montre où irait la dette rapportée au PIB. Ce n'est pas une prévision, mais un calcul volontairement simple.
            Chaque année, la dette est divisée par la croissance du PIB, puis on ajoute le déficit. Le repère européen est un déficit de 3 % et une dette de 60 %.
          </p>
        </div>
        <Simulateur />
      </section>

      <section className="section" aria-labelledby="t-reutiliser">
        <h2 id="t-reutiliser" className="section__titre">Utiliser ces données sur votre site</h2>
        <div className="reutiliser">
          <Extrait titre="Le compteur en direct" code={WIDGET} />
          <div><h3 className="reutiliser__apercu">Aperçu</h3><iframe src="/widget.html" title="Aperçu du compteur" width="100%" height="130" style={{ border: 0, maxWidth: 640 }} loading="lazy" /></div>
          <Extrait titre="Le badge, mis à jour chaque heure" code={BADGE} />
          <div><h3 className="reutiliser__apercu">Aperçu</h3><img src="/badge.svg" width="360" height="96" alt="Badge : dette publique de la France" loading="lazy" style={{ maxWidth: '100%', height: 'auto' }} /></div>
        </div>
        <p className="note">Pour un fond noir, ajoutez <code>?theme=sombre</code> à l'adresse du compteur ou du badge.</p>

        <h3 className="reutiliser__api">L'API</h3>
        <div className="tableau-defile">
          <table className="tableau">
            <thead><tr><th>Adresse</th><th>Contenu</th></tr></thead>
            <tbody>
              <tr><td><a href="/api/v1/dette"><code>/api/v1/dette</code></a></td><td>La dette estimée à l'instant, par habitant, et le dernier chiffre officiel</td></tr>
              <tr><td><a href="/api/v1/index.json"><code>/api/v1/index.json</code></a></td><td>La liste des séries, avec leur dernière valeur</td></tr>
              <tr><td><code>/api/v1/series/dette-annuelle.json</code></td><td>Une série complète. Remplacez <code>.json</code> par <code>.csv</code> pour un tableur</td></tr>
              <tr><td><a href="/api/v1/tout.json"><code>/api/v1/tout.json</code></a></td><td>Toutes les séries en un seul fichier</td></tr>
              <tr><td><a href="/api/v1/openapi.json"><code>/api/v1/openapi.json</code></a></td><td>La description technique, pour les outils et les assistants IA</td></tr>
            </tbody>
          </table>
        </div>
        <Extrait titre="Exemple en JavaScript" code={`const d = await fetch('${API}/dette').then((r) => r.json());\nconsole.log(d.dette_milliards, 'milliards d’euros');`} />
      </section>

      <section className="section" aria-labelledby="t-conditions">
        <h2 id="t-conditions" className="section__titre">Conditions et méthode</h2>
        <div className="questions">
          <div><h3>Que faut-il citer ?</h3><p>Écrivez « Source : dettefrancaise.fr, d'après Eurostat, l'Insee et la BCE », avec un lien si possible. L'usage commercial est permis, sous licence <a href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>.</p></div>
          <div><h3>D'où viennent les chiffres ?</h3><p>Ils sont lus directement chez Eurostat et à la Banque centrale européenne, chaque semaine. Rien n'est recopié d'un autre site. Les séries françaises d'Eurostat sont transmises par l'Insee : les deux peuvent différer d'un dixième de point.</p></div>
          <div><h3>Qu'est-ce qui est estimé ?</h3><p>Seuls le compteur et le badge le sont : ils prolongent le dernier chiffre officiel au rythme d'un an. Les séries à télécharger ne contiennent aucune estimation du site.</p></div>
        </div>
      </section>
    </div>
  );
}
