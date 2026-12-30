/* Le cose che l'app farebbe da sola (passare al personaggio di cui comincia il turno) ma che non deve fare mentre c'è una finestra davanti:
   quella finestra parla del personaggio di prima, e il pulsante premuto varrebbe per un altro. Si aspetta che si chiuda. */

/** libero(): vero quando si può fare. Restituisce chiedi(fai, vale): fai() parte subito se è libero, altrimenti appena lo diventa. Una richiesta
    nuova prende il posto di quella che aspettava; se intanto vale() è diventato falso, non se ne fa niente. */
export function appenaLibero({ libero, ogni = 400, aspetta = (fai, ms) => setTimeout(fai, ms), lascia = id => clearTimeout(id) }) {
  let attesa = null;
  return function chiedi(fai, vale = () => true) {
    lascia(attesa); attesa = null;
    if (!vale()) return;
    if (libero()) { fai(); return; }
    attesa = aspetta(() => chiedi(fai, vale), ogni);
  };
}
