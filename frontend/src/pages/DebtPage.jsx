import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
const HistoricalChart = lazy(() => import('../components/HistoricalChart'));
import { usePageMeta, SITE_URL, BRAND } from '../seo/usePageMeta';
import debtData from '../data/debtData.json';
import presidentsData from '../data/presidentsData.json';
import { useLiveDebt } from '../hooks/useLiveDebt';
import { euros, milliards, nombre } from '../data/format';
import { articlesPublies } from '../data/articles';
import { ArticleCarte, ArticleCourt } from '../components/ArticleTeaser';
import Calculator from '../components/Calculator';
import Alerte from '../components/Alerte';

// Le chiffre est découpé en groupes de trois : les deux derniers bougent chaque seconde
function Compteur({ valeur }) {
  const texte = nombre(Math.floor(valeur));
  const groupes = texte.split(/\s|\u202f|\u00a0/);
  const vifs = groupes.length - 2;
  return (
    <p className="une__chiffre" aria-label={`${texte} euros`}>
      <span aria-hidden="true">
        {groupes.map((g, i) => <span key={i} className={i >= vifs ? 'groupe vif' : 'groupe'}>{g}</span>)}
        <span className="euro">€</span>
      </span>
    </p>
  );
}

// Questions posées sur Google (« dette de la France en direct », « par habitant », « depuis Macron »…)
function questionsFrequentes() {
  const macron = (presidentsData.presidents || []).find((p) => p.name === 'Emmanuel Macron');
  const parHabitant = euros(debtData.currentDebt / debtData.population);
  const q = [
    {
      question: 'À combien s\'élève la dette de la France aujourd\'hui ?',
      reponse: `Selon l'Insee, la dette publique de la France atteignait ${milliards(debtData.currentDebt)} ${debtData.referenceLabel}, soit ${String(debtData.debtToGdpPercent.toFixed(1)).replace('.', ',')} % du PIB. Le compteur en haut de cette page prolonge ce chiffre à la seconde près, au rythme moyen de la dernière année.`,
    },
    {
      question: 'Quelle est la dette de la France par habitant ?',
      reponse: `Environ ${parHabitant} par habitant ${debtData.referenceLabel} (${milliards(debtData.currentDebt)} pour ${nombre(debtData.population)} habitants). Le compteur « Par habitant » ci-dessus se met à jour en temps réel.`,
    },
    {
      question: 'Comment fonctionne ce compteur de la dette en temps réel ?',
      reponse: `Il part du dernier chiffre officiel de l'Insee (${debtData.referenceLabel}) et ajoute environ ${nombre(debtData.debtPerSecond)} € par seconde, le rythme moyen observé sur un an. C'est une estimation : le chiffre officiel suivant peut être un peu plus haut ou plus bas.`,
    },
    {
      question: 'Quand le chiffre officiel est-il mis à jour ?',
      reponse: 'L\'Insee publie la dette publique chaque trimestre, environ trois mois après la fin du trimestre. Le compteur est recalé sur chaque nouvelle publication.',
    },
  ];
  if (macron) {
    q.push({
      question: 'De combien la dette a-t-elle augmenté depuis 2017 ?',
      reponse: `D'environ ${milliards(macron.debtIncrease)} entre l'arrivée d'Emmanuel Macron (${milliards(macron.debtStart)}) et ${debtData.referenceLabel} (${milliards(macron.debtEnd)}), selon les séries de l'Insee.`,
      lien: { to: '/blog/comparaison-dette-presidents-30-ans', texte: 'La comparaison président par président' },
    });
  }
  return q;
}

export default function DebtPage() {
  const faq = questionsFrequentes();
  usePageMeta({
    title: 'Dette de la France en direct : compteur en temps réel',
    description: `Combien vaut la dette de la France à cette seconde ? Compteur en temps réel : ${(debtData.currentDebt / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} milliards d'euros ${debtData.referenceLabel}, ${debtData.debtToGdpPercent.toLocaleString('fr-FR')} % du PIB (Insee). Dette par habitant, par président, intérêts.`,
    path: '/',
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, url: `${SITE_URL}/`, inLanguage: 'fr-FR' },
      { '@context': 'https://schema.org', '@type': 'Organization', name: BRAND, url: `${SITE_URL}/`, logo: `${SITE_URL}/icon-512.png` },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.reponse } })),
      },
    ],
  });

  const dette = useLiveDebt();
  const articles = articlesPublies();
  const [principal, ...autres] = articles;

  return (
    <div className="conteneur">
      <section className="une" aria-labelledby="titre-une">
        <h1 id="titre-une" className="visuellement-cache">Dette de la France en direct : compteur en temps réel</h1>
        <Compteur valeur={dette} />
        <div className="une__grille">
          <div>
            <p className="une__chapo">
              C'est la dette publique de la France estimée à cette seconde. Elle augmente d'environ {nombre(debtData.debtPerSecond)} € chaque seconde.
            </p>
            <p className="source">
              Estimation : dette au sens de Maastricht publiée par l'Insee pour {debtData.referenceLabel} ({milliards(debtData.currentDebt)}),
              prolongée au rythme moyen observé sur la dernière année. Le chiffre officiel suivant peut être plus haut ou plus bas.
            </p>
          </div>
          <ul className="chiffres" aria-label="Repères">
            <li><span className="chiffres__libelle">Par habitant</span><span className="chiffres__valeur">{euros(dette / debtData.population)}</span></li>
            <li><span className="chiffres__libelle">Dette rapportée au PIB, {debtData.referenceLabel}</span><span className="chiffres__valeur">{String(debtData.debtToGdpPercent.toFixed(1)).replace('.', ',')} %</span></li>
            <li><span className="chiffres__libelle">Intérêts payés en {debtData.interestYear}</span><span className="chiffres__valeur">{milliards(debtData.annualInterest)}</span></li>
            <li><span className="chiffres__libelle">Intérêts par seconde</span><span className="chiffres__valeur">{euros(debtData.interestPerSecond)}</span></li>
          </ul>
        </div>
      </section>

      {principal && (
        <section className="section" aria-labelledby="titre-articles">
          <h2 id="titre-articles" className="section__titre">À lire</h2>
          <div className="a-la-une">
            <ArticleCarte article={principal} titreNiveau={3} />
            <div className="a-la-une__liste">
              {autres.slice(0, 4).map((a) => <ArticleCourt key={a.slug} article={a} />)}
            </div>
          </div>
        </section>
      )}

      <Alerte />

      <section className="section deux-colonnes" aria-label="Évolution et calcul">
        <div>
          <h2 className="section__titre">Douze ans de dette</h2>
          <Suspense fallback={<div className="graphique-attente" style={{ minHeight: 320 }} />}><HistoricalChart data={debtData.historicalData} /></Suspense>
        </div>
        <div>
          <h2 className="section__titre">Votre part des intérêts</h2>
          <p className="note" style={{ marginTop: -8, marginBottom: 20 }}>
            Combien représentent, pour votre foyer, les intérêts payés en {debtData.interestYear} sur la dette publique ?
          </p>
          <Calculator annualInterest={debtData.annualInterest} population={debtData.population} />
        </div>
      </section>

      <section className="section" aria-labelledby="titre-comprendre">
        <h2 id="titre-comprendre" className="section__titre">Comprendre la dette publique</h2>
        <div className="questions">
          <div>
            <h3>De quoi parle-t-on ?</h3>
            <p>De tout ce que doivent l'État, les collectivités locales et la Sécurité sociale. C'est la définition européenne, dite « de Maastricht », qui permet de comparer les pays.</p>
          </div>
          <div>
            <h3>Pourquoi augmente-t-elle ?</h3>
            <p>Chaque année où les dépenses publiques dépassent les recettes, l'État emprunte la différence. Ce déficit s'ajoute à la dette existante, et les intérêts aussi.</p>
          </div>
          <div>
            <h3>Est-ce grave ?</h3>
            <p>Les économistes en débattent : pour les uns, une dette élevée menace les finances futures ; pour les autres, elle finance des investissements utiles. Les traités européens fixent un repère à 60 % du PIB.</p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="titre-faq">
        <h2 id="titre-faq" className="section__titre">Questions fréquentes</h2>
        <div className="questions">
          {faq.map((f) => (
            <div key={f.question}>
              <h3>{f.question}</h3>
              <p>{f.reponse}{f.lien && <> <Link to={f.lien.to}>{f.lien.texte}</Link>.</>}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
