/* Una scheda tra questo telefono e l'archivio, quando la usano in due (chi gioca e il master). Niente schermo: lo usa js/scheda.js, lo prova
   test/sincronia.test.js.
   - Si scrivono solo le voci cambiate qui: un danno segnato dal master non torna indietro perché intanto si scriveva una nota.
   - Quello che arriva si unisce a quello che qui non è ancora partito, invece di aspettare o di coprirlo.
   - Le note sono un testo lungo, scritto un po' alla volta: si salvano solo se nell'archivio c'è ancora il testo da cui si è partiti (una
     transazione: lo controlla il server). Se no sono due versioni, e sceglie chi scrive. Finché non sono salvate restano anche in una bozza
     sul telefono, così chiudere l'app o perdere la rete non le fa sparire.

   leggi(dati): il documento com'è scritto, con le voci che mancano · conta(scheda): lo stesso con i numeri che l'app si calcola da sola
   ora(): la scheda sullo schermo · metti(S): la cambia · bozza: { leggi() → { base, testo } | null, scrivi(bozza | null) }
   viva(): falso quando la scheda è stata chiusa o riaperta. Un salvataggio lento può finire dopo: la bozza è già di un'altra */
import { cambiati, conCampi } from "./regole/campi.js";

const copia = x => JSON.parse(JSON.stringify(x));
/** Il testo è cambiato sotto il cursore: dove va perché resti accanto alle stesse parole. */
export const cursoreDopo = (prima, dopo, qui) => dopo.startsWith(prima.slice(0, qui)) ? qui : dopo.endsWith(prima.slice(qui)) ? dopo.length - (prima.length - qui) : Math.min(qui, dopo.length);

export function creaSincronia({ arch, p, leggi, conta = x => x, ora, metti, bozza, viva = () => true }) {
  /* conf: l'ultimo documento confermato · volo: le modifiche partite e non ancora confermate (senza rete aspettano lì) */
  let conf = leggi({}), volo = [], arrivata = false, assente = true, nasce = false, ancora = false, tenuta = null;
  /* la nota. base: il testo dell'archivio da cui si è partiti · volo: quello che si sta scrivendo · poi: uno diverso arrivato intanto
     vecchie: i testi appena sostituiti (una notizia partita prima della conferma può ancora portarli) · altra: la seconda versione */
  const nuovaNota = base => ({ base, volo: null, poi: null, vecchie: [], altra: null, errore: false });
  let N = nuovaNota("");
  /* noto: l'archivio con ciò che è partito. Sempre una copia: la scheda sullo schermo si cambia anche sul posto (le monete), e non deve cambiare conf */
  const noto = () => copia(volo.reduce(conCampi, conf)), mia = () => ora().notes || "";
  const senzaNota = ({ notes, ...campi }) => campi;
  /* ciò che si è cambiato qui: i numeri che l'app conta da sola non bastano per scrivere, ma partono insieme al resto */
  const toccate = () => Object.keys(senzaNota(cambiati(conta(noto()), copia(ora())))).length > 0;

  function arriva(dice, testo) {
    if (N.volo !== null) { N.poi = dice === N.base || dice === N.volo ? null : dice; return testo; }
    if (dice === N.base) { N.vecchie = []; N.altra = null; return testo; }
    if (N.vecchie.includes(dice)) return testo;
    N.vecchie = [];
    if (testo === N.base || testo === dice) { N.base = dice; N.altra = null; return dice; }
    N.altra = dice; return testo;
  }
  function conclusa(fatta, adesso) {
    const poi = fatta ? N.poi : adesso;
    if (fatta) { N.vecchie.push(N.base); N.base = N.volo; N.errore = false; }
    N.volo = null; N.poi = null;
    const t = poi === null ? mia() : arriva(poi, mia());
    if (t !== mia()) metti({ ...ora(), notes: t });
  }
  /* la bozza sul telefono: c'è solo finché il testo non è nell'archivio */
  function tieni() {
    if (!viva()) return;
    const v = mia() === N.base && N.volo === null ? null : { base: N.base, testo: mia() };
    if ((v && v.testo) === (tenuta && tenuta.testo) && (v && v.base) === (tenuta && tenuta.base)) return;
    tenuta = v; bozza.scrivi(v);
  }
  /* la prima volta il documento non c'è: nasce intero, ma solo se nel frattempo non l'ha creato un altro */
  async function nasci() {
    if (nasce) { ancora = true; return; }
    const tutto = copia(ora()); nasce = true; N.volo = tutto.notes || "";
    try {
      const fatto = await arch.transazione([p], ([d]) => d ? null : [{ dati: tutto }]);
      if (fatto) { assente = false; conf = leggi(tutto); conclusa(true); N.vecchie = []; } else conclusa(false, N.poi);
    } catch (e) { N.errore = true; conclusa(false, N.poi); throw e; } finally { nasce = false; tieni(); }
  }
  async function manda(campi) {
    const prima = noto(), era = cambiati(conCampi(prima, campi), prima);
    volo = [...volo, campi];
    const via = () => { const c = volo.includes(campi); volo = volo.filter(x => x !== campi); return c; };
    try { await arch.aggiorna(p, campi); if (via()) conf = conCampi(conf, campi); }
    catch (e) { if (via()) conf = conCampi(conf, era); throw e; }
  }
  async function mandaNota() {
    const testo = mia();
    if (N.altra !== null || testo === N.base) return;
    if (N.volo !== null) { ancora = true; return; }
    let adesso = null; const base = N.base; N.volo = testo;
    try {
      const fatto = await arch.transazione([p], ([d]) => { adesso = d ? d.notes || "" : null; return adesso === base ? [{ campi: { notes: testo } }] : null; });
      if (N.volo !== null) conclusa(fatto || adesso === testo, adesso);
    } catch (e) { if (N.volo !== null) { N.errore = true; conclusa(false, N.poi); } throw e; } finally { tieni(); }
  }

  const Y = {
    /** La nota: salvata, salvo (sta partendo), errore (non riesce, si riprova), due (due versioni: l'altra è quella dell'archivio). */
    get nota() { return { come: N.altra !== null ? "due" : mia() === N.base && N.volo === null ? "salvata" : N.errore ? "errore" : "salvo", altra: N.altra }; },
    /** C'è qualcosa che l'archivio non ha ancora confermato? */
    get sospesa() { return arrivata && (volo.length > 0 || nasce || N.volo !== null || Y.daMandare); },
    /** C'è qualcosa che deve ancora partire? (una nota in due versioni aspetta una scelta, non un salvataggio) */
    get daMandare() { return arrivata && (toccate() || (N.altra === null && N.volo === null && mia() !== N.base)); },
    /** Una notizia dall'archivio. Vero se la scheda sullo schermo è cambiata. */
    arrivato(dati) {
      const S = ora(), miei = arrivata ? senzaNota(cambiati(conta(noto()), copia(S))) : {};
      conf = leggi(dati || {}); assente = !dati;
      let testo = S.notes || ""; const dice = conf.notes || "";
      if (!arrivata) { const b = tenuta = bozza.leggi(); N.base = b ? b.base : dice; testo = b ? b.testo : dice; }
      const primaVolta = !arrivata; arrivata = true;
      const nuova = conta({ ...conCampi(noto(), miei), notes: arriva(dice, testo) });
      const diversa = primaVolta || Object.keys(cambiati(copia(S), copia(nuova))).length > 0;
      if (diversa) metti(nuova);
      tieni(); return diversa;   // dopo metti(): la bozza si confronta con la nota appena arrivata, non con quella di prima
    },
    /** La scheda è stata toccata qui: la nota si tiene da parte subito, prima ancora di partire. */
    toccata() { if (arrivata) tieni(); },
    /** Manda quello che manca. Finisce quando l'archivio ha confermato (senza rete le voci della scheda aspettano in coda); un errore se non riesce. */
    async salva() {
      if (!arrivata) return;
      if (assente) await nasci();
      else {
        await Promise.all([toccate() ? manda(senzaNota(cambiati(noto(), copia(ora())))) : null, mandaNota()]);
      }
      if (ancora && !nasce && N.volo === null) { ancora = false; await Y.salva(); }
    },
    /** Due versioni della nota: si tiene la mia, l'altra, o tutte una dopo l'altra. Poi va salvata. */
    scegli(come) {
      const { altra } = N; if (altra === null) return;
      N.base = altra; N.altra = null;
      metti({ ...ora(), notes: come === "altra" ? altra : come === "tutte" ? [mia(), altra].filter(Boolean).join("\n\n") : mia() }); tieni();
    },
    /** La scheda è stata rimessa da una copia: vale com'è, e quello che qui aspettava non conta più. */
    rimessa(dati) {
      conf = leggi(dati); volo = []; ancora = false; assente = false; arrivata = true;
      N = nuovaNota(conf.notes || "");
      metti(conta(copia(conf))); tieni();
    },
  };
  return Y;
}
