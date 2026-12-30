/* Incantesimi e oggetti che si usano in combattimento: come si tirano e che danni fanno.
   Funzioni pure, provate da test/magia.test.js. I dadi li tirano i giocatori: qui ci sono solo le regole.

   parti dei danni: [{ n, f, mod, t }] = n dadi da f facce + mod, di tipo t ("arma" = lo stesso tipo dell'arma). */

/** Incantesimi che attaccano. tipo "attacco": tiro per colpire con incantesimo; "ts": il bersaglio fa un tiro salvezza.
    trucchetto: i dadi crescono col livello del personaggio (5°, 11°, 17°). meta: con il tiro salvezza riuscito, metà danni.
    area: può colpire più creature. slot: spende uno slot di quel livello quando lo lanci.
    raggi: invece dei dadi crescono i raggi, ognuno con il suo tiro per colpire (Deflagrazione occulta).
    Ci sono i trucchetti d'attacco e gli incantesimi che fanno danni fino al 5° livello: gli altri si lanciano dalla pagina Incantesimi. */
export const INCANTESIMI_ATTACCO = {
  "Dardo di fuoco": { tipo: "attacco", parti: [{ n: 1, f: 10, t: "fuoco" }], trucchetto: true, gittata: "36 m" },
  "Raggio di gelo": { tipo: "attacco", parti: [{ n: 1, f: 8, t: "freddo" }], trucchetto: true, gittata: "18 m", nota: "la velocità del bersaglio cala di 3 m fino al tuo prossimo turno" },
  "Stretta folgorante": { tipo: "attacco", parti: [{ n: 1, f: 8, t: "fulmine" }], trucchetto: true, gittata: "a contatto", nota: "vantaggio se indossa metallo; il bersaglio perde la reazione fino al suo prossimo turno" },
  "Tocco gelido": { tipo: "attacco", parti: [{ n: 1, f: 8, t: "necrotici" }], trucchetto: true, gittata: "36 m", nota: "il bersaglio non recupera PF fino al tuo prossimo turno" },
  "Deflagrazione occulta": { tipo: "attacco", parti: [{ n: 1, f: 10, t: "forza" }], trucchetto: true, raggi: true, gittata: "36 m" },
  "Fiotto acido": { tipo: "ts", ts: "des", parti: [{ n: 1, f: 6, t: "acido" }], trucchetto: true, area: true, gittata: "18 m", nota: "una creatura, o due entro 1,5 m l'una dall'altra" },
  "Fiamma sacra": { tipo: "ts", ts: "des", parti: [{ n: 1, f: 8, t: "radianti" }], trucchetto: true, gittata: "18 m", nota: "la copertura non aiuta" },
  "Beffa crudele": { tipo: "ts", ts: "sag", parti: [{ n: 1, f: 4, t: "psichici" }], trucchetto: true, gittata: "18 m", nota: "chi fallisce ha svantaggio al prossimo tiro per colpire" },
  "Produrre fiamma": { tipo: "attacco", parti: [{ n: 1, f: 8, t: "fuoco" }], trucchetto: true, gittata: "9 m" },
  "Frusta di spine": { tipo: "attacco", parti: [{ n: 1, f: 6, t: "perforanti" }], trucchetto: true, gittata: "9 m", nota: "tira il bersaglio di 3 m verso di te" },
  "Spruzzo velenoso": { tipo: "ts", ts: "cos", parti: [{ n: 1, f: 12, t: "veleno" }], trucchetto: true, gittata: "3 m" },
  "Onda tonante": { tipo: "ts", ts: "cos", parti: [{ n: 2, f: 8, t: "tuono" }], meta: true, area: true, slot: 1, nota: "chi fallisce viene spinto via di 3 m" },
  "Lama infuocata": { tipo: "attacco", parti: [{ n: 3, f: 6, t: "fuoco" }], gittata: "mischia", nota: "dopo averla evocata, attacco a ogni turno" },
  "Sfera infuocata": { tipo: "ts", ts: "des", parti: [{ n: 2, f: 6, t: "fuoco" }], meta: true, nota: "chi finisce il turno accanto alla sfera" },
  "Raggio di luna": { tipo: "ts", ts: "cos", parti: [{ n: 2, f: 10, t: "radianti" }], meta: true, area: true, nota: "chi entra o inizia il turno nel raggio" },
  /* Tasha */
  "Scheggia della mente": { tipo: "ts", ts: "int", parti: [{ n: 1, f: 6, t: "psichici" }], trucchetto: true, gittata: "18 m", nota: "chi fallisce toglie 1d4 al suo prossimo tiro salvezza" },
  "Turbine di spade": { tipo: "ts", ts: "des", parti: [{ n: 1, f: 6, t: "forza" }], trucchetto: true, area: true, gittata: "entro 1,5 m da te" },
  "Lenza elettrizzante": { tipo: "ts", ts: "for", parti: [{ n: 1, f: 8, t: "fulmine" }], trucchetto: true, gittata: "4,5 m", nota: "tira il bersaglio di 3 m verso di te; i danni solo se finisce entro 1,5 m" },
  "Scudiscio mentale": { tipo: "ts", ts: "int", parti: [{ n: 3, f: 6, t: "psichici" }], meta: true, slot: 2, gittata: "27 m", nota: "chi fallisce perde la reazione e nel prossimo turno fa una cosa sola" },
  /* 1° livello */
  "Dardo tracciante": { tipo: "attacco", parti: [{ n: 4, f: 6, t: "radianti" }], slot: 1, gittata: "36 m", nota: "il prossimo tiro per colpire contro il bersaglio ha vantaggio" },
  "Infliggi ferite": { tipo: "attacco", parti: [{ n: 3, f: 10, t: "necrotici" }], slot: 1, gittata: "a contatto" },
  "Mani brucianti": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 6, t: "fuoco" }], meta: true, area: true, slot: 1, gittata: "cono di 4,5 m" },
  "Globo cromatico": { tipo: "attacco", parti: [{ n: 3, f: 8, t: "a tua scelta" }], slot: 1, gittata: "27 m", nota: "acido, freddo, fulmine, fuoco, tuono o veleno" },
  "Raggio di infermità": { tipo: "attacco", parti: [{ n: 2, f: 8, t: "veleno" }], slot: 1, gittata: "18 m", nota: "poi tiro su Costituzione o avvelenato" },
  "Dardo stregato": { tipo: "attacco", parti: [{ n: 1, f: 12, t: "fulmine" }], slot: 1, gittata: "9 m", nota: "nei turni dopo, con l'azione, altri 1d12 senza tirare" },
  "Sussurri dissonanti": { tipo: "ts", ts: "sag", parti: [{ n: 3, f: 6, t: "psichici" }], meta: true, slot: 1, gittata: "18 m", nota: "chi fallisce usa la reazione per fuggire" },
  "Braccia di Hadar": { tipo: "ts", ts: "for", parti: [{ n: 2, f: 6, t: "necrotici" }], meta: true, area: true, slot: 1, gittata: "entro 3 m da te", nota: "chi fallisce perde la reazione" },
  /* 2° livello */
  "Frantumare": { tipo: "ts", ts: "cos", parti: [{ n: 3, f: 8, t: "tuono" }], meta: true, area: true, slot: 2, gittata: "18 m" },
  "Freccia acida": { tipo: "attacco", parti: [{ n: 4, f: 4, t: "acido" }], slot: 2, gittata: "27 m", nota: "altri 2d4 alla fine del suo prossimo turno; se manchi, metà dei primi" },
  "Raggio rovente": { tipo: "attacco", parti: [{ n: 2, f: 6, t: "fuoco" }], raggi: 3, slot: 2, gittata: "36 m" },
  /* 3° livello */
  "Palla di fuoco": { tipo: "ts", ts: "des", parti: [{ n: 8, f: 6, t: "fuoco" }], meta: true, area: true, slot: 3, gittata: "45 m, sfera di 6 m" },
  "Fulmine": { tipo: "ts", ts: "des", parti: [{ n: 8, f: 6, t: "fulmine" }], meta: true, area: true, slot: 3, gittata: "linea di 30 m" },
  "Guardiani spirituali": { tipo: "ts", ts: "sag", parti: [{ n: 3, f: 8, t: "radianti" }], meta: true, area: true, slot: 3, gittata: "entro 4,5 m da te" },
  "Invocare il fulmine": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 10, t: "fulmine" }], meta: true, area: true, slot: 3, nota: "nei turni dopo, con l'azione, un altro fulmine senza slot" },
  "Tocco del vampiro": { tipo: "attacco", parti: [{ n: 3, f: 6, t: "necrotici" }], slot: 3, gittata: "a contatto", nota: "recuperi metà dei danni inflitti" },
  "Raffica evocata": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 8, t: "dell'arma" }], meta: true, area: true, slot: 3, gittata: "cono di 18 m" },
  /* 4° e 5° livello */
  "Inaridire": { tipo: "ts", ts: "cos", parti: [{ n: 8, f: 8, t: "necrotici" }], meta: true, slot: 4, gittata: "9 m" },
  "Tempesta di ghiaccio": { tipo: "ts", ts: "des", parti: [{ n: 2, f: 8, t: "contundenti" }, { n: 4, f: 6, t: "freddo" }], meta: true, area: true, slot: 4, gittata: "90 m" },
  "Colpo infuocato": { tipo: "ts", ts: "des", parti: [{ n: 4, f: 6, t: "fuoco" }, { n: 4, f: 6, t: "radianti" }], meta: true, area: true, slot: 5, gittata: "18 m" },
  "Cono di freddo": { tipo: "ts", ts: "cos", parti: [{ n: 8, f: 8, t: "freddo" }], meta: true, area: true, slot: 5, gittata: "cono di 18 m" },
  "Nube mortale": { tipo: "ts", ts: "cos", parti: [{ n: 5, f: 8, t: "veleno" }], meta: true, area: true, slot: 5, gittata: "36 m" },
  "Piaga degli insetti": { tipo: "ts", ts: "cos", parti: [{ n: 4, f: 10, t: "perforanti" }], meta: true, area: true, slot: 5, gittata: "90 m" },
  "Onda distruttiva": { tipo: "ts", ts: "cos", parti: [{ n: 5, f: 6, t: "tuono" }, { n: 5, f: 6, t: "radianti" }], meta: true, area: true, slot: 5, gittata: "entro 9 m da te", nota: "chi fallisce cade prono" },
  "Raffica di proiettili": { tipo: "ts", ts: "des", parti: [{ n: 8, f: 8, t: "dell'arma" }], meta: true, area: true, slot: 5, gittata: "45 m" },
  /* Guida di Xanathar */
  "Creare falò": { tipo: "ts", ts: "des", parti: [{ n: 1, f: 8, t: "fuoco" }], trucchetto: true, area: true, gittata: "18 m", nota: "anche chi ci entra o ci finisce il turno" },
  "Ferocia primordiale": { tipo: "attacco", parti: [{ n: 1, f: 10, t: "acido" }], trucchetto: true, gittata: "mischia" },
  "Infestazione": { tipo: "ts", ts: "cos", parti: [{ n: 1, f: 6, t: "veleno" }], trucchetto: true, gittata: "9 m", nota: "chi fallisce si sposta di 1,5 m a caso (1d4)" },
  "Morsa del gelo": { tipo: "ts", ts: "cos", parti: [{ n: 1, f: 6, t: "freddo" }], trucchetto: true, gittata: "18 m", nota: "chi fallisce ha svantaggio al prossimo attacco con un'arma" },
  "Parola radiosa": { tipo: "ts", ts: "cos", parti: [{ n: 1, f: 6, t: "radianti" }], trucchetto: true, area: true, gittata: "entro 1,5 m da te" },
  "Rintocco dei morti": { tipo: "ts", ts: "sag", parti: [{ n: 1, f: 8, t: "necrotici" }], trucchetto: true, gittata: "18 m", nota: "d12 invece dei d8 se al bersaglio manca anche un solo PF" },
  "Rombo di tuono": { tipo: "ts", ts: "cos", parti: [{ n: 1, f: 6, t: "tuono" }], trucchetto: true, area: true, gittata: "entro 1,5 m da te" },
  "Catapulta": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 8, t: "contundenti" }], slot: 1, gittata: "18 m, poi 27 m in linea retta" },
  "Coltello di ghiaccio": { tipo: "attacco", parti: [{ n: 1, f: 10, t: "perforanti" }], slot: 1, gittata: "18 m", nota: "poi scoppia, anche se manchi: 2d6 da freddo entro 1,5 m, tiro su Destrezza" },
  "Dardo di caos": { tipo: "attacco", parti: [{ n: 2, f: 8, t: "a caso" }, { n: 1, f: 6, t: "a caso" }], slot: 1, gittata: "36 m", nota: "d8: 1 acido, 2 freddo, 3 fuoco, 4 forza, 5 fulmine, 6 veleno, 7 psichico, 8 tuono; due uguali: salta" },
  "Scossa tellurica": { tipo: "ts", ts: "des", parti: [{ n: 1, f: 6, t: "contundenti" }], area: true, slot: 1, gittata: "entro 3 m da te", nota: "chi fallisce cade prono" },
  "Stretta della terra di Maximilian": { tipo: "ts", ts: "for", parti: [{ n: 2, f: 6, t: "contundenti" }], slot: 2, gittata: "9 m", nota: "chi fallisce è trattenuto" },
  "Sciame di palle di neve di Snilloc": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 6, t: "freddo" }], meta: true, area: true, slot: 2, gittata: "27 m, sfera di 1,5 m" },
  "Aculeo mentale": { tipo: "ts", ts: "sag", parti: [{ n: 3, f: 8, t: "psichici" }], meta: true, slot: 2, gittata: "18 m", nota: "chi fallisce non può nascondersi da te" },
  "Vampa di Aganazzar": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 8, t: "fuoco" }], meta: true, area: true, slot: 2, gittata: "linea di 9 m" },
  "Eruzione terrestre": { tipo: "ts", ts: "des", parti: [{ n: 3, f: 12, t: "contundenti" }], meta: true, area: true, slot: 3, gittata: "36 m, cubo di 6 m" },
  "Onda di marea": { tipo: "ts", ts: "des", parti: [{ n: 4, f: 8, t: "contundenti" }], meta: true, area: true, slot: 3, gittata: "36 m", nota: "chi fallisce cade prono" },
  "Passo del tuono": { tipo: "ts", ts: "cos", parti: [{ n: 3, f: 10, t: "tuono" }], meta: true, area: true, slot: 3, gittata: "entro 3 m da dove eri" },
  "Fulgore nauseante": { tipo: "ts", ts: "cos", parti: [{ n: 4, f: 10, t: "radianti" }], area: true, slot: 4, gittata: "36 m, sfera di 9 m", nota: "chi fallisce prende un livello di indebolimento" },
  "Sfera al vetriolo": { tipo: "ts", ts: "des", parti: [{ n: 10, f: 4, t: "acido" }], meta: true, area: true, slot: 4, gittata: "45 m, sfera di 6 m", nota: "chi fallisce subisce altri 5d4 alla fine del suo prossimo turno" },
  "Alba": { tipo: "ts", ts: "cos", parti: [{ n: 4, f: 10, t: "radianti" }], meta: true, area: true, slot: 5, gittata: "18 m, raggio di 9 m" },
  "Colpo del vento d'acciaio": { tipo: "attacco", parti: [{ n: 6, f: 10, t: "forza" }], slot: 5, area: true, gittata: "9 m", nota: "fino a cinque creature, un tiro per ciascuna" },
  "Flusso di energia negativa": { tipo: "ts", ts: "cos", parti: [{ n: 5, f: 12, t: "necrotici" }], meta: true, slot: 5, gittata: "18 m" },
  "Immolazione": { tipo: "ts", ts: "des", parti: [{ n: 8, f: 6, t: "fuoco" }], meta: true, slot: 5, gittata: "27 m", nota: "chi fallisce brucia: 4d6 a fine turno finché non riesce" },
  "Maelstrom": { tipo: "ts", ts: "for", parti: [{ n: 6, f: 6, t: "contundenti" }], area: true, slot: 5, gittata: "36 m, raggio di 9 m", nota: "chi fallisce è tirato di 3 m verso il centro" },
  "Muro di luce": { tipo: "ts", ts: "cos", parti: [{ n: 4, f: 8, t: "radianti" }], meta: true, area: true, slot: 5, gittata: "36 m", nota: "chi fallisce è accecato" },
  "Debilitazione": { tipo: "ts", ts: "des", parti: [{ n: 4, f: 8, t: "necrotici" }], meta: true, slot: 5, gittata: "18 m", nota: "recuperi metà dei danni; nei turni dopo altri 4d8 con l'azione" },
  "Scossa sinaptica": { tipo: "ts", ts: "int", parti: [{ n: 8, f: 6, t: "psichici" }], meta: true, area: true, slot: 5, gittata: "36 m, sfera di 6 m", nota: "chi fallisce toglie 1d6 ad attacchi e prove" },
};

/** Gli extra che si aggiungono ai danni di un colpo con un'arma. Si accendono nel passo dei danni.
    incantesimo: serve averlo tra i conosciuti o i preparati · scelta: [id, valore] serve quella scelta di classe
    slot: spende uno slot di quel livello (le punizioni) · volte: "turno" = una volta per turno.
   mischia: vale solo con un attacco con un'arma da mischia (quasi tutte le punizioni; la Punizione marchiante anche a distanza). */
export const EXTRA_DANNI = [
  { id: "marchio", nome: "Marchio del cacciatore", parti: [{ n: 1, f: 6, t: "arma" }], incantesimo: "Marchio del cacciatore", nota: "se il bersaglio è marchiato" },
  { id: "colosso", nome: "Uccisore di colossi", parti: [{ n: 1, f: 8, t: "arma" }], scelta: ["preda", "colosso"], volte: "turno", nota: "una volta per turno, se il bersaglio era già ferito" },
  { id: "zefiro", nome: "Colpo dello zefiro", parti: [{ n: 1, f: 8, t: "forza" }], incantesimo: "Colpo dello zefiro", nota: "una volta, mentre l'incantesimo è attivo" },
  { id: "favore", nome: "Favore divino", parti: [{ n: 1, f: 4, t: "radianti" }], incantesimo: "Favore divino", nota: "mentre l'incantesimo è attivo" },
  { id: "ardente", mischia: true, nome: "Punizione incandescente", parti: [{ n: 1, f: 6, t: "fuoco" }], incantesimo: "Punizione incandescente", slot: 1 },
  { id: "tonante", mischia: true, nome: "Punizione tonante", parti: [{ n: 2, f: 6, t: "tuono" }], incantesimo: "Punizione tonante", slot: 1 },
  { id: "iraconda", mischia: true, nome: "Punizione collerica", parti: [{ n: 1, f: 6, t: "psichici" }], incantesimo: "Punizione collerica", slot: 1 },
  { id: "marchiante", nome: "Punizione marchiante", parti: [{ n: 2, f: 6, t: "radianti" }], incantesimo: "Punizione marchiante", slot: 2 },
  { id: "accecante", mischia: true, nome: "Punizione accecante", parti: [{ n: 3, f: 8, t: "radianti" }], incantesimo: "Punizione accecante", slot: 3 },
  { id: "sbilanciante", mischia: true, nome: "Punizione demoralizzante", parti: [{ n: 4, f: 6, t: "psichici" }], incantesimo: "Punizione demoralizzante", slot: 4 },
];

/** Gli extra che questo personaggio può accendere: quelli degli incantesimi che conosce e delle scelte fatte, più quelli
    che gli dà la classe (l'attacco furtivo…). noti: i nomi degli incantesimi; liberi(livello): gli slot rimasti. */
export function extraDisponibili({ noti = new Set(), scelte = [], liberi = () => 0, diClasse = [] } = {}) {
  const suoi = EXTRA_DANNI.filter(e => (!e.incantesimo || noti.has(e.incantesimo)) && (!e.scelta || scelte.some(c => c.id === e.scelta[0] && c.valore === e.scelta[1])))
    .map(e => ({ ...e, disponibile: !e.slot || liberi(e.slot) > 0 }));
  return [...suoi, ...diClasse.map(e => ({ ...e, disponibile: true }))];
}

/** Dadi di un trucchetto al livello del personaggio: x2 dal 5°, x3 dall'11°, x4 dal 17°. */
export const moltTrucchetto = l => 1 + (l >= 5) + (l >= 11) + (l >= 17);

/** Quanti raggi ha un incantesimo a questo livello del personaggio: uno, tranne quelli «a raggi» (raggi: true crescono come i
    trucchetti, raggi: 3 sono sempre tre). */
export const raggiIncantesimo = (e, L) => typeof e.raggi === "number" ? e.raggi : e.raggi ? moltTrucchetto(L) : 1;
/** I dadi di un incantesimo d'attacco a questo livello. Un trucchetto cresce (5°, 11°, 17°); quelli a raggi no: crescono i raggi.
    bonus: un numero in più ai danni dato da un privilegio (Deflagrazione agonizzante), che vale per ogni raggio. */
export const dadiIncantesimo = (e, L, bonus = 0) => partiDanno(e.parti, { molt: e.trucchetto && !e.raggi ? moltTrucchetto(L) : 1 })
  .map((p, i) => i ? p : { ...p, mod: p.mod + bonus });
/** La riga piccola di un incantesimo d'attacco: gittata, quanti raggi (se più d'uno), nota. */
export const notaIncantesimo = (e, L) => [e.gittata, raggiIncantesimo(e, L) > 1 ? `${raggiIncantesimo(e, L)} raggi, un tiro per ciascuno` : "", e.nota].filter(Boolean).join(" · ");

/** Come si lancia un incantesimo, in due parole: azione bonus e reazione si leggono dall'inizio del testo,
    i tempi più lunghi (1 minuto, 1 ora…) dal dato `tempo`; tutto il resto è un'azione. */
export const comeSiLancia = i => /^azione bonus/i.test(i.t || "") ? "Azione bonus" : /^reazione/i.test(i.t || "") ? "Reazione" : i.tempo || "Azione";

/** Di che livello è, in due parole. «Potere»: quello che un oggetto sa fare e che non è un incantesimo. */
export const livelloDi = i => i.potere ? "Potere" : i.liv ? `${i.liv}° livello` : "Trucchetto";

/** La riga piccola sotto il nome di un incantesimo: come si lancia, poi ciò che serve sapere prima di usarlo.
    nota: da dove viene quando non è della sua classe (i Segreti magici del bardo); classe: di chi è, in una scheda con più classi. */
export const etichettaIncantesimo = (i, classe) => [comeSiLancia(i), i.conc ? "concentrazione" : "", i.rituale ? "rituale" : "",
  i.giur ? "sempre pronto" : "", i.nota || "", classe].filter(Boolean).join(" · ");

/** Quali numeri servono a quell'incantesimo, dal suo testo: { cd: chi lo subisce tira un salvezza, colpire: lo lancia con un attacco }.
    Uno scritto a mano che non lo dice li ha tutti e due, tranne i numeri che gli si sono dati. */
export function chiedeTiro(i) {
  const cd = i.cd != null || /tiro salvezza|fallisce il tiro|\bTS\b/i.test(i.t || ""), colpire = i.colpire != null || /attacc(o|hi)( a distanza| in mischia)? con incantesimo|tiro per colpire con incantesimo/i.test(i.t || "");
  return !cd && !colpire && (i.mio || i.extra) ? { cd: true, colpire: true } : { cd, colpire };
}

/** Che cosa dà vantaggio al tiro per mantenere la concentrazione: un talento, una supplica del warlock. Vuoto se non c'è niente. */
export const vantaggioConcentrazione = S => [
  (S.asi || []).some(a => a.feat === "incantatore-guerra") && "Incantatore da guerra",
  (S.scelte || []).some(x => x.id === "suppliche" && [].concat(x.valore).includes("mente-occulta")) && "Mente occulta",
].filter(Boolean);

/** Con un critico raddoppiano i dadi (non i modificatori). t "arma" diventa il tipo dell'arma. */
export function partiDanno(parti, { critico = false, tipoArma = "", molt = 1 } = {}) {
  return parti.map(p => ({ n: p.n * molt * (critico ? 2 : 1), f: p.f, mod: p.mod || 0, t: p.t === "arma" ? tipoArma : p.t }));
}

/** Pozioni e oggetti che curano: quanti PF (formula da tirare). */
export const CURE = [
  { re: /pozione di guarigione suprema/i, nome: "Pozione di guarigione suprema", parti: [{ n: 10, f: 4, mod: 20, t: "cura" }] },
  { re: /pozione di guarigione superiore/i, nome: "Pozione di guarigione superiore", parti: [{ n: 8, f: 4, mod: 8, t: "cura" }] },
  { re: /pozione di guarigione maggiore/i, nome: "Pozione di guarigione maggiore", parti: [{ n: 4, f: 4, mod: 4, t: "cura" }] },
  { re: /pozione di guarigione|pozione curativa/i, nome: "Pozione di guarigione", parti: [{ n: 2, f: 4, mod: 2, t: "cura" }] },
];
export const curaDi = nome => CURE.find(c => c.re.test(nome)) || null;

/** Danni finali di un tiro salvezza: chi fallisce prende tutto, chi riesce metà (se l'incantesimo lo prevede) o niente. */
export const danniTs = (tot, riuscito, meta) => riuscito ? (meta ? Math.floor(tot / 2) : 0) : tot;

/* quello che in uno scontro si usa davvero dallo zaino: pozioni e cose da bere, lanciare o leggere.
   Razioni, abiti, corde e armi (che stanno tra gli attacchi) non si propongono; e nemmeno i fogli bianchi, il profumo e gli astucci. */
const DA_USARE = /pozion|elisir|filtro|olio\b|unguento|antidoto|antitossina|pergamena|acqua santa|fuoco dell'alchimista|acido|fiala|ampolla|bomba|granata|bacchetta|verga/i;
const DA_LASCIARE = /^(fogli|custodi)|profumo/i;
export const usabileInCombattimento = nome => !!curaDi(nome) || (DA_USARE.test(nome || "") && !DA_LASCIARE.test(nome));
