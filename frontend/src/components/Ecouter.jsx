import { useEffect, useState } from 'react';

/** Texte lisible à voix haute : sans balises markdown, avec les abréviations développées. */
export function texteParle(markdown) {
  return markdown
    .replace(/^---+$/gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^#{1,6}\s*/gm, '').replace(/^\s*[-*>]\s+/gm, '').replace(/\*+/g, '')
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')
    .replace(/(\d)[\s\u202f\u00a0](?=\d{3}(\D|$))/g, '$1')
    .replace(/\s?Md€/g, ' milliards d’euros').replace(/\s?M€/g, ' millions d’euros').replace(/\s?€\/s/g, ' euros par seconde')
    .replace(/%/g, ' pour cent').replace(/€/g, ' euros').replace(/\bOAT\b/g, 'O A T').replace(/\bPIB\b/g, 'P I B')
    .replace(/[ \t]+/g, ' ').trim();
}

/** Découpe en phrases courtes : les navigateurs coupent les lectures trop longues. */
export const phrases = (texte) => texte.split(/\n+|(?<=[.!?…])\s+/).map((p) => p.trim()).filter(Boolean);

/** Lecture de l'article par la voix française du navigateur : gratuit, sans fichier audio, toujours à jour. */
export default function Ecouter({ titre, contenu }) {
  const [etat, setEtat] = useState('absent');
  useEffect(() => {
    const synthese = window.speechSynthesis;
    if (!synthese) return undefined;
    const verifier = () => { if (synthese.getVoices().some((v) => v.lang.startsWith('fr'))) setEtat((e) => (e === 'absent' ? 'pret' : e)); };
    verifier();
    synthese.addEventListener?.('voiceschanged', verifier);
    return () => { synthese.removeEventListener?.('voiceschanged', verifier); synthese.cancel(); };
  }, []);
  if (etat === 'absent') return null;

  const synthese = window.speechSynthesis;
  const lancer = () => {
    synthese.cancel();
    const voix = synthese.getVoices().filter((v) => v.lang.startsWith('fr'));
    const choisie = voix.find((v) => v.lang === 'fr-FR') || voix[0];
    const file = phrases(texteParle(`${titre}.\n${contenu}`));
    file.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = choisie.lang; u.voice = choisie;
      if (i === file.length - 1) u.onend = () => setEtat('pret');
      synthese.speak(u);
    });
    setEtat('lecture');
  };
  const action = { pret: ['Écouter l’article', lancer], lecture: ['Mettre en pause', () => { synthese.pause(); setEtat('pause'); }], pause: ['Reprendre', () => { synthese.resume(); setEtat('lecture'); }] }[etat];
  return (
    <p className="ecouter">
      <button type="button" className="bouton" onClick={action[1]} data-umami-event="ecouter-article">{action[0]}</button>
      {etat !== 'pret' && <button type="button" className="bouton-texte" onClick={() => { synthese.cancel(); setEtat('pret'); }}>Arrêter</button>}
    </p>
  );
}
