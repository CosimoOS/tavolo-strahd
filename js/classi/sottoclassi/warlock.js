/* I patroni del warlock oltre all'Immondo: Signore Fatato e Grande Antico (Manuale del Giocatore), Genio e Insondabile
   (Calderone di Tasha), Celestiale e Lama del sortilegio (Guida di Xanathar). Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, conMod, perRiposo, scelta } from "../comune.js";
import { INCANTESIMI_ATTACCO } from "../../regole/magia.js";
import { dueMani, senzArmi } from "../../regole/stili.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha";
const una = (k, nome, testo, riposo = "breve") => ({ k, nome, testo: `${testo} · riposo ${riposo}`, max: 1, riposo });

/** Il patrono allarga l'elenco da cui si imparano gli incantesimi: ne aggiunge al 1°, 3°, 5°, 7° e 9° livello, quando crescono gli slot.
    Non si conoscono da soli: si scelgono come gli altri. per: { 1: [nomi], 3: […], … }; di: ciò che aggiunge una scelta (il tipo di genio),
    che inPiu(livello) spiega; note: { livello: testo } quando un incantesimo preso così ha qualcosa di diverso dal solito.
    → voci: quelle da mettere a ogni livello in compatta; elenco: (L, S) => tutti i nomi fino a quel livello */
const LIVELLI = [1, 3, 5, 7, 9], e = nomi => nomi.length > 1 ? `${nomi.slice(0, -1).join(", ")} e ${nomi[nomi.length - 1]}` : nomi[0];
export function delPatrono(nome, per, { di = null, inPiu = () => "", note = {} } = {}) {
  const elenco = (L, S) => LIVELLI.filter(l => l <= L).flatMap(l => [...per[l], ...(di ? di(l, S || {}) : [])]);
  const voci = l => [[nome, l === 1 ? `Tra gli incantesimi che puoi imparare entra${per[1].length > 1 ? "no" : ""} ${e(per[1])}; altri arrivano al 3°, 5°, 7° e 9° livello.${inPiu(l)} Li scegli come gli altri: non li conosci da solo.` : `Puoi imparare anche ${e(per[l])}.${inPiu(l)}${note[l] ? ` ${note[l]}` : ""}`,
    l === 1 ? (L, X, S) => [`Puoi imparare anche: ${elenco(L, S).join(", ")}.`, ...LIVELLI.filter(x => x <= L && note[x]).map(x => note[x])].join(" ") : null]];
  return { elenco, voci };
}

const fatato = delPatrono("Incantesimi del Signore Fatato", { 1: ["Luminescenza", "Sonno"], 3: ["Calmare emozioni", "Forza fantasmagorica"], 5: ["Intermittenza", "Crescita vegetale"], 7: ["Dominare bestie", "Invisibilità superiore"], 9: ["Dominare persone", "Sembrare"] });
const signoreFatato = { fonte: PHB, elencoInPiu: fatato.elenco, ...compatta({
  nome: "Il Signore Fatato", testo: "Un patto con un signore della Selva Fatata: incanti, spaventi, e sparisci nella nebbia.",
  per: {
    1: [...fatato.voci(1), ["Presenza fatata", "Azione: chi ti sta vicino resta affascinato o spaventato fino alla fine del tuo prossimo turno. Una volta per riposo breve.",
      (L, X) => `Azione: le creature in un cubo di 3 m che parte da te fanno un tiro salvezza su Saggezza CD ${cdDi(X, "car")}. Chi fallisce è affascinato o spaventato da te, a tua scelta e uguale per tutti, fino alla fine del tuo prossimo turno. Una volta per riposo breve.`]],
    3: fatato.voci(3), 5: fatato.voci(5),
    6: [["Fuga nella nebbia", "Reazione, quando subisci danni: diventi invisibile e ti teletrasporti in un posto libero che vedi entro 18 m. Resti invisibile fino all'inizio del tuo prossimo turno, o finché non attacchi o lanci un incantesimo. Una volta per riposo breve."]],
    7: fatato.voci(7), 9: fatato.voci(9),
    10: [["Difese seducenti", "Non puoi essere affascinato, e chi ci prova rischia di restare affascinato da te.",
      (L, X) => `Non puoi essere affascinato. Quando un'altra creatura ci prova, con la reazione le rivolti contro l'incanto: tiro salvezza su Saggezza CD ${cdDi(X, "car")}, o è affascinata da te per 1 minuto o finché non subisce danni.`]],
    14: [["Delirio oscuro", "Azione: una creatura si crede persa in un regno di nebbia, affascinata o spaventata da te. Una volta per riposo breve.",
      (L, X) => `Azione (concentrazione): una creatura che vedi entro 18 m fa un tiro salvezza su Saggezza CD ${cdDi(X, "car")}. Se fallisce, per 1 minuto è affascinata o spaventata da te, a tua scelta, e si crede persa in un regno di nebbia: vede e sente soltanto sé stessa, te e l'illusione. Finisce prima se subisce danni. Una volta per riposo breve.`]],
  },
  risorse: L => [una("presenzaFatata", "Presenza fatata", "Azione: affascini o spaventi chi ti sta vicino"),
    ...(L >= 6 ? [una("fugaNebbia", "Fuga nella nebbia", "Reazione: invisibile e lontano fino a 18 m")] : []),
    ...(L >= 14 ? [una("delirioOscuro", "Delirio oscuro", "Azione: una creatura persa nella nebbia")] : [])],
}) };

const antico = delPatrono("Incantesimi del Grande Antico", { 1: ["Sussurri dissonanti", "Risata incontenibile"], 3: ["Individuazione dei pensieri", "Forza fantasmagorica"], 5: ["Chiaroveggenza", "Inviare"], 7: ["Dominare bestie", "Tentacoli neri"], 9: ["Dominare persone", "Telecinesi"] });
const grandeAntico = { fonte: PHB, resiste: l => l >= 10 ? ["Psichico"] : [], elencoInPiu: antico.elenco, ...compatta({
  nome: "Il Grande Antico", testo: "Un patto con qualcosa che sta oltre la realtà, e che forse non se n'è nemmeno accorto: parli nella mente degli altri, e la pieghi.",
  per: {
    1: [...antico.voci(1), ["Mente risvegliata", "Parli con la mente a qualsiasi creatura che vedi entro 9 m: non serve una lingua in comune, basta che ne capisca una."]],
    3: antico.voci(3), 5: antico.voci(5),
    6: [["Interdizione entropica", "Reazione, quando una creatura tira per colpirti: quel tiro ha svantaggio. Se ti manca, il tuo prossimo attacco contro di lei ha vantaggio, purché tu lo faccia entro la fine del tuo prossimo turno. Una volta per riposo breve."]],
    7: antico.voci(7), 9: antico.voci(9),
    10: [["Scudo dei pensieri", "Nessuno ti legge nel pensiero se non lo permetti tu. Resisti ai danni psichici, e chi te ne fa ne subisce altrettanti.",
      "Nessuno ti legge nel pensiero se non lo permetti tu. Resisti ai danni psichici, già segnato sulla scheda, e chi te ne fa ne subisce quanti ne subisci tu."]],
    14: [["Creare servitore", "Azione: tocchi un umanoide incapacitato, che resta affascinato da te finché qualcuno non gli lancia Rimuovi maledizione, la condizione non viene tolta in altro modo o non crei un altro servitore. Vi parlate con la mente finché siete sullo stesso piano."]],
  },
  risorse: L => L >= 6 ? [una("interdizioneEntropica", "Interdizione entropica", "Reazione: svantaggio a chi ti attacca")] : [],
}) };

/* Il Genio: che genio è si sceglie al 1° livello, e decide un incantesimo per livello di slot, il tipo dei danni e la resistenza */
const GENI = {
  dao: { nome: "Dao", testo: "Genio della terra: danni contundenti.", danni: "danni contundenti", resiste: "Contundente", nomi: { 1: "Santuario", 3: "Crescita spinosa", 5: "Fondersi nella pietra", 7: "Scolpire pietra", 9: "Muro di pietra" } },
  djinni: { nome: "Djinni", testo: "Genio dell'aria: danni da tuono.", danni: "danni da tuono", resiste: "Tuono", nomi: { 1: "Onda tonante", 3: "Folata di vento", 5: "Muro di vento", 7: "Invisibilità superiore", 9: "Sembrare" } },
  efreeti: { nome: "Efreeti", testo: "Genio del fuoco: danni da fuoco.", danni: "danni da fuoco", resiste: "Fuoco", nomi: { 1: "Mani brucianti", 3: "Raggio rovente", 5: "Palla di fuoco", 7: "Scudo di fuoco", 9: "Colpo infuocato" } },
  marid: { nome: "Marid", testo: "Genio dell'acqua: danni da freddo.", danni: "danni da freddo", resiste: "Freddo", nomi: { 1: "Nube di nebbia", 3: "Sfocatura", 5: "Tempesta di nevischio", 7: "Controllare acqua", 9: "Cono di freddo" } },
};
const genioDi = S => GENI[scelta(S || {}, "tipo-genio")] || null;
/* «Crescita spinosa (dao), Folata di vento (djinni), … o Sfocatura (marid)» */
const perGenio = l => Object.values(GENI).map(g => `${g.nomi[l]} (${g.nome.toLowerCase()})`).join(", ").replace(/, ([^,]*)$/, " o $1");
const delGenio = delPatrono("Incantesimi del Genio", { 1: ["Individuazione del bene e del male"], 3: ["Forza fantasmagorica"], 5: ["Creare cibo e acqua"], 7: ["Allucinazione mortale"], 9: ["Creazione"] },
  { di: (l, S) => genioDi(S) ? [genioDi(S).nomi[l]] : [], inPiu: l => ` In più, a seconda del genio: ${perGenio(l)}.` });
const TIPO = "danni del suo tipo (contundenti per un dao, da tuono per un djinni, da fuoco per un efreeti, da freddo per un marid)";
const genio = { fonte: TASHA, resiste: (l, S) => l >= 6 && genioDi(S) ? [genioDi(S).resiste] : [], elencoInPiu: delGenio.elenco, ...compatta({
  nome: "Il Genio", testo: "Un patto con un genio nobile: un recipiente in cui rifugiarti, la forza di un elemento e, un giorno, i desideri.",
  per: {
    1: [...delGenio.voci(1),
      ["Recipiente del genio", "Un oggetto minuscolo dono del genio, per esempio una lampada, un'urna o un anello: lo usi come focus da incantatore. Se lo perdi, un rituale di 1 ora te ne dà un altro.",
        (L, X) => `Un oggetto minuscolo dono del genio, per esempio una lampada, un'urna o un anello: lo usi come focus da incantatore. Ha CA ${cdDi(X, "car")}, ${L + X.P} PF ed è immune ai danni da veleno e psichici. Se lo perdi o si rompe, un rituale di 1 ora durante un riposo te ne dà un altro.`],
      ["Rifugio portatile", "Azione: sparisci nel recipiente, dove c'è una stanza comoda, e ci resti fino a qualche ora. Una volta per riposo lungo.",
        (L, X) => `Azione: sparisci nel recipiente, che resta dov'eri. Dentro c'è una stanza comoda, larga 12 m e alta 6: senti ciò che succede lì fuori e puoi restarci fino a ${2 * X.P} ore. Esci con un'azione bonus, nel posto libero più vicino; esci anche se il recipiente si rompe. Una volta per riposo lungo.`],
      ["Ira del genio", `Una volta per turno, quando colpisci nel tuo turno: aggiungi ${TIPO}, quanto il tuo bonus di competenza.`,
        (L, X, S) => `Una volta per turno, quando colpisci nel tuo turno: +${X.P} ${genioDi(S) ? genioDi(S).danni : TIPO}.`]],
    3: delGenio.voci(3), 5: delGenio.voci(5),
    6: [["Dono elementale", "Resisti ai danni del tipo del tuo genio, e con l'azione bonus voli per 10 minuti. Tante volte quanto il bonus di competenza per riposo lungo.",
      (L, X, S) => `Azione bonus: per 10 minuti voli a 9 m e resti sospeso in aria. In più ${genioDi(S) ? `resisti sempre ai ${genioDi(S).danni}, già segnato sulla scheda` : `resisti sempre ai ${TIPO}`}. ${perRiposo(X.P)}`]],
    7: delGenio.voci(7), 9: delGenio.voci(9),
    10: [["Santuario del recipiente", "Porti con te nel recipiente fino a 5 creature, e chi ci resta almeno 10 minuti ha i benefici di un riposo breve.",
      (L, X) => `Entrando nel recipiente porti con te fino a 5 creature consenzienti che vedi entro 9 m, e con un'azione bonus ne fai uscire quante vuoi; se esci tu, escono tutti. Chi ci resta almeno 10 minuti ha i benefici di un riposo breve, e recupera ${X.P} PF in più se spende Dadi Vita.`]],
    14: [["Desiderio limitato", "Azione: chiedi al recipiente l'effetto di un incantesimo fino al 6° livello, di qualsiasi classe, che si lancia con 1 azione. Vale subito, senza requisiti né componenti. Poi servono 1d4 riposi lunghi prima di poterlo rifare."]],
    17: [["Un desiderio vero", "Tra gli incantesimi di 9° livello per il tuo Arcanum mistico c'è anche Desiderio.", null]],
  },
  scelte: l => l === 1 ? [{ id: "tipo-genio", titolo: "Che genio è il tuo patrono?", breve: "genio", opzioni: Object.entries(GENI).map(([id, g]) => ({ id, nome: g.nome, testo: `${g.testo} In più puoi imparare ${e(Object.values(g.nomi))}.` })) }] : [],
  risorse: (L, X) => [una("rifugioPortatile", "Rifugio portatile", "Azione: entri nel recipiente", "lungo"),
    ...(L >= 6 ? [{ k: "donoElementale", nome: "Dono elementale", testo: "Azione bonus: voli per 10 minuti · riposo lungo", max: X.P, riposo: "lungo" }] : []),
    ...(L >= 14 ? [una("desiderioLimitato", "Desiderio limitato", "Azione: un incantesimo fino al 6° livello; poi servono 1d4 riposi lunghi", "lungo")] : [])],
}) };

const abissi = delPatrono("Incantesimi dell'Insondabile", { 1: ["Creare o distruggere acqua", "Onda tonante"], 3: ["Folata di vento", "Silenzio"], 5: ["Fulmine", "Tempesta di nevischio"], 7: ["Controllare acqua", "Evoca elementale (Tasha)"], 9: ["Cono di freddo", "Mano arcana"] },
  { note: { 7: "L'elementale che evochi così è sempre d'acqua.", 9: "La mano ha la forma di un tentacolo." } });
const dadiTentacolo = L => L >= 10 ? "2d8" : "1d8", frusta = (L, X) => `+${X.P + X.M.car} per colpire, ${dadiTentacolo(L)} danni da freddo`;
const insondabile = { fonte: TASHA, resiste: l => l >= 6 ? ["Freddo"] : [], elencoInPiu: abissi.elenco, ...compatta({
  nome: "L'Insondabile", testo: "Un patto con qualcosa che vive negli abissi: un tentacolo combatte al tuo fianco, e il mare ti riconosce.",
  per: {
    1: [...abissi.voci(1),
      ["Tentacolo delle profondità", "Azione bonus: un tentacolo spettrale spunta entro 18 m da te e colpisce chi gli sta vicino. Tante volte quanto il bonus di competenza per riposo lungo.",
        (L, X) => `Azione bonus: un tentacolo spettrale lungo 3 m spunta in un punto che vedi entro 18 m, e resta 1 minuto o finché non ne crei un altro. Appena compare attacca una creatura entro 3 m da lui: ${frusta(L, X)}, e fino all'inizio del tuo prossimo turno la sua velocità cala di 3 m. ${perRiposo(X.P)}`],
      ["Muovere il tentacolo", "Azione bonus, se il tentacolo c'è già: lo sposti fino a 9 m e lo fai attaccare di nuovo.",
        (L, X) => `Azione bonus, se il tentacolo c'è già: lo sposti fino a 9 m e ripeti l'attacco (${frusta(L, X)}, velocità −3 m).`],
      ["Dono del mare", "Nuoti a 12 m e respiri sott'acqua."]],
    3: abissi.voci(3), 5: abissi.voci(5),
    6: [["Anima oceanica", "Resisti ai danni da freddo, e quando siete tutti immersi nell'acqua tu e le altre creature vi capite, qualunque lingua parliate.",
        "Resisti ai danni da freddo, già segnato sulla scheda. Quando siete immersi nell'acqua, tu e le altre creature vi capite, qualunque lingua parliate."],
      ["Spirale guardiana", "Reazione, quando tu o una creatura che vedi subite danni entro 3 m dal tentacolo: quei danni calano di 1d8, di 2d8 dal 10° livello.",
        L => `Reazione, quando tu o una creatura che vedi subite danni entro 3 m dal tentacolo: quei danni calano di ${dadiTentacolo(L)}.`]],
    7: abissi.voci(7), 9: abissi.voci(9),
    10: [["Presa dei tentacoli", "Conosci sempre Tentacoli neri, senza contarlo tra gli altri, e una volta per riposo lungo lo lanci senza slot. Lanciandolo ottieni PF temporanei.",
        L => `Azione (concentrazione): lanci Tentacoli neri senza slot; lo conosci sempre, senza contarlo tra gli altri. Ogni volta che lanci questo incantesimo, anche con uno slot, ottieni ${L} PF temporanei, e i danni che subisci non te ne fanno perdere la concentrazione. Una volta per riposo lungo.`],
      ["Il tentacolo è più forte", "Il suo attacco fa 2d8 danni invece di 1d8, e la Spirale guardiana ne toglie 2d8.", null]],
    14: [["Immersione insondabile", "Azione: tu e fino a 5 creature consenzienti che vedi entro 9 m vi teletrasportate fino a 1,5 km, in uno specchio d'acqua che hai già visto, grande almeno come uno stagno, o entro 9 m dalla sua riva. Una volta per riposo breve."]],
  },
  pronti: { 10: ["Tentacoli neri"] },
  risorse: (L, X) => [{ k: "tentacolo", nome: "Tentacolo delle profondità", testo: "Azione bonus: compare e attacca · riposo lungo", max: X.P, riposo: "lungo" },
    ...(L >= 10 ? [una("presaTentacoli", "Presa dei tentacoli", "Tentacoli neri senza slot", "lungo")] : []),
    ...(L >= 14 ? [una("immersione", "Immersione insondabile", "Azione: fino a 1,5 km, attraverso l'acqua")] : [])],
}) };

/* ---------- Guida di Xanathar ---------- */
const XANATHAR = "Guida di Xanathar", car = X => Math.max(1, X.M.car);
const celeste = delPatrono("Incantesimi del Celestiale", { 1: ["Cura ferite", "Dardo tracciante"], 3: ["Ristorare inferiore", "Sfera infuocata"], 5: ["Luce diurna", "Rinascita"], 7: ["Guardiano della fede", "Muro di fuoco"], 9: ["Colpo infuocato", "Ristorare superiore"] });
const LUCE = /radiant|radios|fuoco/i;
const celestiale = { fonte: XANATHAR, resiste: l => l >= 6 ? ["Radioso"] : [], elencoInPiu: celeste.elenco,
  /* Anima radiosa: il Carisma in più agli incantesimi che fanno danni radianti o da fuoco */
  bonusIncantesimo: (nome, X, S, l) => { const e = INCANTESIMI_ATTACCO[nome]; return l >= 6 && e && (e.parti || []).some(p => LUCE.test(p.t)) ? Math.max(0, X.M.car) : 0; },
  ...compatta({
    nome: "Il Celestiale", testo: "Un patto con un essere dei piani superiori, un unicorno o un angelo: un po' della sua luce adesso è tua. In inglese: Celestial.",
    pronti: { 1: ["Luce", "Fiamma sacra"] },
    per: {
      1: [...celeste.voci(1), ["Trucchetti bonus", "Conosci Luce e Fiamma sacra, senza contarli tra gli altri."],
        ["Luce guaritrice", "Azione bonus: curi una creatura entro 18 m con una riserva di d6, tanti quanto 1 più il tuo livello da warlock. Tornano con un riposo lungo.",
          (L, X) => `Azione bonus: una creatura che vedi entro 18 m recupera ${car(X) === 1 ? "1d6" : `fino a ${car(X)}d6`} PF, presi dalla tua riserva di ${L + 1}d6. La riserva torna con un riposo lungo.`]],
      3: celeste.voci(3), 5: celeste.voci(5),
      6: [["Anima radiosa", "Resisti ai danni radianti, e sommi il Carisma a un danno degli incantesimi che bruciano o fanno luce.",
        (L, X) => `Resisti ai danni radianti, già segnato sulla scheda. Quando un tuo incantesimo fa danni radianti o da fuoco, +${Math.max(0, X.M.car)} a un suo tiro di danno contro un bersaglio: è già nei numeri.`]],
      7: celeste.voci(7), 9: celeste.voci(9),
      10: [["Resilienza celestiale", "Dopo ogni riposo, breve o lungo, tu e fino a cinque compagni ricevete PF temporanei.",
        (L, X) => `Dopo ogni riposo, breve o lungo, ricevi ${L + X.M.car} PF temporanei, e fino a cinque creature che vedi ne ricevono ${Math.floor(L / 2) + X.M.car}.`]],
      14: [["Vendetta incandescente", "Quando all'inizio del turno dovresti tirare contro la morte, ti rialzi in una vampata di luce. Una volta per riposo lungo.",
        (L, X) => `All'inizio del tuo turno, al posto di un tiro salvezza contro la morte: ti rialzi con metà dei tuoi PF massimi. Le creature che scegli entro 9 m subiscono ${conMod("2d8", X.M.car)} danni radianti e sono accecate fino alla fine del turno. Una volta per riposo lungo.`]],
    },
    riserva: (L, X) => ({ k: "luceGuaritrice", nome: "Luce guaritrice", testo: `Azione bonus: d6 per curare, ${X && car(X) > 1 ? `fino a ${car(X)} alla volta` : "uno alla volta"} · riposo lungo`, max: 1 + L, riposo: "lungo" }),
    risorse: L => L >= 14 ? [una("vendettaBruciante", "Vendetta incandescente", "Al posto di un tiro contro la morte ti rialzi", "lungo")] : [],
  }) };

const lame = delPatrono("Incantesimi della Lama del sortilegio", { 1: ["Punizione collerica", "Scudo"], 3: ["Punizione marchiante", "Sfocatura"], 5: ["Arma elementale", "Intermittenza"], 7: ["Allucinazione mortale", "Punizione demoralizzante"], 9: ["Cono di freddo", "Punizione esiliante"] });
const lamaMaledetta = { fonte: XANATHAR, armature: ["media"], elencoInPiu: lame.elenco,
  /* il Carisma per colpire e ferire: con le armi che non vogliono due mani, o con qualunque arma per chi ha il Patto della Lama */
  carArma: (l, a, magica, S) => !senzArmi(a) && (!dueMani(a) || scelta(S || {}, "dono-patto") === "lama") ? "car" : null,
  ...compatta({
    nome: "La Lama del Sortilegio", testo: "Un patto con un'arma senziente venuta dalla Coltre Oscura: combatti con il Carisma e maledici chi ti sta davanti. In inglese: Hexblade.",
    per: {
      1: [...lame.voci(1),
        ["Combattente del sortilegio", "Competenza nelle armature medie, negli scudi e nelle armi da guerra. Con un'arma che non vuole due mani usi il Carisma per colpire e per i danni.",
          (L, X, S) => `Competenza nelle armature medie, negli scudi e nelle armi da guerra. Dopo ogni riposo lungo tocchi un'arma che sai usare e che non vuole due mani: con quella usi il Carisma al posto di Forza o Destrezza. ${scelta(S, "dono-patto") === "lama" ? "Vale anche per ogni arma del patto, comprese quelle a due mani. " : ""}È già nei numeri.`],
        ["Maledizione della lama del sortilegio", "Azione bonus: maledici una creatura per 1 minuto, e la colpisci più forte. Una volta per riposo breve.",
          (L, X) => `Azione bonus: maledici una creatura che vedi entro 9 m, per 1 minuto. Contro di lei fai +${X.P} a ogni tiro di danno, e i tuoi attacchi sono critici con 19 o 20. Se muore recuperi ${Math.max(1, L + X.M.car)} PF. Una volta per riposo breve.`]],
      3: lame.voci(3), 5: lame.voci(5),
      6: [["Spettro maledetto", "Quando uccidi un umanoide puoi far sorgere il suo spettro, che ti ubbidisce fino al tuo prossimo riposo lungo.",
        (L, X) => `Quando uccidi un umanoide: dal corpo sorge uno spettro, con i numeri del Manuale dei Mostri, ${Math.floor(L / 2)} PF temporanei e +${Math.max(0, X.M.car)} per colpire. Agisce nel suo turno e ti ubbidisce fino al tuo prossimo riposo lungo. Una volta per riposo lungo.`]],
      7: lame.voci(7), 9: lame.voci(9),
      10: [["Armatura dei sortilegi", "Reazione, quando la creatura che hai maledetto ti colpisce con un attacco: tiri 1d6, e con 4 o più il colpo va a vuoto."]],
      14: [["Maestro dei sortilegi", "Quando la creatura maledetta muore puoi spostare la maledizione su un'altra che vedi entro 9 m, se non sei incapacitato. In quel caso non recuperi i PF."]],
    },
    risorse: L => [una("maledizioneLama", "Maledizione della lama del sortilegio", "Azione bonus: più danni e critico con 19 o 20"), ...(L >= 6 ? [una("spettroMaledetto", "Spettro maledetto", "Uno spettro al tuo servizio", "lungo")] : [])],
  }) };

export const WARLOCK = { "signore-fatato": signoreFatato, "grande-antico": grandeAntico, genio, insondabile, celestiale, "lama-maledetta": lamaMaledetta };
