/* Le infusioni dell'artefice che sono un oggetto a sé (Calderone di Tasha): messe nello zaino con il loro nome, la scheda sa che
   cosa fanno. Quelle che migliorano un'arma o un'armatura si scrivono sull'arma stessa («Spada lunga +1»). Le voci sono spiegate in magici.js. */
const infuso = (n, tipo, sint, t, altro = {}) => ({ n, tipo, raro: "non comune", ...(sint ? { sint: "sì" } : {}), t: `Infusione da artefice. ${t}`, ...altro });
const cariche = (max, torna) => ({ usi: { max, riposo: "lungo", ...(torna ? { torna } : {}) } });

export const INFUSI = [
  infuso("Anello ricarica incantesimi", "anello", true, "Azione, una volta al giorno: recuperi uno slot già speso, fino al 3° livello.", cariche(1)),
  infuso("Elmo della consapevolezza", "meraviglioso", true, "Vantaggio all'iniziativa, e non puoi essere sorpreso se non sei incapacitato."),
  infuso("Focus arcano migliorato", "bacchetta", true, "+1 ai tiri per colpire con gli incantesimi, che ignorano la mezza copertura. Diventa +2 quando l'artefice arriva al 10° livello.", { eff: [{ cosa: "magia", come: "piu", n: 1 }] }),
  infuso("Scudo della repulsione", "scudo", true, "+1 alla Classe Armatura, oltre a quella dello scudo. Reazione, quando ti colpiscono in mischia: con una carica spingi via chi ti ha colpito, fino a 4,5 m.", { ...cariche(4, "1d4"), difesa: { tipo: "scudo", nome: "Scudo della repulsione", base: 2, bonus: 1 } }),
  infuso("Stivali del sentiero tortuoso", "meraviglioso", true, "Azione bonus: ti teletrasporti fino a 4,5 m, in uno spazio libero che vedi e in cui sei stato durante quel turno."),
];
