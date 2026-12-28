import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { envoyerAlerte } from '../data/alerte';

export default function Alerte() {
  const id = useId();
  const [email, setEmail] = useState('');
  const [etat, setEtat] = useState('saisie'); // saisie, envoi, envoye
  const [erreur, setErreur] = useState('');

  const inscrire = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErreur('Indiquez une adresse e-mail valide.'); return; }
    setErreur('');
    setEtat('envoi');
    try {
      await envoyerAlerte('subscribe', { email: email.trim() });
      setEtat('envoye');
    } catch (err) {
      setErreur(err.message);
      setEtat('saisie');
    }
  };

  return (
    <section className="section alerte" aria-labelledby={`${id}-titre`}>
      <div>
        <h2 id={`${id}-titre`} className="section__titre">Le prochain chiffre, par <span style={{ whiteSpace: 'nowrap' }}>e-mail</span></h2>
        <p className="note">L'Insee publie la dette publique quatre fois par an. Recevez le nouveau montant et ce qui a changé, à chaque publication.</p>
      </div>
      {etat === 'envoye' ? (
        <p className="alerte__ok" role="status">Vérifiez votre boîte mail : cliquez sur le lien reçu pour confirmer votre inscription.</p>
      ) : (
        <form className="calcul" onSubmit={inscrire} noValidate>
          <label htmlFor={`${id}-email`}>Adresse e-mail</label>
          <input id={`${id}-email`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(erreur)} aria-describedby={erreur ? `${id}-erreur` : undefined} />
          {erreur && <p id={`${id}-erreur`} className="calcul__erreur" role="alert">{erreur}</p>}
          <button type="submit" className="bouton" disabled={etat === 'envoi'} data-umami-event="alerte-inscription">
            {etat === 'envoi' ? 'Envoi en cours' : "S'inscrire"}
          </button>
          <p className="source">Quatre e-mails par an. Désinscription en un clic. <Link to="/confidentialite">Confidentialité</Link></p>
        </form>
      )}
    </section>
  );
}
