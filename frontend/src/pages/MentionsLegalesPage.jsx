import { Link } from 'react-router-dom';
import { usePageMeta } from '../seo/usePageMeta';
import { EDITEUR, HEBERGEUR, MAJ_LEGALE } from '../data/editeur';

export default function MentionsLegalesPage() {
  usePageMeta({
    title: 'Mentions légales',
    description: "Éditeur, directeur de la publication, hébergeur, sources et conditions de réutilisation du site dettefrancaise.fr.",
    path: '/mentions-legales',
  });
  return (
    <div className="conteneur">
      <h1 className="titre-page">Mentions légales</h1>
      <div className="corps">
        <h2>Éditeur du site</h2>
        <p>
          Le site dettefrancaise.fr est édité par {EDITEUR.nom}, {EDITEUR.forme}, {EDITEUR.immatriculation}.
          Siège : {EDITEUR.adresse}. TVA intracommunautaire : {EDITEUR.tva}.
        </p>
        <p>Directeur de la publication : {EDITEUR.directeur}.</p>
        <p>Contact : <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>.</p>
        <h2>Hébergeur</h2>
        <p>{HEBERGEUR}. <a href="https://www.netlify.com">netlify.com</a></p>
        <h2>Indépendance</h2>
        <p>Le site n'est lié ni à l'État, ni à l'Insee, ni à un parti politique. Il ne reçoit aucun financement politique.</p>
        <h2>Chiffres et sources</h2>
        <p>
          Les chiffres officiels viennent de l'Insee, d'Eurostat et de la Banque centrale européenne. Le montant affiché par le compteur
          est une estimation : il prolonge le dernier chiffre de l'Insee au rythme moyen de la dernière année. Il n'a pas de valeur officielle.
        </p>
        <h2>Signaler une erreur, exercer un droit de réponse</h2>
        <p>
          Si un chiffre est faux, ou si vous êtes cité sur le site et souhaitez répondre, écrivez
          à <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a> en indiquant l'adresse de la page.
        </p>
        <h2>Réutilisation</h2>
        <p>
          Les textes et les graphiques peuvent être cités en indiquant la source et un lien vers la page. Le compteur, le badge et les données
          à intégrer sont proposés sur la page <Link to="/donnees">Données</Link>.
        </p>
        <p>Le traitement des données personnelles est décrit dans la <Link to="/confidentialite">politique de confidentialité</Link>.</p>
        <p className="source">Page mise à jour le {MAJ_LEGALE}.</p>
      </div>
    </div>
  );
}
