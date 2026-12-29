/* Gli archetipi del guerriero oltre al Campione: Maestro di Battaglia e Cavaliere Mistico (Manuale del Giocatore),
   Guerriero Psionico e Cavaliere Runico (Calderone di Tasha).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, scelta, scelteElenco, cdDi, volte, almeno1, conMod, dadoPsi, energiaPsionica, recuperoPsionico } from "../comune.js";
import { unTerzo, conMagia } from "../terzi.js";

/* ---------- Maestro di Battaglia ---------- */
const dadoSup = l => l >= 18 ? 12 : l >= 10 ? 10 : 8, quantiSup = l => l >= 15 ? 6 : l >= 7 ? 5 : 4;
/* mentre si sceglie non ci sono ancora i numeri (X): restano le parole */
const ts = (X, su) => `tiro salvezza su ${su}${X ? ` CD ${cdDi(X, "for", "des")}` : ""}`;
const piu = (d, X, car, nome) => X ? conMod(d, X.M[car]) : `${d} + ${nome}`;
const COLPO = "Quando colpisci con un'arma";
/* Le manovre: [nome-chiave, nome, quando si usa, che cosa fa (d: il dado), "tasha" se viene dal Calderone] */
const MANOVRE = [
  ["attacco-adescante", "Attacco adescante", COLPO, (d, X) => `+${d} ai danni e ${ts(X, "Saggezza")}: se fallisce, il bersaglio ha svantaggio quando attacca altri, fino alla fine del tuo prossimo turno.`],
  ["attacco-affondo", "Attacco con affondo", "Prima di un attacco in mischia", d => `la tua portata cresce di 1,5 m per quell'attacco, e +${d} ai danni se va a segno.`],
  ["attacco-finta", "Attacco con finta", "Azione bonus, contro una creatura entro 1,5 m", d => `vantaggio al tuo prossimo attacco contro di lei in questo turno, e +${d} ai danni se va a segno.`],
  ["attacco-manovra", "Attacco con manovra", COLPO, d => `+${d} ai danni; un compagno che ti vede o ti sente può muoversi con la sua reazione di metà della velocità, senza attacchi di opportunità dal bersaglio.`],
  ["attacco-spazzata", "Attacco con spazzata", "Quando colpisci in mischia", d => `un'altra creatura entro 1,5 m dal bersaglio e alla tua portata subisce ${d} danni dello stesso tipo, se il tuo tiro per colpire basta anche per lei.`],
  ["attacco-spinta", "Attacco con spinta", COLPO, (d, X) => `+${d} ai danni; se il bersaglio è Grande o più piccolo, ${ts(X, "Forza")} o lo spingi fino a 4,5 m.`],
  ["attacco-disarmante", "Attacco disarmante", COLPO, (d, X) => `+${d} ai danni e ${ts(X, "Forza")}: se fallisce, il bersaglio lascia cadere un oggetto che tiene, a tua scelta.`],
  ["attacco-minaccioso", "Attacco minaccioso", COLPO, (d, X) => `+${d} ai danni e ${ts(X, "Saggezza")}: se fallisce, il bersaglio è spaventato da te fino alla fine del tuo prossimo turno.`],
  ["attacco-preciso", "Attacco preciso", "Quando tiri per colpire con un'arma", d => `+${d} al tiro, deciso prima o dopo aver tirato, ma prima di sapere com'è andata.`],
  ["attacco-sbilanciante", "Attacco sbilanciante", COLPO, (d, X) => `+${d} ai danni; se il bersaglio è Grande o più piccolo, ${ts(X, "Forza")} o cade prono.`],
  ["colpo-comandante", "Colpo del comandante", "Azione bonus, rinunciando a uno dei tuoi attacchi", d => `un compagno che ti vede o ti sente attacca subito con un'arma usando la sua reazione, con +${d} ai danni.`],
  ["colpo-distraente", "Colpo distraente", COLPO, d => `+${d} ai danni; il primo attacco di un altro contro quel bersaglio, prima del tuo prossimo turno, ha vantaggio.`],
  ["incoraggiamento", "Incoraggiamento", "Azione bonus", (d, X) => `un compagno che ti vede o ti sente riceve ${piu(d, X, "car", "Carisma")} PF temporanei.`],
  ["parata", "Parata", "Reazione, quando una creatura ti colpisce in mischia", (d, X) => `i danni calano di ${piu(d, X, "des", "Destrezza")}.`],
  ["replica", "Replica", "Reazione, quando una creatura ti manca in mischia", d => `un tuo attacco in mischia contro di lei, con +${d} ai danni.`],
  ["scarto-elusivo", "Scarto elusivo", "Quando ti muovi", d => `+${d} alla CA finché non ti fermi.`],
  ["colpo-afferrante", "Colpo afferrante", "Azione bonus, dopo aver colpito in mischia nel tuo turno", d => `provi ad afferrare quel bersaglio, con +${d} alla prova di Atletica.`, "tasha"],
  ["imboscata", "Imboscata", "Quando tiri Furtività o l'iniziativa", d => `+${d} al tiro, se non sei incapacitato.`, "tasha"],
  ["lancio-rapido", "Lancio rapido", "Azione bonus", d => `estrai un'arma da lancio e la scagli subito: un attacco a distanza, con +${d} ai danni.`, "tasha"],
  ["preparazione", "Preparazione", "Reazione, quando una creatura che vedi entra nella portata della tua arma da mischia", d => `un attacco contro di lei, con +${d} ai danni.`, "tasha"],
  ["presenza-imponente", "Presenza imponente", "In una prova di Intimidire, Intrattenere o Persuasione", d => `+${d} alla prova.`, "tasha"],
  ["scambio", "Scambio", "Nel tuo turno, accanto a una creatura consenziente, con 1,5 m di movimento", d => `vi scambiate di posto senza attacchi di opportunità; poi uno dei due, a tua scelta, ha +${d} alla CA fino all'inizio del tuo prossimo turno.`, "tasha"],
  ["valutazione-tattica", "Valutazione tattica", "In una prova di Indagare, Intuizione o Storia", d => `+${d} alla prova.`, "tasha"],
];
const nManovre = l => l === 3 ? 3 : [7, 10, 15].includes(l) ? 2 : 0;

const maestroBattaglia = { fonte: "Manuale del Giocatore", ...compatta({
  nome: "Maestro di Battaglia", testo: "Il combattimento come arte: manovre che disarmano, spingono, proteggono, pagate con i dadi di superiorità.",
  per: {
    3: [["Superiorità in combattimento", "Impari tre manovre e hai quattro dadi di superiorità (d8) per usarle: tornano con un riposo breve.",
        (L, X, S) => `${quantiSup(L)} dadi di superiorità (d${dadoSup(L)}), che tornano con un riposo breve. Ogni manovra ne spende uno, e a ogni attacco se ne lega una sola.${scelteElenco(S, "manovre").length ? "" : " Le manovre sono ancora da scegliere."}`],
      ["Studioso della guerra", "Competenza in un tipo di strumenti da artigiano, a tua scelta.",
        (L, X, S) => { const s = scelta(S, "studioso-guerra"); return s ? `Competenza in: ${s}.` : "Competenza in un tipo di strumenti da artigiano: ancora da scegliere."; }]],
    7: [["Altre due manovre e un quinto dado", "Le manovre si scelgono qui sotto.", null],
      ["Conosci il tuo nemico", "Dopo un minuto passato a osservare qualcuno fuori dallo scontro, il master ti dice se in due cose è più forte di te, alla pari o più debole.",
        "Osservi o parli con una creatura per almeno 1 minuto, fuori dallo scontro: il master ti dice se in due cose a tua scelta ti è superiore, pari o inferiore. Forza, Destrezza, Costituzione, CA, PF attuali, livelli di classe in tutto, livelli da guerriero."]],
    10: [["Altre due manovre, e i dadi diventano d10", "Le manovre si scelgono qui sotto.", null]],
    15: [["Altre due manovre e un sesto dado", "Le manovre si scelgono qui sotto.", null],
      ["Implacabile", "Se tiri l'iniziativa e non hai più dadi di superiorità, ne recuperi uno."]],
    18: [["I dadi di superiorità diventano d12", "Il massimo.", null]],
  },
  voci: (L, X, S) => MANOVRE.filter(m => scelteElenco(S, "manovre").includes(m[0])).map(([, nome, quando, fa]) => [`Manovra: ${nome}`, `${quando}, un dado di superiorità: ${fa(`1d${dadoSup(L)}`, X)}`]),
  scelte: (l, S, opz) => {
    const prese = scelteElenco(S, "manovre"), n = nManovre(l);
    return n ? [...(l === 3 ? [{ id: "studioso-guerra", tipo: "testo", titolo: "Studioso della guerra: quali strumenti da artigiano?", segnaposto: "Per esempio: strumenti da fabbro" }] : []),
      { id: "manovre", titolo: n > 2 ? "Manovre: scegline tre" : "Manovre: altre due", quante: n,
        opzioni: MANOVRE.filter(m => !prese.includes(m[0]) && (!m[4] || opz.tasha)).map(([id, nome, quando, fa, t]) => ({ id, nome, testo: `${quando}: ${fa("1 dado")}${t ? " (Tasha)" : ""}` })) }] : [];
  },
  risorse: L => [{ k: "superiorita", nome: `Dadi di superiorità (d${dadoSup(L)})`, una: "dado di superiorità", testo: "Uno per ogni manovra · riposo breve", max: quantiSup(L), riposo: "breve" }],
}) };

/* ---------- Cavaliere Mistico ---------- */
const cavaliereMistico = { fonte: "Manuale del Giocatore", lancia: unTerzo({ abiurazione: "abiurazione", invocazione: "invocazione" }), ...compatta({
  nome: "Cavaliere Mistico", testo: "Spada e magia insieme: incantesimi da mago per proteggersi e per colpire, e un'arma che torna sempre in mano.",
  per: conMagia({
    3: [["Legame con l'arma", "Un rituale di 1 ora ti lega a un'arma: nessuno può togliertela di mano, e con l'azione bonus torna da te.",
        "Azione bonus: l'arma a cui sei legato ti torna in mano, se è sullo stesso piano. Il legame si crea con un rituale di 1 ora, per due armi al massimo; finché non sei incapacitato nessuno può disarmarti."]],
    7: [["Magia da guerra", "Se con l'azione lanci un trucchetto, puoi fare un attacco con un'arma come azione bonus.",
        L => `Azione bonus, dopo aver usato l'azione per ${L >= 18 ? "un incantesimo o un trucchetto" : "un trucchetto"}: un attacco con un'arma.`]],
    10: [["Colpo mistico", "Quando colpisci con un'arma: il bersaglio ha svantaggio al suo prossimo tiro salvezza contro un tuo incantesimo, fino alla fine del tuo prossimo turno."]],
    15: [["Carica arcana", "Quando usi Azione impetuosa ti teletrasporti fino a 9 m, in uno spazio libero che vedi, prima o dopo l'azione in più."]],
    18: [["Magia da guerra, dopo ogni incantesimo", "L'attacco con l'azione bonus vale dopo qualunque incantesimo, non solo dopo un trucchetto.", null]],
  }),
}) };

/* ---------- Guerriero Psionico ---------- */
const POI = "poi costa un dado di energia psionica", dadoCon = (L, X) => conMod(`1d${dadoPsi(L)}`, X.M.int);
const guerrieroPsionico = { fonte: "Calderone di Tasha", resiste: l => l >= 10 ? ["Psichico"] : [], ...compatta({
  nome: "Guerriero Psionico", testo: "La mente come arma: scudi invisibili, colpi più pesanti, oggetti e persone spostati col pensiero.",
  per: {
    3: [["Potere psionico", "Una riserva di dadi (d6), il doppio del tuo bonus di competenza, che torna con un riposo lungo. Uno lo recuperi con l'azione bonus, una volta per riposo breve.",
        (L, X) => `${2 * X.P} dadi di energia psionica (d${dadoPsi(L)}), che tornano con un riposo lungo; uno si recupera anche prima, con Recupero psionico.`],
      ["Campo protettivo", "Reazione, un dado: riduci i danni che subisci tu o una creatura che vedi entro 9 m.",
        (L, X) => `Reazione, quando tu o una creatura che vedi entro 9 m subite danni, un dado di energia psionica: i danni calano di ${dadoCon(L, X)} (almeno 1).`],
      ["Colpo psionico", "Una volta per turno, un dado: danni da forza in più a chi hai colpito con un'arma.",
        (L, X) => `Una volta per turno, quando colpisci con un'arma un bersaglio entro 9 m, un dado di energia psionica: altri ${dadoCon(L, X)} danni da forza.`],
      ["Movimento telecinetico", "Azione: sposti fino a 9 m un oggetto o una creatura consenziente. Una volta per riposo breve, poi costa un dado.",
        `Azione: sposti fino a 9 m, in uno spazio libero che vedi, un oggetto che nessuno porta (Grande o più piccolo) o una creatura consenziente, non te, che vedi entro 9 m. Una volta per riposo breve, ${POI}.`]],
    5: [["I dadi psionici diventano d8", "E crescono di numero ogni volta che cresce il bonus di competenza.", null]],
    7: [["Balzo psionico", "Azione bonus: fino alla fine del turno voli al doppio della tua velocità. Una volta per riposo breve, poi costa un dado.",
        `Azione bonus: fino alla fine del turno voli al doppio della tua velocità. Una volta per riposo breve, ${POI}.`],
      ["Spinta telecinetica", "Quando colpisci con Colpo psionico: il bersaglio fa un tiro salvezza su Forza o cade prono, o si sposta di 3 m.",
        (L, X) => `Quando colpisci e fai danni con Colpo psionico: tiro salvezza su Forza CD ${cdDi(X, "int")}, o il bersaglio cade prono oppure si sposta fino a 3 m in orizzontale, a tua scelta.`]],
    10: [["Scudo mentale", "Resistenza ai danni psichici, e un dado per liberarti da ciò che ti affascina o ti spaventa.",
        "Resistenza ai danni psichici, già segnata sulla scheda. Se cominci il turno affascinato o spaventato puoi spendere un dado di energia psionica: finiscono tutti gli effetti che ti danno quelle condizioni."]],
    11: [["I dadi psionici diventano d10", "Tutti i poteri crescono con loro.", null]],
    15: [["Baluardo della forza", "Azione bonus: mezza copertura per te e per i tuoi compagni vicini, per 1 minuto.",
        (L, X) => `Azione bonus: per 1 minuto, o finché non sei incapacitato, ${almeno1(X.M.int) === 1 ? "una creatura che vedi" : `fino a ${almeno1(X.M.int)} creature che vedi`} entro 9 m, anche tu, ${almeno1(X.M.int) === 1 ? "ha" : "hanno"} mezza copertura: +2 alla CA e ai tiri salvezza su Destrezza. Una volta per riposo lungo, ${POI}.`]],
    17: [["I dadi psionici diventano d12", "Il massimo.", null]],
    18: [["Maestro della telecinesi", "Lanci Telecinesi senza componenti, e finché ti concentri attacchi anche con l'azione bonus.",
        `Azione: lanci Telecinesi senza componenti, con l'Intelligenza. Finché ti concentri, in ogni tuo turno (anche quello in cui la lanci) un attacco con un'arma come azione bonus. Una volta per riposo lungo, ${POI}.`]],
  },
  risorse: (l, X) => {
    const poi = { k: "psiGuerriero", costo: 1 }, uno = (dal, k, nome, testo, riposo) => l >= dal ? [{ k, nome, testo: `${testo} · riposo ${riposo}`, max: 1, riposo, poi }] : [];
    return [energiaPsionica("psiGuerriero", l, X), recuperoPsionico("psiRecuperoGuerriero"),
      ...uno(3, "telecinesi", "Movimento telecinetico", "Una volta gratis, poi un dado", "breve"), ...uno(7, "balzoPsionico", "Balzo psionico", "Una volta gratis, poi un dado", "breve"),
      ...uno(15, "baluardoForza", "Baluardo della forza", "Una volta gratis, poi un dado", "lungo"), ...uno(18, "maestroTelecinesi", "Maestro della telecinesi", "Una volta gratis, poi un dado", "lungo")];
  },
}) };

/* ---------- Cavaliere Runico ---------- */
const cdRune = X => `CD ${cdDi(X, "cos")}`;
/* Le rune: [nome-chiave, nome, da che livello, risorsa, quando si richiama, che cosa fa, che cosa dà sempre] */
const RUNE = [
  ["nuvole", "Runa delle nuvole", 3, "runaNuvole", "Reazione, quando tu o una creatura che vedi entro 9 m venite colpiti da un attacco", () => "il colpo va a segno su un'altra creatura entro 9 m da te, a tua scelta tranne l'attaccante, con lo stesso tiro per colpire.", "vantaggio alle prove di Inganno e Rapidità di mano"],
  ["fuoco", "Runa del fuoco", 3, "runaFuoco", "Quando colpisci con un'arma", X => `+2d6 danni da fuoco e tiro salvezza su Forza${X ? ` ${cdRune(X)}` : ""}, o il bersaglio resta trattenuto per 1 minuto e subisce 2d6 danni da fuoco all'inizio di ogni suo turno; alla fine del turno ripete il tiro.`, "competenza doppia nelle prove con gli strumenti in cui sei competente"],
  ["gelo", "Runa del gelo", 3, "runaGelo", "Azione bonus", () => "per 10 minuti +2 a tutte le prove e ai tiri salvezza su Forza e Costituzione.", "vantaggio alle prove di Addestrare animali e Intimidire"],
  ["pietre", "Runa delle pietre", 3, "runaPietre", "Reazione, quando una creatura che vedi finisce il turno entro 9 m da te", X => `tiro salvezza su Saggezza${X ? ` ${cdRune(X)}` : ""}, o per 1 minuto è affascinata da te, incapacitata e ferma sul posto; alla fine di ogni suo turno ripete il tiro.`, "vantaggio alle prove di Intuizione e scurovisione fino a 36 m"],
  ["colline", "Runa delle colline", 7, "runaColline", "Azione bonus", () => "per 1 minuto resistenza ai danni contundenti, perforanti e taglienti.", "vantaggio ai tiri salvezza contro il veleno e resistenza ai suoi danni"],
  ["tempeste", "Runa delle tempeste", 7, "runaTempeste", "Azione bonus", () => "per 1 minuto, con la reazione, dai vantaggio o svantaggio a un attacco, una prova o un tiro salvezza tuo o di una creatura che vedi entro 18 m.", "vantaggio alle prove di Arcano, e non puoi essere sorpreso se non sei incapacitato"],
];
const nRune = l => l === 3 ? 2 : [7, 10, 15].includes(l) ? 1 : 0, runeDi = S => RUNE.filter(r => scelteElenco(S, "rune").includes(r[0]));
const dadoGigante = l => l >= 18 ? 10 : l >= 10 ? 8 : 6;
const cavaliereRunico = { fonte: "Calderone di Tasha", resiste: (l, S) => runeDi(S).some(r => r[0] === "colline") ? ["Veleno"] : [], ...compatta({
  nome: "Cavaliere Runico", testo: "Le rune dei giganti incise su ciò che porti, e la loro statura quando serve.",
  per: {
    3: [["Competenze del Cavaliere Runico", "Competenza negli strumenti da fabbro; sai parlare, leggere e scrivere il gigante."],
      ["Intagliatore di rune", "Conosci due rune, da scegliere qui sotto. Dopo ogni riposo lungo le incidi su oggetti che porti: ognuna aiuta sempre in qualcosa e si può richiamare una volta per riposo breve.",
        (L, X, S) => `Dopo ogni riposo lungo incidi ${runeDi(S).length > 1 ? `le tue ${runeDi(S).length} rune` : "le tue rune"} su armi, armature, scudi, gioielli o altri oggetti che porti, una per oggetto. Ognuna si richiama ${volte(L >= 15 ? 2 : 1)} per riposo breve. ${cdRune(X)}.${runeDi(S).length ? "" : " Le rune sono ancora da scegliere."}`],
      ["Potenza del gigante", "Azione bonus: per 1 minuto diventi Grande, hai vantaggio con la Forza e una volta per turno fai 1d6 danni in più.",
        (L, X) => `Azione bonus, ${volte(X.P)} per riposo lungo: per 1 minuto diventi Grande${L >= 18 ? " o Enorme (1,5 m di portata in più)" : ""} se c'è spazio, hai vantaggio alle prove e ai tiri salvezza su Forza e, una volta per turno, +1d${dadoGigante(L)} ai danni con un'arma o senz'armi.`]],
    7: [["Un'altra runa", "Da adesso puoi scegliere anche quelle delle colline e delle tempeste.", null],
      ["Scudo runico", "Reazione: chi ha colpito un tuo compagno entro 18 m ritira il d20.",
        (L, X) => `Reazione, quando un'altra creatura che vedi entro 18 m viene colpita da un attacco: chi attacca ritira il d20 e vale il nuovo risultato. ${volte(X.P).replace(/^./, c => c.toUpperCase())} per riposo lungo.`]],
    10: [["Un'altra runa", "La scegli qui sotto.", null],
      ["Statura torreggiante", "Cresci in altezza di 3d4 cm, per sempre; con Potenza del gigante i danni in più diventano 1d8."]],
    15: [["Un'altra runa", "La scegli qui sotto.", null], ["Maestro delle rune", "Ogni runa si può richiamare due volte per riposo breve.", null]],
    18: [["Colosso runico", "Con Potenza del gigante i danni in più diventano 1d10, e puoi diventare Enorme, con 1,5 m di portata in più."]],
  },
  voci: (L, X, S) => runeDi(S).map(([, nome, , , quando, fa, sempre]) => [nome, `${quando}: ${fa(X)} Sempre attivo: ${sempre}.`]),
  scelte: (l, S) => {
    const n = nRune(l), prese = scelteElenco(S, "rune");
    return n ? [{ id: "rune", titolo: n > 1 ? "Rune: scegline due" : "Rune: scegline un'altra", quante: n,
      opzioni: RUNE.filter(r => r[2] <= l && !prese.includes(r[0])).map(([id, nome, , , quando, fa, sempre]) => ({ id, nome, testo: `${quando}: ${fa()} Sempre attivo: ${sempre}.` })) }] : [];
  },
  risorse: (l, X, S) => [{ k: "gigante", nome: "Potenza del gigante", testo: "Azione bonus: 1 minuto più grande e più forte · riposo lungo", max: X.P, riposo: "lungo" },
    ...(l >= 7 ? [{ k: "scudoRunico", nome: "Scudo runico", testo: "Reazione: chi ha colpito un compagno ritira · riposo lungo", max: X.P, riposo: "lungo" }] : []),
    ...runeDi(S).map(([, nome, , k]) => ({ k, nome, testo: "Richiamarla · riposo breve", max: l >= 15 ? 2 : 1, riposo: "breve" }))],
  extraDanni: l => [{ id: "gigante", nome: "Potenza del gigante", parti: [{ n: 1, f: dadoGigante(l), t: "arma" }], volte: "turno", nota: "mentre Potenza del gigante è attiva" }],
}) };

export const GUERRIERO = { "maestro-battaglia": maestroBattaglia, "cavaliere-mistico": cavaliereMistico, "guerriero-psionico": guerrieroPsionico, "cavaliere-runico": cavaliereRunico };
