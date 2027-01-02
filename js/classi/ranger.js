/* Ranger (Manuale del Giocatore 2014) con i privilegi opzionali del Calderone di Tasha.
   Sottoclasse in uso: Cacciatore (Petrus); gli altri archetipi stanno in sottoclassi/ranger.js. */
import { risorseSlot, slotMezzo, scelta, scelteTutte, scelteElenco, perRiposo, almeno1 } from "./comune.js";
import { incantesimiDi } from "./incantesimi.js";
import { RANGER } from "./sottoclassi/ranger.js";

const NEMICI = ["Aberrazioni", "Bestie", "Celestiali", "Costrutti", "Draghi", "Elementali", "Folletti", "Giganti", "Immondi",
  "Melme", "Mostruosità", "Non morti", "Vegetali", "Due razze di umanoidi"].map(n => ({ id: n, nome: n }));
const TERRENI = ["Artico", "Costa", "Deserto", "Foresta", "Montagna", "Palude", "Prateria", "Underdark"].map(n => ({ id: n, nome: n }));

export const INCANTESIMI_RANGER = [
  { n: "Allarme", liv: 1, rituale: true, tempo: "1 minuto", t: "Un'area di 6 m ti avvisa per 8 ore se qualcuno entra." },
  { n: "Amicizia con gli animali", liv: 1, t: "Una bestia, tiro salvezza su Saggezza o ti è amica per 24 ore." },
  { n: "Cura ferite", liv: 1, t: "Una creatura toccata recupera 1d8 + Sag PF." },
  { n: "Individuazione del magico", liv: 1, conc: true, rituale: true, t: "Per 10 minuti percepisci la magia entro 9 m." },
  { n: "Individuazione di malattie e veleni", liv: 1, conc: true, rituale: true, t: "Percepisci veleni e malattie entro 9 m." },
  { n: "Colpo intrappolante", liv: 1, conc: true, t: "Azione bonus: il prossimo colpo con un'arma avvolge il bersaglio di rovi. Tiro salvezza su Forza o trattenuto, con 1d6 danni perforanti a ogni suo turno." },
  { n: "Nube di nebbia", liv: 1, conc: true, t: "Una sfera di nebbia di 6 m che oscura completamente la vista." },
  { n: "Bacche benefiche", liv: 1, t: "Dieci bacche: ognuna cura 1 PF e sfama per un giorno." },
  { n: "Grandine di spine", liv: 1, conc: true, t: "Azione bonus: il prossimo colpo a distanza esplode in spine: 1d10 danni perforanti al bersaglio e a chi gli sta entro 1,5 m, la metà con un tiro salvezza su Destrezza." },
  { n: "Marchio del cacciatore", liv: 1, conc: true, t: "Azione bonus: +1d6 danni a ogni colpo con un'arma contro il bersaglio marchiato." },
  { n: "Saltare", liv: 1, t: "Triplica la distanza di salto di una creatura per 1 minuto." },
  { n: "Passo veloce", liv: 1, t: "+3 m di velocità per 1 ora." },
  { n: "Parlare con gli animali", liv: 1, rituale: true, t: "Capisci e parli con le bestie per 10 minuti." },
  { n: "Colpo dello zefiro", liv: 1, conc: true, t: "Azione bonus: per 1 minuto i tuoi movimenti non provocano attacchi di opportunità; una volta, vantaggio a un attacco con arma che fa +1d8 forza e ti dà +9 m di velocità per quel turno." },
  { n: "Messaggero animale", liv: 2, rituale: true, t: "Una bestia Minuscola porta un messaggio di 25 parole." },
  { n: "Pelle di corteccia", liv: 2, conc: true, t: "La CA di una creatura non può scendere sotto 16." },
  { n: "Sensi animali", liv: 2, conc: true, rituale: true, t: "Vedi e senti attraverso una bestia consenziente." },
  { n: "Cordone di frecce", liv: 2, t: "Quattro frecce a guardia di un punto: colpiscono chi si avvicina (1d6 ciascuna)." },
  { n: "Scurovisione", liv: 2, t: "Una creatura vede al buio entro 18 m per 8 ore." },
  { n: "Trova trappole", liv: 2, t: "Percepisci le trappole in vista entro 36 m." },
  { n: "Ristorare inferiore", liv: 2, t: "Termina una malattia o accecato, assordato, paralizzato, avvelenato." },
  { n: "Localizzare animali o piante", liv: 2, rituale: true, t: "Percepisci la direzione di un tipo di bestia o pianta entro 8 km." },
  { n: "Localizzare oggetto", liv: 2, conc: true, t: "Percepisci la direzione di un oggetto che conosci entro 300 m." },
  { n: "Passare senza tracce", liv: 2, conc: true, t: "Tu e gli alleati entro 9 m: +10 a Furtività e niente tracce." },
  { n: "Protezione dal veleno", liv: 2, t: "Neutralizza un veleno e protegge dai veleni per 1 ora." },
  { n: "Silenzio", liv: 2, conc: true, rituale: true, t: "Una sfera di 6 m in cui non passa alcun suono (niente incantesimi verbali)." },
  { n: "Crescita spinosa", liv: 2, conc: true, t: "Un'area di 6 m diventa terreno difficile che fa 2d4 perforanti ogni 1,5 m percorsi." },
  { n: "Evoca animali", liv: 3, conc: true, t: "Spiriti in forma di bestie che combattono al tuo fianco." },
  { n: "Raffica evocata", liv: 3, t: "Un cono di 18 m di proiettili: 3d8 danni, tiro salvezza su Destrezza per dimezzare." },
  { n: "Luce diurna", liv: 3, t: "Una sfera di luce intensa di 18 m, come luce del sole." },
  { n: "Freccia folgorante", liv: 3, conc: true, t: "Azione bonus: il prossimo attacco a distanza diventa un fulmine: 4d8 al bersaglio (la metà se manchi) e 2d8 a chi gli sta entro 3 m." },
  { n: "Anti-individuazione", liv: 3, t: "Un bersaglio non può essere trovato con la divinazione per 8 ore." },
  { n: "Crescita vegetale", liv: 3, tempo: "1 azione o 8 ore", t: "Le piante diventano fittissime (terreno molto difficile) o più rigogliose per un anno." },
  { n: "Protezione dall'energia", liv: 3, conc: true, t: "Resistenza a un tipo di danno elementale." },
  { n: "Parlare con i vegetali", liv: 3, t: "Le piante ti parlano e ti obbediscono un po' per 10 minuti." },
  { n: "Respirare sott'acqua", liv: 3, rituale: true, t: "Fino a 10 creature respirano sott'acqua per 24 ore." },
  { n: "Camminare sull'acqua", liv: 3, rituale: true, t: "Fino a 10 creature camminano sui liquidi per 1 ora." },
  { n: "Muro di vento", liv: 3, conc: true, t: "Un muro di vento che devia frecce e creature piccole volanti." },
  { n: "Evoca creature silvane", liv: 4, conc: true, t: "Creature fatate che combattono al tuo fianco." },
  { n: "Libertà di movimento", liv: 4, t: "Per 1 ora niente terreno difficile, paralisi o trattenimento magico." },
  { n: "Vite afferrante", liv: 4, conc: true, t: "Azione bonus: una vite spunta da terra e, subito e poi a ogni tuo turno con l'azione bonus, tira a sé di 6 m una creatura che fallisce un tiro salvezza su Destrezza." },
  { n: "Localizzare creatura", liv: 4, conc: true, t: "Percepisci la direzione di una creatura che conosci entro 300 m." },
  { n: "Pelle di pietra", liv: 4, conc: true, t: "Resistenza ai danni contundenti, perforanti e taglienti non magici." },
  { n: "Comunione con la natura", liv: 5, rituale: true, tempo: "1 minuto", t: "Conosci il territorio intorno a te per 4,5 km." },
  { n: "Raffica di proiettili", liv: 5, t: "Una pioggia di proiettili in un cilindro di 12 m: 8d8 danni, Destrezza per dimezzare." },
  { n: "Faretra veloce", liv: 5, conc: true, t: "Azione bonus: due attacchi in più con un'arma a distanza a ogni turno." },
  { n: "Passo arboreo", liv: 5, conc: true, t: "Entri in un albero ed esci da un altro entro 150 m." },
];
const conosciuti = l => l < 2 ? 0 : 1 + Math.ceil(l / 2);   // 2 al 2°, 3 al 3°… 11 al 19°

/* le alternative di Tasha: valgono se il tavolo le usa e chi gioca le ha scelte */
const presa = (S, opz, id) => !!(opz && opz.tasha) && scelta(S || {}, id) === "si";
const dadoAvversario = l => l >= 14 ? 8 : l >= 6 ? 6 : 4;
/* gli incantesimi della Consapevolezza primitiva: sempre conosciuti, e uno alla volta senza slot */
const PRIMITIVA = [[3, "Parlare con gli animali"], [5, "Sensi animali"], [9, "Parlare con i vegetali"], [13, "Localizzare creatura"], [17, "Comunione con la natura"]];
const primitivi = l => PRIMITIVA.filter(([al]) => al <= l).map(([, n]) => n);

export default {
  id: "ranger", nome: "Ranger", dadoVita: 10, pfMedia: 6, ts: ["for", "des"],
  armature: ["leggera", "media"], magia: l => l >= 2, incantatore: "mezzo",
  asi: [4, 8, 12, 16, 19], stileAl: 2,
  attacchi: l => l >= 5 ? 2 : 1,
  sottoclasseAl: 3, nomeSottoclasse: "Archetipo del ranger",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza */
  creazione: {
    abilita: { quante: 3, tra: ["Addestrare animali", "Atletica", "Furtività", "Indagare", "Intuizione", "Natura", "Percezione", "Sopravvivenza"] },
    competenze: [["Armature", "Leggere e medie, scudi"], ["Armi", "Semplici e da guerra"]],
    equip: { armi: ["Spada corta", "Arco lungo"], oggetti: ["Corazza di scaglie", "Spada corta", "Faretra", "Frecce ×20", "Dotazione da esploratore"], indossa: ["Corazza di scaglie"] },
  },

  risorse(L, X, S, opz) {
    const r = risorseSlot(L);
    if (presa(S, opz, "nemico-favorito")) r.push({ k: "favorito", nome: "Avversario prescelto", testo: "Quando colpisci: marchi il bersaglio per 1 minuto · riposo lungo", max: X.P, riposo: "lungo" });
    if (L >= 3 && presa(S, opz, "primordiale")) r.push({ k: "primitiva", nome: "Consapevolezza primitiva", testo: `Una volta senza slot${L >= 5 ? " ciascuno" : ""}: ${primitivi(L).join(", ")} · riposo lungo`, max: primitivi(L).length, riposo: "lungo" });
    if (L >= 10 && presa(S, opz, "esploratore-abile")) r.push({ k: "instancabile", nome: "Instancabile", testo: "Azione: PF temporanei · riposo lungo", max: X.P, riposo: "lungo" });
    if (L >= 10 && presa(S, opz, "velo-natura")) r.push({ k: "veloNatura", nome: "Velo della natura", testo: "Azione bonus: invisibile fino al tuo prossimo turno · riposo lungo", max: X.P, riposo: "lungo" });
    return r;
  },
  extraDanni: (l, X, S, opz) => presa(S, opz, "nemico-favorito") ? [{ id: "favorito", nome: "Avversario prescelto", parti: [{ n: 1, f: dadoAvversario(l), t: "arma" }], volte: "turno", nota: "il primo colpo del turno contro chi hai marchiato" }] : [],
  incantesimiPronti: (l, S, opz) => presa(S, opz, "primordiale") ? primitivi(l) : [],
  carMagia: "sag",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.sag} · ${X.P + X.M.sag >= 0 ? "+" : ""}${X.P + X.M.sag} per colpire`,
  quantiConosciuti: conosciuti,
  maxLivelloIncantesimi: L => slotMezzo(L).length,
  /* i suoi, con il loro testo, più quelli che aggiunge Tasha (se è accesa) */
  incantesimiClasse: opz => [...INCANTESIMI_RANGER, ...incantesimiDi("ranger", opz).filter(i => !INCANTESIMI_RANGER.some(r => r.n === i.n))],

  novita(l, opz) {
    const f = [];
    if (l === 1) f.push(["Nemico prescelto", "Scegli un tipo di creatura: vantaggio a seguirne le tracce e a ricordare informazioni su di loro."],
      ["Esploratore nato", "Scegli un terreno: lì non ti perdi, viaggi più veloce e trovi il doppio del cibo."]);
    if (l === 2) f.push(["Incantesimi", `Slot di 1° livello e due incantesimi conosciuti.${opz.tasha ? " Puoi lanciarli con un focus druidico." : ""}`]);
    if (l === 3) f.push(["Consapevolezza primordiale", "Spendi uno slot per percepire certi tipi di creature entro 1,5 km."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 5) f.push(["Attacco extra", "Due attacchi quando usi l'azione di attacco."]);
    if (l % 4 === 1 && l >= 5 && l <= 17) f.push([`Slot di ${(l + 3) / 4}° livello`, "Puoi imparare incantesimi fino a questo livello."]);
    if (l === 6) f.push(["Nemico prescelto ed Esploratore nato migliorati", `Un nemico prescelto e un terreno prescelto in più.${opz.tasha ? " Con le alternative di Tasha: l'Avversario prescelto fa 1d6 danni, e l'Esploratore esperto si muove, si arrampica e nuota meglio." : ""}`]);
    if (l === 8) f.push(["Andatura sul territorio", "Il terreno difficile non magico non ti rallenta; vantaggio contro le piante magiche."]);
    if (l === 10) f.push(["Nascondersi in piena vista", "In un minuto ti mimetizzi con fango e foglie: +10 a Furtività finché resti fermo."],
      ["Esploratore nato migliorato", `Un terreno prescelto in più.${opz.tasha ? " L'Esploratore esperto di Tasha diventa invece Instancabile." : ""}`]);
    if (l === 14) f.push(["Svanire", "Ti nascondi come azione bonus e non lasci tracce non magiche."],
      ["Nemico prescelto migliorato", `Un nemico prescelto in più.${opz.tasha ? " L'Avversario prescelto di Tasha fa invece 1d8 danni." : ""}`]);
    if (l === 18) f.push(["Sensi ferini", "Combatti senza svantaggio contro chi non vedi entro 9 m."]);
    if (l === 20) f.push(["Sterminatore di nemici", "Una volta per turno +Sag al tiro per colpire o ai danni contro un nemico prescelto."]);
    if (conosciuti(l) > conosciuti(l - 1)) f.push(["Un incantesimo conosciuto in più", "Lo scegli tra quelli dei livelli di slot che hai."]);
    return f;
  },
  velocita: (L, S, opz) => L >= 6 && presa(S, opz, "esploratore-abile") ? { nome: "Girovago", metri: 1.5 } : null,
  privilegi(L, X, S, opz) {
    const f = [], usaFavorito = presa(S, opz, "nemico-favorito"), esperto = presa(S, opz, "esploratore-abile");
    const nemici = scelteTutte(S, "nemico-prescelto"), terreni = scelteTutte(S, "terreno");
    if (usaFavorito) f.push(["Avversario prescelto", `Quando colpisci una creatura puoi marchiarla per 1 minuto (concentrazione), senza spendere azioni: il primo colpo di ogni tuo turno contro di lei fa +1d${dadoAvversario(L)} danni, compreso quello con cui la marchi. ${X.P} usi per riposo lungo.`]);
    else f.push(["Nemico prescelto", `${nemici.length ? nemici.join(", ") : "da scegliere"}: vantaggio a seguirne le tracce e a ricordare informazioni su di loro.`]);
    if (esperto) {
      f.push(["Esploratore esperto", `Maestria in ${scelteElenco(S, "maestria-esploratore")[0] || "un'abilità"} e due lingue in più.`]);
      if (L >= 6) f.push(["Girovago", "+1,5 m di velocità, già inclusi, e ti arrampichi e nuoti con la stessa velocità."]);
      if (L >= 10) f.push(["Instancabile", `Azione: ricevi 1d8+${almeno1(X.M.sag)} PF temporanei. ${perRiposo(X.P)} Un riposo breve ti toglie anche un livello di indebolimento.`]);
    } else f.push(["Esploratore nato", `${terreni.length ? terreni.join(", ") : "da scegliere"}: nel terreno prescelto non ti perdi, viaggi più veloce e trovi il doppio del cibo.`]);
    if (L >= 3) f.push(presa(S, opz, "primordiale")
      ? ["Consapevolezza primitiva", `Conosci ${primitivi(L).join(", ")}, senza contare tra gli altri: ${L >= 5 ? "ognuno lo lanci" : "lo lanci"} una volta senza slot per riposo lungo.`]
      : ["Consapevolezza primordiale", "Azione e uno slot: per 1 minuto per livello dello slot percepisci aberrazioni, celestiali, draghi, elementali, folletti, immondi e non morti entro 1,5 km (9 km nel terreno prescelto)."]);
    if (L >= 5) f.push(["Attacco extra", "Due attacchi quando usi l'azione di attacco."]);
    if (L >= 8) f.push(["Andatura sul territorio", "Il terreno difficile non magico non ti rallenta."]);
    if (L >= 10) f.push(presa(S, opz, "velo-natura")
      ? ["Velo della natura", `Azione bonus: diventi invisibile, con ciò che porti addosso, fino all'inizio del tuo prossimo turno. ${perRiposo(X.P)}`]
      : ["Nascondersi in piena vista", "In 1 minuto ti mimetizzi con fango, foglie e fuliggine: contro un albero o un muro hai +10 a Furtività finché resti fermo e non fai niente."]);
    if (L >= 14) f.push(["Svanire", "Ti nascondi come azione bonus e non lasci tracce."]);
    if (L >= 18) f.push(["Sensi ferini", "Attacchi senza svantaggio anche chi non vedi, e senti dove sono le creature invisibili entro 9 m, se non si nascondono."]);
    if (L >= 20) f.push(["Sterminatore di nemici", `Una volta per turno: +${almeno1(X.M.sag)} al tiro per colpire o ai danni contro ${usaFavorito ? "chi hai marchiato" : "un tuo nemico prescelto"}. Puoi deciderlo anche dopo aver tirato.`]);
    return f;
  },
  scelte(l, S, opz) {
    const c = [];
    if (opz.tasha && l === 1) c.push({ id: "nemico-favorito", predefinita: "no", titolo: "Avversario prescelto (Tasha) al posto di Nemico prescelto?", opzioni: [{ id: "no", nome: "Tieni Nemico prescelto" }, { id: "si", nome: "Usa Avversario prescelto", testo: "Quando colpisci marchi il bersaglio per 1 minuto: danni in più al primo colpo di ogni turno. Serve la concentrazione." }] });
    if (opz.tasha && l === 1) c.push({ id: "esploratore-abile", predefinita: "no", titolo: "Esploratore esperto (Tasha) al posto di Esploratore nato?", opzioni: [{ id: "no", nome: "Tieni Esploratore nato" }, { id: "si", nome: "Usa Esploratore esperto", testo: "Maestria in un'abilità e due lingue; dal 6° livello +1,5 m di velocità, dal 10° PF temporanei con un'azione." }] });
    const favorito = presa(S, opz, "nemico-favorito"), esperto = presa(S, opz, "esploratore-abile");
    /* al 1° livello l'alternativa di Tasha si sceglie nella stessa finestra: chi la prende non deve scegliere quella di base */
    const senza = id => opz.tasha && l === 1 ? { senza: [id, "si"] } : {};
    if ([1, 6, 14].includes(l) && !favorito) c.push({ id: "nemico-prescelto", titolo: "Nemico prescelto", breve: "nemico", opzioni: NEMICI.filter(n => !scelteTutte(S, "nemico-prescelto").includes(n.id)), ...senza("nemico-favorito") });
    if ([1, 6, 10].includes(l) && !esperto) c.push({ id: "terreno", titolo: "Terreno prescelto", breve: "terreno", opzioni: TERRENI.filter(n => !scelteTutte(S, "terreno").includes(n.id)), ...senza("esploratore-abile") });
    if (opz.tasha && l === 3) c.push({ id: "primordiale", predefinita: "no", titolo: "Consapevolezza primitiva (Tasha) al posto di Consapevolezza primordiale?", opzioni: [{ id: "no", nome: "Tieni Consapevolezza primordiale" }, { id: "si", nome: "Usa Consapevolezza primitiva", testo: "Incantesimi in più che conosci sempre (Parlare con gli animali, poi altri quattro), ognuno una volta senza slot per riposo lungo." }] });
    if (opz.tasha && l === 1) c.push({ id: "maestria-esploratore", tipo: "maestria", quante: 1, titolo: "Esploratore esperto: maestria in un'abilità", con: ["esploratore-abile", "si"] });
    if (opz.tasha && l === 10) c.push({ id: "velo-natura", predefinita: "no", titolo: "Velo della natura (Tasha) al posto di Nascondersi in piena vista?", opzioni: [{ id: "no", nome: "Tieni Nascondersi in piena vista" }, { id: "si", nome: "Usa Velo della natura", testo: "Azione bonus: invisibile fino al tuo prossimo turno, tante volte per riposo lungo quanto la tua competenza." }] });
    if (opz.tasha && this.asi.includes(l) && S.styles.length) c.push({ id: "versatilita", titolo: "Versatilità marziale: cambiare lo stile?", tipo: "cambio-stile" });
    return c;
  },

  sottoclassi: {
    cacciatore: {
      nome: "Cacciatore", testo: "Tecniche per abbattere le prede più pericolose: scegli come colpire e come difenderti.",
      novita(l) {
        return { 3: [["Preda del cacciatore", "Scegli tra Uccisore di colossi, Sterminatore di giganti e Distruttore di orde."]],
          7: [["Tattiche difensive", "Scegli tra Sfuggire all'orda, Difesa dal multiattacco e Volontà d'acciaio."]],
          11: [["Multiattacco", "Scegli tra Raffica e Attacco turbinante."]],
          15: [["Difesa superiore del cacciatore", "Scegli tra Eludere, Resistere alla marea e Schivata prodigiosa."]] }[l] || [];
      },
      scelte(l) {
        const O = {
          3: ["preda", "Preda del cacciatore", [["colosso", "Uccisore di colossi", "+1d8 danni una volta per turno a chi è già ferito."], ["giganti", "Sterminatore di giganti", "Reazione: attacchi una creatura Grande o più grande che ti attacca."], ["orde", "Distruttore di orde", "Una volta per turno attacchi una seconda creatura vicina alla prima."]]],
          7: ["tattiche", "Tattiche difensive", [["orda", "Sfuggire all'orda", "Svantaggio agli attacchi di opportunità contro di te."], ["multi", "Difesa dal multiattacco", "+4 alla CA contro gli altri attacchi di una creatura che ti ha colpito."], ["volonta", "Volontà d'acciaio", "Vantaggio ai tiri salvezza contro la paura."]]],
          11: ["multiattacco", "Multiattacco", [["raffica", "Raffica", "Un attacco a distanza contro ogni creatura entro 3 m da un punto."], ["turbine", "Attacco turbinante", "Un attacco in mischia contro ogni creatura entro 1,5 m."]]],
          15: ["difesa", "Difesa superiore del cacciatore", [["eludere", "Eludere", "Nessun danno se superi un tiro su Destrezza per dimezzare."], ["marea", "Resistere alla marea", "Reazione: un attacco mancato contro di te colpisce un'altra creatura."], ["schivata", "Schivata prodigiosa", "Reazione: dimezzi i danni di un attacco."]]],
        }[l];
        return O ? [{ id: O[0], titolo: O[1], opzioni: O[2].map(([id, nome, testo]) => ({ id, nome, testo })) }] : [];
      },
      privilegi(L, X, S) {
        const nomi = { colosso: "Uccisore di colossi", giganti: "Sterminatore di giganti", orde: "Distruttore di orde", orda: "Sfuggire all'orda", multi: "Difesa dal multiattacco",
          volonta: "Volontà d'acciaio", raffica: "Raffica", turbine: "Attacco turbinante", eludere: "Eludere", marea: "Resistere alla marea", schivata: "Schivata prodigiosa" };
        return ["preda", "tattiche", "multiattacco", "difesa"].map(k => scelta(S, k)).filter(Boolean)
          .map(v => [nomi[v], this.scelte({ colosso: 3, giganti: 3, orde: 3, orda: 7, multi: 7, volonta: 7, raffica: 11, turbine: 11, eludere: 15, marea: 15, schivata: 15 }[v])[0].opzioni.find(o => o.id === v).testo]);
      },
    },
    ...RANGER,
  },
};
