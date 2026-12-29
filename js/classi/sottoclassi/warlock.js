/* I patroni del warlock oltre all'Immondo: Signore Fatato e Grande Antico (Manuale del Giocatore), Genio e Insondabile
   (Calderone di Tasha). Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, perRiposo, scelta } from "../comune.js";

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
  scelte: l => l === 1 ? [{ id: "tipo-genio", titolo: "Che genio è il tuo patrono?", opzioni: Object.entries(GENI).map(([id, g]) => ({ id, nome: g.nome, testo: `${g.testo} In più puoi imparare ${e(Object.values(g.nomi))}.` })) }] : [],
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

export const WARLOCK = { "signore-fatato": signoreFatato, "grande-antico": grandeAntico, genio, insondabile };
