import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../seo/usePageMeta';
import { envoyerAlerte, lireLien } from '../data/alerte';

const TEXTES = {
  confirm: { titre: 'Confirmer votre inscription', bouton: 'Confirmer mon inscription', fait: "C'est confirmé. Vous recevrez le prochain chiffre de la dette dès sa publication par l'Insee." },
  unsubscribe: { titre: 'Vous désinscrire', bouton: 'Me désinscrire', fait: "C'est fait. Votre adresse est supprimée et vous ne recevrez plus d'alerte." },
};

/** Page ouverte depuis les e-mails. Le clic est demandé, car certaines messageries ouvrent les liens toutes seules. */
export default function AlertePage() {
  usePageMeta({
    title: 'Alerte par e-mail',
    description: "Confirmer ou arrêter l'alerte par e-mail de dettefrancaise.fr sur la dette publique.",
    path: '/alerte',
    noIndex: true,
  });
  const [lien, setLien] = useState(undefined); // undefined : pas encore lu (pré-rendu)
  const [etat, setEtat] = useState('attente');
  const [erreur, setErreur] = useState('');
  useEffect(() => { setLien(lireLien(window.location.hash)); }, []);

  const valider = async () => {
    setErreur('');
    setEtat('envoi');
    try {
      await envoyerAlerte(lien.action, { token: lien.token });
      setEtat('fait');
    } catch (err) {
      setErreur(err.message);
      setEtat('attente');
    }
  };

  const textes = lien && TEXTES[lien.action];
  return (
    <div className="conteneur">
      <h1 className="titre-page">{textes ? textes.titre : 'Alerte par e-mail'}</h1>
      {lien === null && <p className="chapo">Ce lien est incomplet. Ouvrez-le à nouveau depuis l'e-mail reçu.</p>}
      {textes && (etat === 'fait'
        ? <p className="chapo" role="status">{textes.fait}</p>
        : <button type="button" className="bouton" onClick={valider} disabled={etat === 'envoi'}>{textes.bouton}</button>)}
      {erreur && <p className="calcul__erreur" role="alert" style={{ marginTop: 16 }}>{erreur}</p>}
      <p style={{ marginTop: 32 }}><Link to="/">Voir la dette en direct</Link></p>
    </div>
  );
}
