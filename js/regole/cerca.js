/* La ricerca della versione per computer, solo come regole: quali voci corrispondono a ciò che si scrive, e in che ordine.
   Una voce è { nome, anche: [parole collegate], … }: il resto non riguarda la ricerca. Le voci le raccoglie js/ricerca.js. */

/** Senza accenti, maiuscole e segni: «Furtività» e «furtivita» sono la stessa cosa. */
export const semplice = t => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const inizioParola = (dove, parola) => ` ${dove}`.includes(` ${parola}`);
function peso(parola, nome, anche) {
  if (nome.startsWith(parola)) return 5;
  if (inizioParola(nome, parola)) return 4;
  if (nome.includes(parola) || nome.replaceAll(" ", "").includes(parola)) return 3;   // «dargento» trova «d'argento»
  if (inizioParola(anche, parola)) return 2;
  return anche.includes(parola) ? 1 : 0;
}
/** Le voci che contengono tutte le parole scritte, dalla più vicina; a pari merito restano nell'ordine di partenza. */
export function cerca(voci, testo, quante = 40) {
  const tutto = semplice(testo), parole = tutto.split(" ").filter(Boolean);
  if (!parole.length) return [];
  return voci.map((voce, i) => {
    const nome = semplice(voce.nome), anche = (voce.anche || []).map(semplice).join(" "), pesi = parole.map(p => peso(p, nome, anche));
    if (pesi.includes(0)) return null;
    return { voce, i, punti: (nome === tutto ? 100 : nome.startsWith(tutto) ? 50 : 0) + pesi.reduce((a, b) => a + b, 0) / pesi.length };
  }).filter(Boolean).sort((a, b) => b.punti - a.punti || a.i - b.i).slice(0, quante).map(x => x.voce);
}
