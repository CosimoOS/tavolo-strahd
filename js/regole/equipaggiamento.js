/* Le dotazioni di partenza delle regole libere (SRD 5.1): un nome solo che vale un elenco di oggetti.
   Funzioni pure, provate da test/equipaggiamento.test.js. Nello zaino finiscono gli oggetti, uno per riga. */
export const DOTAZIONI = {
  "Dotazione da avventuriero": ["Zaino", "Piede di porco", "Martello", "Chiodi da rocciatore ×10", "Torce ×10", "Acciarino e pietra focaia", "Razioni ×10", "Otre", "Corda di canapa (15 m)"],
  "Dotazione da esploratore": ["Zaino", "Giaciglio", "Gavetta", "Acciarino e pietra focaia", "Torce ×10", "Razioni ×10", "Otre", "Corda di canapa (15 m)"],
  "Dotazione da sacerdote": ["Zaino", "Coperta", "Candele ×10", "Acciarino e pietra focaia", "Cassetta per le offerte", "Bastoncini d'incenso ×2", "Incensiere", "Paramenti", "Razioni ×2", "Otre"],
  "Dotazione da studioso": ["Zaino", "Libro di studio", "Boccetta d'inchiostro", "Pennino", "Fogli di pergamena ×10", "Sacchetto di sabbia", "Coltellino"],
  "Dotazione da scassinatore": ["Zaino", "Sfere metalliche (sacchetto da 1000)", "Spago (3 m)", "Campanella", "Candele ×5", "Piede di porco", "Martello", "Chiodi da rocciatore ×10", "Lanterna schermabile", "Ampolle d'olio ×2", "Razioni ×5", "Acciarino e pietra focaia", "Otre", "Corda di canapa (15 m)"],
  "Dotazione da diplomatico": ["Forziere", "Custodie per mappe e pergamene ×2", "Abiti eleganti", "Boccetta d'inchiostro", "Pennino", "Lampada", "Ampolle d'olio ×2", "Fogli di carta ×5", "Fiala di profumo", "Ceralacca", "Sapone"],
  "Dotazione da intrattenitore": ["Zaino", "Giaciglio", "Costumi ×2", "Candele ×5", "Razioni ×5", "Otre", "Trucchi per il camuffamento"],
};

/** L'elenco degli oggetti da mettere nello zaino: una dotazione diventa i suoi oggetti, il resto resta com'è. */
export const espandi = oggetti => (oggetti || []).flatMap(o => DOTAZIONI[o] || [o]);
