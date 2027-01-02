/* L'altezza vera dello schermo e il titolo della finestra. Funzioni pure, provate da test/schermo.test.js.

   Sull'iPhone, quando l'app è installata nella schermata Home, la pagina passa sotto la fascia con l'orologio ma
   Safari continua a contarla alta "schermo meno fascia". Finché una pagina è corta, gli elementi fissati in basso
   (la barra delle sezioni, gli avvisi, le finestre) si agganciano a quel fondo sbagliato e restano sollevati;
   nelle pagine lunghe tornano al posto giusto. Per questo la barra sembrava spostarsi da una scheda all'altra.
   Il rimedio: dire alla pagina di essere alta sempre almeno quanto lo schermo vero. */

/** L'altezza che la pagina deve coprire, in punti; null se non c'è niente da correggere.
    installata: l'app gira dalla schermata Home dell'iPhone · schermo, finestra: { w, h }
    sopra: quanto è alta la fascia con l'orologio quando la pagina ci passa sotto (0 se non ci passa) */
export function altezzaPiena({ installata, schermo, finestra, sopra = 0 }) {
  if (!installata) return null;
  /* lo schermo dell'iPhone dà sempre le misure "in piedi": girato, il lato da coprire è quello corto */
  const alto = finestra.w === schermo.w ? schermo.h : finestra.w === schermo.h ? schermo.w : null;
  if (alto == null) return null;
  /* il difetto ha una firma: la pagina passa sotto la fascia in alto e manca al massimo quella fascia.
     Se la pagina non ci passa sotto (un iPhone che la tiene sotto una fascia nera) o manca di più (una finestra
     ridotta), la finestra è davvero più corta e non c'è niente da correggere. */
  const manca = alto - finestra.h;
  return manca === 0 || (sopra > 0 && manca > 0 && manca <= sopra + 2) ? alto : null;
}

/** Di quanto deve scorrere la pagina perché il comando appena toccato resti sotto il dito dopo un ridisegno; 0 se deve stare ferma.
    Serve sul telefono: segnato un attacco la carta che gli sta sopra sparisce, la lista sale, e il secondo tocco finirebbe su un'altra arma.
    prima, dopo: { top, bottom } del comando (dopo è null se non c'è più) · finestra: quanto è alto lo schermo · trascorsi: millisecondi dal tocco */
export function scorriDi({ prima, dopo, finestra, trascorsi }) {
  if (!prima || !dopo || trascorsi > 1200) return 0;
  if (prima.bottom <= 0 || prima.top >= finestra) return 0;   // non era in vista: non c'è niente sotto il dito
  const d = dopo.top - prima.top;
  return Math.abs(d) < 1 ? 0 : d;
}

/** Quante righe dare a un campo di testo perché quello che c'è scritto si legga intero, senza scorrere dentro il campo: `minimo`, o quante ne occupa
    il testo (a circa `colonne` lettere per riga: il telefono), fino a un tetto. Dove il browser sa farlo, il campo poi cresce da solo mentre si scrive. */
export const righeTesto = (testo, minimo = 3, colonne = 38, tetto = 12) =>
  Math.min(tetto, Math.max(minimo, String(testo || "").split("\n").reduce((n, r) => n + Math.max(1, Math.ceil(r.length / colonne)), 0)));

/** Il titolo della finestra (la linguetta del browser, il nome nell'elenco delle app aperte).
    Giocatore: il nome del suo personaggio. Master: la sezione in cui si trova (Tavolo, Scontro, Bestiario, Campagna);
    il nome di un personaggio solo mentre ne guarda la scheda.
    sezione: "scheda", "azioni", "magia", "abilita", "privilegi", "zaino", "note", "scontro", "tavolo", "bestiario", "altro" · titoli: { sezione: nome } */
const PAGINE_SCHEDA = ["scheda", "azioni", "magia", "abilita", "privilegi", "zaino", "note"];
export function titoloFinestra({ master, sezione, nome, titoli = {} }) {
  if (master && !PAGINE_SCHEDA.includes(sezione) && titoli[sezione]) return titoli[sezione];
  return nome || "Rollbound";
}
