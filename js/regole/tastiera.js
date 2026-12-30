/* I tasti rapidi della versione per computer, solo come regole: quale tasto, in quale momento, che cosa fa.
   Chi ascolta la tastiera e preme davvero i comandi è js/computer.js.
   «Fine turno» di un giocatore non ha un tasto apposta: chi lo preme per sbaglio non può tornare indietro (il master sì, con P). */

/** e: l'evento della tastiera. dove: { scrive: si sta scrivendo in un campo, finestra: c'è una finestra aperta, pannello: la pagina di una cosa è
    aperta di fianco alla scheda (non copre niente: gli altri tasti valgono come prima), sezioni: quante voci ha la barra,
    scheda: i PF di un personaggio sono davanti, turni: il master ha davanti i turni, annullabile: c'è «Annulla» accanto all'ultimo movimento di PF }.
    Restituisce { fa, … } oppure null, e allora il tasto è del browser. */
export function tasto(e, dove) {
  if (e.repeat) return null;   // tenerlo premuto non deve far passare tre turni
  if (e.key === "Escape") return dove.finestra || dove.pannello ? { fa: "chiudi" } : null;
  if (dove.finestra || e.altKey) return null;
  const k = e.key.toLowerCase();
  if (e.metaKey || e.ctrlKey) {
    if (e.shiftKey) return null;
    return k === "k" ? { fa: "cerca" } : k === "z" && dove.annullabile && !dove.scrive ? { fa: "annulla" } : null;
  }
  if (dove.scrive) return null;
  if (/^[1-9]$/.test(k)) return +k <= dove.sezioni ? { fa: "sezione", n: +k } : null;
  if (k === "/") return { fa: "cerca" };
  if (k === "?") return { fa: "aiuto" };
  const pf = { d: "danno", c: "cura", t: "temp" }[k]; if (pf) return dove.scheda ? { fa: pf } : null;
  const turno = { n: "avanti", p: "indietro" }[k]; if (turno) return dove.turni ? { fa: turno } : null;
  return null;
}

/** Il numero uscito su un dado, scritto con la tastiera: c'era già «valore» e arriva una cifra. Se insieme superano le facce, comincia un numero nuovo. */
export function cifra(valore, nuova, facce) {
  const insieme = valore ? valore * 10 + nuova : nuova;
  if (insieme >= 1 && insieme <= facce) return insieme;
  return nuova >= 1 ? nuova : valore;
}

/** L'elenco da leggere («Tasti rapidi», dalla barra in alto): gruppi di voci { tasti, testo }. sezioni: i nomi delle voci, nell'ordine. */
export function elencoTasti({ sezioni, master, mac }) {
  const cmd = mac ? "⌘" : "Ctrl", voce = (testo, ...tasti) => ({ testo, tasti });
  const pf = [voce("Danno", "D"), voce("Cura", "C"), voce("Punti ferita temporanei", "T"), voce("Segna il numero scritto", "Invio"), voce("Annulla l'ultimo movimento", cmd, "Z")];
  const righe = [voce("Da una riga all'altra", "↑", "↓"), voce("Apri la riga", "Invio"), voce("Chiudi la pagina aperta", "Esc")];
  return [
    { titolo: "Sezioni", voci: sezioni.map((n, i) => voce(n, String(i + 1))) },
    ...(master ? [{ titolo: "Nello scontro", voci: [voce("Turno successivo", "N"), voce("Turno precedente", "P")] }] : []),
    { titolo: master ? "Punti ferita di chi hai aperto davanti" : "Punti ferita", voci: pf },
    { titolo: master ? "Negli elenchi e nelle schede" : "Nella scheda", voci: righe },
    { titolo: "Dappertutto", voci: [voce("Cerca", cmd, "K"), voce("Questo elenco", "?")] },
  ];
}
