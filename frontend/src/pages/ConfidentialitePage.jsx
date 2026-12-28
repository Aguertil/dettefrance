import { usePageMeta } from '../seo/usePageMeta';
import { EDITEUR, MAJ_LEGALE } from '../data/editeur';

export default function ConfidentialitePage() {
  usePageMeta({
    title: 'Politique de confidentialité',
    description: "Statistiques sans cookies, alerte par e-mail, prestataires, durées de conservation et droits : ce que dettefrancaise.fr fait de vos données.",
    path: '/confidentialite',
  });
  return (
    <div className="conteneur">
      <h1 className="titre-page">Confidentialité</h1>
      <div className="corps">
        <p>
          Le site se consulte sans compte, sans cookie et sans publicité. Le responsable du traitement des données
          est {EDITEUR.nom}, {EDITEUR.adresse}. Contact : <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>.
        </p>
        <h2>Statistiques de visite</h2>
        <p>
          Nous comptons les pages vues, le site d'où vient la visite, le type d'appareil, le pays et les clics sur quelques boutons. Deux outils
          servent à cela : Umami, dont les données sont hébergées dans l'Union européenne, et un compteur interne de {EDITEUR.nom}. Aucun
          des deux ne dépose de cookie. Le compteur interne n'enregistre pas l'adresse IP : il en tire une empreinte qui change chaque jour.
        </p>
        <p>
          Base légale : notre intérêt légitime à mesurer l'audience du site. Conservation : 400 jours au plus pour le compteur interne.
          Vous pouvez refuser d'être compté en ouvrant une fois le site avec <a href="/?moi=1">ce lien</a>. Le choix est gardé dans votre navigateur.
        </p>
        <h2>Alerte par e-mail</h2>
        <p>
          Si vous vous inscrivez, votre adresse sert uniquement à vous envoyer le nouveau chiffre de la dette à chaque publication trimestrielle de
          l'Insee. Elle n'est enregistrée qu'après votre confirmation, par le lien reçu par e-mail.
        </p>
        <p>
          Base légale : votre consentement. Conservation : jusqu'à votre désinscription, possible en un clic dans chaque message. L'adresse est
          alors supprimée. Elle n'est ni vendue, ni louée, ni transmise à des annonceurs.
        </p>
        <h2>Prestataires</h2>
        <ul>
          <li>Hébergement du site : Netlify (États-Unis), qui reçoit les données techniques de connexion, dont l'adresse IP.</li>
          <li>Statistiques : Umami, avec des données dans l'Union européenne.</li>
          <li>Compteur interne et alerte par e-mail : Render, avec des serveurs à Francfort, et Neon pour la base de données (États-Unis).</li>
          <li>Envoi des e-mails : Resend (États-Unis).</li>
          <li>Polices de caractères : Google Fonts, qui reçoit votre adresse IP au chargement des pages.</li>
        </ul>
        <p>
          Quand des données sortent de l'Union européenne, le transfert est encadré par les outils prévus par le RGPD : clauses contractuelles
          types ou Data Privacy Framework.
        </p>
        <h2>Vos droits</h2>
        <p>
          Vous pouvez demander l'accès à vos données, leur correction, leur effacement, leur portabilité ou la limitation de leur usage, vous y
          opposer, et retirer votre consentement à tout moment. Écrivez à <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a> : nous
          répondons sous un mois. Vous pouvez aussi saisir la <a href="https://www.cnil.fr">CNIL</a>.
        </p>
        <p className="source">Page mise à jour le {MAJ_LEGALE}.</p>
      </div>
    </div>
  );
}
