/* Warlock (regole libere: SRD 5.1), con le opzioni di Tasha. Sottoclassi: L'Immondo qui sotto, gli altri patroni in sottoclassi/warlock.js.
   Magia del patto: pochi slot, tutti dello stesso livello, che tornano con un riposo breve. Li scrive la classe
   tra le sue risorse (incantatore: "patto"), non la tabella degli incantatori. Gli incantesimi vengono dall'elenco
   comune (incantesimi.js), più quelli che aggiunge il patrono (elencoInPiu). */
import { sg } from "../regole/base.js";
import { comeSiLancia } from "../regole/magia.js";
import { compatta, perRiposo, scelta, scelteElenco } from "./comune.js";
import { ELENCO, incantesimiDi, trucchettiDi, perNome } from "./incantesimi.js";
import { WARLOCK, delPatrono } from "./sottoclassi/warlock.js";

const CONOSCIUTI = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];
const conosciuti = l => CONOSCIUTI[Math.max(1, Math.min(20, l)) - 1];
const trucchetti = l => l >= 10 ? 4 : l >= 4 ? 3 : 2;
const nSlot = l => l >= 17 ? 4 : l >= 11 ? 3 : l >= 2 ? 2 : 1;
const livSlot = l => Math.min(5, Math.ceil(l / 2));
const nSuppliche = l => l === 2 ? 2 : [5, 7, 9, 12, 15, 18].includes(l) ? 1 : 0;   // quante se ne scelgono arrivando a quel livello
const ARCANUM = [[11, 6], [13, 7], [15, 8], [17, 9]];   // [livello da warlock, livello dell'incantesimo]
/* X sono i numeri della scheda: mentre si sceglie non ci sono, e restano le parole */
const quantiUsi = X => X ? perRiposo(X.P) : "Tante volte quanto il bonus di competenza per riposo lungo.";
const inFila = nomi => nomi.length > 1 ? `${nomi.slice(0, -1).join(", ")} e ${nomi[nomi.length - 1]}` : nomi[0];

/* Dono del patto: [nome-chiave, nome, cosa dà (un testo, o (X, S) => testo), solo con Tasha] */
const DONI = [
  ["catena", "Patto della Catena", "Conosci sempre Trova famiglio, senza contarlo tra gli altri, e lo lanci come rituale. Il famiglio può essere anche un imp, uno pseudodrago, un quasit o uno spiritello; con l'azione di attacco puoi rinunciare a un tuo attacco perché attacchi lui, con la sua reazione."],
  ["lama", "Patto della Lama", "Azione: fai comparire in mano un'arma da mischia della forma che vuoi; è magica e sei competente nell'usarla. Svanisce se resta a più di 1,5 m da te per 1 minuto o se la congedi. Con un rituale di 1 ora puoi legare al patto un'arma magica, che comparirà al suo posto."],
  ["tomo", "Patto del Tomo", (X, S) => { const suoi = S ? scelteElenco(S, "trucchetti-tomo") : [];
    return `Il Libro delle ombre: ${suoi.length ? inFila(suoi) : "tre trucchetti di qualsiasi classe, da scegliere"}, che lanci a volontà finché hai il libro con te e che non contano tra i trucchetti conosciuti. Se lo perdi, con una cerimonia di 1 ora ne ricevi un altro.`; }],
  ["talismano", "Patto del Talismano", X => `Un amuleto che porti tu o dai a chi vuoi: quando chi lo porta fallisce una prova di caratteristica, aggiunge 1d4 al risultato. Se lo perdi, con un rituale di 1 ora ne ricevi un altro. ${quantiUsi(X)}`, true],
];
const doni = opz => DONI.filter(d => !d[3] || (opz || {}).tasha);
/* Suppliche occulte: [nome-chiave, nome, livello da warlock richiesto (0: nessuno), altro requisito, cosa fa, usi contati e regola].
   L'altro requisito è un dono del patto oppure "deflagrazione" (conoscere il trucchetto Deflagrazione occulta).
   cosa fa: un testo, o (X, L) => testo · usi: { k, conta: come si legge accanto alle losanghe, max: X => n (se no uno) }, sempre
   per riposo lungo (riposo: "breve" se tornano con uno breve) · tasha: true: solo con il Calderone di Tasha. */
const unaVolta = (k, nome, come = "Azione (concentrazione), uno slot del patto") => [`${come}: lanci ${nome}. Una volta per riposo lungo.`, { k, conta: `${nome}, con uno slot del patto` }];
const SUPPLICHE = [
  ["agonizzante", "Deflagrazione agonizzante", 0, "deflagrazione", X => `Ogni raggio di Deflagrazione occulta che colpisce aggiunge ${X ? sg(X.M.car) : "il modificatore di Carisma"} ai danni.`],
  ["armatura-ombre", "Armatura di ombre", 0, "", "Lanci Armatura magica su di te a volontà, senza slot né componenti materiali."],
  ["passo-ascendente", "Passo ascendente", 9, "", "Azione (concentrazione): lanci Levitazione su di te a volontà, senza slot né componenti materiali."],
  ["linguaggio-bestie", "Linguaggio delle bestie", 0, "", "Lanci Parlare con gli animali a volontà, senza slot."],
  ["influenza", "Influenza seducente", 0, "", "Competenza in Inganno e Persuasione, già segnata tra le abilità."],
  ["sussurri-ammalianti", "Sussurri ammalianti", 7, "", ...unaVolta("sussurriAmmalianti", "Compulsione")],
  ["antichi-segreti", "Libro degli antichi segreti", 0, "tomo", "Scrivi nel Libro delle ombre due incantesimi di 1° livello con «rituale», di qualsiasi classe: li lanci solo come rituali, e come rituali lanci anche i tuoi incantesimi da warlock che lo permettono. Puoi copiarne altri che trovi, fino a metà del tuo livello da warlock (per eccesso): 2 ore e 50 mo per livello dell'incantesimo."],
  ["catene-carceri", "Catene di Carceri", 15, "catena", "Azione (concentrazione): lanci Blocca mostri a volontà su un celestiale, un immondo o un elementale, senza slot né componenti materiali; sulla stessa creatura di nuovo solo dopo un riposo lungo."],
  ["vista-diavolo", "Vista del diavolo", 0, "", "Vedi normalmente nell'oscurità, anche magica, fino a 36 m."],
  ["parola-terrificante", "Parola terrificante", 7, "", ...unaVolta("parolaTerrificante", "Confusione")],
  ["vista-occulta", "Vista occulta", 0, "", "Lanci Individuazione del magico a volontà, senza slot."],
  ["lancia-occulta", "Lancia occulta", 0, "deflagrazione", "Deflagrazione occulta arriva a 90 m."],
  ["occhi-rune", "Occhi del custode delle rune", 0, "", "Leggi qualsiasi scrittura."],
  ["vigore-immondo", "Vigore immondo", 0, "", "Azione: lanci Vita falsata su di te a volontà, come incantesimo di 1° livello, senza slot né componenti materiali."],
  ["sguardo-due-menti", "Sguardo delle due menti", 0, "", "Azione: tocchi un umanoide consenziente e percepisci con i suoi sensi fino alla fine del tuo prossimo turno; con un'azione a turno continui, finché siete sullo stesso piano. Intanto sei cieco e sordo a ciò che hai intorno."],
  ["bevitore-vita", "Bevitore di vita", 12, "lama", X => `Ogni colpo con l'arma del patto fa anche danni necrotici: ${X ? Math.max(1, X.M.car) : "il modificatore di Carisma (minimo 1)"}.`],
  ["maschera-volti", "Maschera dei molti volti", 0, "", "Lanci Camuffare se stesso a volontà, senza slot."],
  ["mille-forme", "Maestro delle mille forme", 15, "", "Azione (concentrazione): lanci Alterare se stesso a volontà, senza slot."],
  ["servitori-caos", "Servitori del caos", 9, "", ...unaVolta("servitoriCaos", "Evoca elementale", "Un minuto di tempo e uno slot del patto")],
  ["impantanare-mente", "Impantanare la mente", 5, "", ...unaVolta("impantanareMente", "Lentezza")],
  ["visioni-velate", "Visioni velate", 0, "", "Azione (concentrazione): lanci Immagine silenziosa a volontà, senza slot né componenti materiali."],
  ["tuttuno-ombre", "Tutt'uno con le ombre", 5, "", "Azione, in penombra o al buio: diventi invisibile finché non ti muovi o non fai un'azione o una reazione."],
  ["balzo-ultraterreno", "Balzo ultraterreno", 9, "", "Azione: lanci Saltare su di te a volontà, senza slot né componenti materiali."],
  ["respingente", "Deflagrazione respingente", 0, "deflagrazione", "Quando colpisci una creatura con Deflagrazione occulta puoi spingerla fino a 3 m lontano da te, in linea retta."],
  ["scultore-carne", "Scultore di carne", 7, "", ...unaVolta("scultoreCarne", "Metamorfosi")],
  /* con uno slot dal 5° livello in su (un warlock dal 9°) la maledizione dura senza concentrarsi */
  ["segno-malaugurio", "Segno di malaugurio", 5, "", (X, L) => `Azione${L >= 9 ? "" : " (concentrazione)"}, uno slot del patto: lanci Scagliare maledizione. Una volta per riposo lungo.`, unaVolta("segnoMalaugurio", "Scagliare maledizione")[1]],
  ["ladro-fati", "Ladro dei cinque fati", 0, "", ...unaVolta("ladroFati", "Anatema")],
  ["lama-assetata", "Lama assetata", 5, "lama", "Con l'azione di attacco attacchi due volte con l'arma del patto."],
  ["reami-lontani", "Visioni di reami lontani", 15, "", "Lanci Occhio arcano a volontà, senza slot."],
  ["voce-catene", "Voce del signore delle catene", 0, "catena", "Finché siete sullo stesso piano comunichi telepaticamente con il famiglio e percepisci con i suoi sensi; intanto puoi parlare attraverso di lui con la tua voce."],
  ["sussurri-tomba", "Sussurri della tomba", 9, "", "Lanci Parlare con i morti a volontà, senza slot."],
  ["vista-stregata", "Vista stregata", 15, "", "Vedi la vera forma dei mutaforma e delle creature nascoste da illusioni o trasmutazioni, entro 9 m e in linea di vista."],
  ["castigo-talismano", "Castigo del talismano", 0, "talismano", X => `Reazione, quando chi porta il talismano è colpito da qualcuno che vedi entro 9 m: chi l'ha colpito subisce ${X ? `${X.P} danni psichici` : "danni psichici pari al tuo bonus di competenza"} e, se vuoi, è spinto fino a 3 m lontano da chi porta il talismano.`, { tasha: true }],
  ["dono-protettore", "Dono del protettore", 9, "tomo", X => `Una pagina del Libro delle ombre porta ${X ? `fino a ${X.P} nomi` : "tanti nomi quanto il tuo bonus di competenza"}: ogni creatura scrive il suo con un'azione, e tu con un'azione lo cancelli. Quando una di loro scenderebbe a 0 PF senza morire, resta a 1. Una volta per riposo lungo.`, { tasha: true, k: "donoProtettore", conta: "Chi ha il nome sulla pagina resta a 1 PF" }],
  ["investitura-catene", "Investitura del signore delle catene", 0, "catena", X => `Azione bonus: ordini al famiglio di attaccare. Quando lo evochi scegli se vola o nuota, a 12 m; i suoi attacchi valgono come magici, e chi deve resistergli usa ${X ? `la tua CD, ${8 + X.P + X.M.car}` : "la tua CD degli incantesimi"}. Quando subisce danni, con la reazione gli dai resistenza a quei danni.`, { tasha: true }],
  ["legame-talismano", "Legame del talismano", 12, "talismano", X => `Azione: ti teletrasporti nel posto libero più vicino a chi porta il talismano, se siete sullo stesso piano; con la sua azione chi lo porta può fare lo stesso verso di te. ${quantiUsi(X)}`, { tasha: true, k: "legameTalismano", conta: "Azione: accanto a chi porta il talismano", max: X => X.P }],
  ["mente-occulta", "Mente occulta", 0, "", "Vantaggio ai tiri salvezza su Costituzione per mantenere la concentrazione.", { tasha: true }],
  ["protezione-talismano", "Protezione del talismano", 7, "talismano", X => `Quando chi porta il talismano fallisce un tiro salvezza, aggiunge 1d4 al risultato. ${quantiUsi(X)}`, { tasha: true, k: "protezioneTalismano", conta: "+1d4 a un tiro salvezza fallito", max: X => X.P }],
  ["schiavitu-immortale", "Schiavitù immortale", 5, "", "Un minuto di tempo: lanci Animare morti senza slot. Una volta per riposo lungo.", { tasha: true, k: "schiavituImmortale", conta: "Animare morti, senza slot" }],
  ["scrittura-lontana", "Scrittura lontana", 5, "tomo", X => `Azione: lanci Inviare, senza slot né componenti materiali, a una creatura che ha scritto il suo nome su una pagina del Libro delle ombre (${X ? `fino a ${X.P} nomi` : "tanti nomi quanto il tuo bonus di competenza"}). Tu scrivi il messaggio, lei lo sente nella mente, e la sua risposta resta sulla pagina per 1 minuto.`, { tasha: true }],
];
/* le suppliche della Guida di Xanathar */
const slotGratis = (k, nome, come) => [`${come} Una volta per riposo lungo.`, { k, conta: `${nome}, senza slot` }], colBreve = (k, conta) => ({ k, conta, riposo: "breve" });
const MALEDETTO = "il bersaglio di Sortilegio, o di una maledizione che ti dà il patrono,";
SUPPLICHE.push(
  ["arma-migliorata", "Arma del patto migliorata", 0, "lama", "L'arma del patto fa da focus per i tuoi incantesimi da warlock e ha +1 per colpire e ai danni, se non è un'arma magica che ha già un suo bonus: segnalo nell'arma. Può anche essere un arco, corto o lungo, o una balestra leggera o pesante."],
  ["aspetto-luna", "Aspetto della luna", 0, "tomo", "Non hai più bisogno di dormire, e niente può addormentarti. In un riposo lungo puoi passare tutte le 8 ore in attività leggere, come leggere o fare la guardia."],
  ["dono-imperituri", "Dono degli imperituri", 0, "catena", "Quando recuperi PF con il famiglio entro 30 m da te, ogni dado della cura vale il massimo."],
  ["dono-profondita", "Dono delle profondità", 5, "", ...slotGratis("donoProfondita", "Respirare sott'acqua", "Respiri sott'acqua, e nuoti alla tua velocità. In più lanci Respirare sott'acqua senza slot.")],
  ["fuga-ingannatore", "Fuga dell'ingannatore", 7, "", ...slotGratis("fugaIngannatore", "Libertà di movimento", "Azione: lanci Libertà di movimento su di te, senza slot.")],
  ["lancia-letargia", "Lancia della letargia", 0, "deflagrazione", "Una volta per turno, quando colpisci una creatura con Deflagrazione occulta: la sua velocità scende di 3 m fino alla fine del tuo prossimo turno."],
  ["mantello-mosche", "Mantello di mosche", 5, "", X => `Azione bonus: un'aura di mosche entro 1,5 m da te, finché non la congedi (azione bonus) o non sei incapacitato. Hai vantaggio a Intimidire e svantaggio alle altre prove di Carisma; chi inizia lì il suo turno subisce ${X ? Math.max(0, X.M.car) : "il tuo modificatore di Carisma in"} danni da veleno. Una volta per riposo breve.`, colBreve("mantelloMosche", "Azione bonus: l'aura di mosche")],
  ["punizione-occulta", "Punizione occulta", 5, "lama", (X, L) => `Una volta per turno, quando colpisci con l'arma del patto, spendi uno slot del patto: +1d8 danni da forza e un altro 1d8 per livello dello slot (${livSlot(L) + 1}d8 in tutto con i tuoi). Se il bersaglio è di taglia Enorme o più piccolo, puoi anche buttarlo a terra prono.`],
  ["sguardo-fantasma", "Sguardo fantasma", 7, "", "Azione (concentrazione): per 1 minuto vedi attraverso gli oggetti solidi fino a 9 m, e fin lì vedi anche al buio. Le cose ti appaiono come immagini trasparenti. Una volta per riposo breve.", colBreve("sguardoFantasma", "Azione: vedi attraverso gli oggetti")],
  ["sortilegio-pazzia", "Sortilegio della pazzia", 5, "", X => `Azione bonus, se ${MALEDETTO} è entro 9 m e lo vedi: ${X ? `${Math.max(1, X.M.car)} danni psichici` : "danni psichici pari al modificatore di Carisma (almeno 1)"} a lui e a chi vuoi tu tra quelli che vedi entro 1,5 m da lui.`],
  ["sortilegio-implacabile", "Sortilegio implacabile", 7, "", `Azione bonus, se vedi ${MALEDETTO.replace(/,$/, "")}: ti teletrasporti fino a 9 m, in uno spazio libero che vedi entro 1,5 m da lui.`],
  ["stretta-hadar", "Stretta di Hadar", 0, "deflagrazione", "Una volta per turno, quando colpisci una creatura con Deflagrazione occulta puoi tirarla verso di te di 3 m, in linea retta."],
  ["sudario-ombre", "Sudario delle ombre", 15, "", "Azione (concentrazione): lanci Invisibilità a volontà, senza slot."],
  ["tomba-levistus", "Tomba di Levistus", 5, "", (X, L) => `Reazione, quando subisci danni: il ghiaccio ti chiude e hai ${10 * L} PF temporanei, che assorbono anche quel colpo. Subito dopo, e fino alla fine del tuo prossimo turno, sei vulnerabile al fuoco, incapacitato e con velocità 0; poi il ghiaccio si scioglie e i PF temporanei rimasti spariscono. Una volta per riposo breve.`, colBreve("tombaLevistus", "Reazione: PF temporanei nel ghiaccio")],
);
const requisito = ([, , liv, r]) => [liv ? `${liv}° livello` : "", r === "deflagrazione" ? "trucchetto Deflagrazione occulta" : r ? DONI.find(d => d[0] === r)[1] : ""].filter(Boolean).join(", ");
const testoDi = (s, X, L) => typeof s[4] === "function" ? s[4](X, L) : s[4];
const doniTesto = (d, X, S) => typeof d[2] === "function" ? d[2](X, S) : d[2];
/* le suppliche prese che hanno usi contati, come risorse della scheda */
const supplicheContate = (X, S) => { const prese = scelteElenco(S, "suppliche");
  return SUPPLICHE.filter(s => s[5] && s[5].k && prese.includes(s[0])).map(([, nome, , , , u]) => ({ k: u.k, nome, testo: `${u.conta} · riposo ${u.riposo || "lungo"}`, max: u.max ? u.max(X) : 1, riposo: u.riposo || "lungo" })); };
/* gli incantesimi tra cui scegliere un Arcanum mistico: quelli da warlock di quel livello, più Desiderio per chi ha un genio come patrono */
const perArcanum = (n, S, opz) => [...incantesimiDi("warlock", opz).filter(i => i.liv === n), ...(n === 9 && scelta(S, "tipo-genio") ? perNome(["Desiderio"]) : [])];
/* un Arcanum sulla scheda: come si lancia e che cosa fa; di un nome scritto a mano si sa solo il nome */
const arcanoTesto = nome => { const i = nome && perNome([nome])[0];
  return !nome ? "Ancora da scegliere: un incantesimo da lanciare senza slot, una volta per riposo lungo."
    : !i ? `Lanci ${nome} senza slot. Una volta per riposo lungo.` : `${comeSiLancia(i)}${i.conc ? " (concentrazione)" : ""}: lanci ${nome} senza slot. ${i.t} Una volta per riposo lungo.`; };
const immondo = delPatrono("Incantesimi dell'Immondo", { 1: ["Mani brucianti", "Comando"], 3: ["Cecità/Sordità", "Raggio rovente"], 5: ["Palla di fuoco", "Nube maleodorante"], 7: ["Scudo di fuoco", "Muro di fuoco"], 9: ["Colpo infuocato", "Santificare"] });

export default {
  id: "warlock", nome: "Warlock", dadoVita: 8, pfMedia: 5, ts: ["sag", "car"],
  armature: ["leggera"], magia: () => true, incantatore: "patto",
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  /* Lama assetata: due attacchi, con l'arma del patto */
  attacchi: (L, S) => scelteElenco(S || {}, "suppliche").includes("lama-assetata") ? 2 : 1,
  sottoclasseAl: 1, nomeSottoclasse: "Patrono ultraterreno",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza.
     I pugnali sono due: uno entra nello zaino insieme all'arma, l'altro da qui. */
  creazione: {
    abilita: { quante: 2, tra: ["Arcano", "Indagare", "Inganno", "Intimidire", "Natura", "Religione", "Storia"] },
    competenze: [["Armature", "Leggere"], ["Armi", "Semplici"]],
    equip: { armi: ["Balestra leggera", "Bastone ferrato", "Pugnale"], oggetti: ["Armatura di cuoio", "Quadrelli ×20", "Pugnale", "Borsa per componenti", "Dotazione da studioso"], indossa: ["Armatura di cuoio"] },
  },

  /* gli slot del patto (una riga sola: sono tutti dello stesso livello), l'Arcanum mistico, il talismano, le suppliche con usi
     contati e, al 20°, Maestro dell'occulto */
  risorse(L, X, S, opz) {
    const r = [{ k: "slot" + livSlot(L), nome: `Slot del patto (${livSlot(L)}° livello)`, testo: "Ogni incantesimo si lancia a questo livello · riposo breve", max: nSlot(L), riposo: "breve" }];
    ARCANUM.filter(([l]) => L >= l).forEach(([, n]) => r.push({ k: "arcanum" + n, nome: `Arcanum mistico di ${n}° livello`, testo: `${scelta(S, "arcanum-" + n) || "Un incantesimo da scegliere"}, senza slot · riposo lungo`, max: 1, riposo: "lungo" }));
    if (L >= 3 && scelta(S, "dono-patto") === "talismano") r.push({ k: "talismano", nome: "Patto del Talismano", testo: "+1d4 a una prova fallita · riposo lungo", max: X.P, riposo: "lungo" });
    r.push(...supplicheContate(X, S));
    if (L >= 20) r.push({ k: "maestro", nome: "Maestro dell'occulto", testo: "1 minuto di supplica al patrono: tornano tutti gli slot del patto · riposo lungo", max: 1, riposo: "lungo" });
    return r;
  },
  /* Deflagrazione agonizzante: il Carisma ai danni di ogni raggio di Deflagrazione occulta */
  bonusIncantesimo: (nome, X, S) => nome === "Deflagrazione occulta" && scelteElenco(S, "suppliche").includes("agonizzante") ? X.M.car : 0,
  /* incantesimi: CD, quanti se ne conoscono (mai oltre il 5° livello: i più alti arrivano con l'Arcanum mistico) */
  carMagia: "car",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.car} · ${sg(X.P + X.M.car)} per colpire · ${nSlot(L)} slot di ${livSlot(L)}° livello, che ${nSlot(L) > 1 ? "tornano" : "torna"} con un riposo breve`,
  quantiConosciuti: conosciuti,
  quantiTrucchetti: trucchetti,
  maxLivelloIncantesimi: livSlot,
  incantesimiClasse: opz => incantesimiDi("warlock", opz),
  trucchettiClasse: opz => trucchettiDi("warlock", opz),
  /* ciò che portano un dono o una supplica: il famiglio, i tre trucchetti del Tomo, due abilità */
  incantesimiPronti: (L, S) => ({ catena: ["Trova famiglio"], tomo: scelteElenco(S, "trucchetti-tomo") })[scelta(S, "dono-patto")] || [],
  abilita: (L, S) => scelteElenco(S || {}, "suppliche").includes("influenza") ? ["Inganno", "Persuasione"] : [],

  novita(l, opz = {}) {
    const f = [], arc = ARCANUM.find(a => a[0] === l);
    if (l === 1) f.push(["Patrono ultraterreno", "Scegli l'entità con cui hai stretto il patto, qui sotto."],
      ["Magia del patto", "Due trucchetti e due incantesimi conosciuti, lanciati con il Carisma. Uno slot solo, che però torna con un riposo breve."]);
    if (l === 2) f.push(["Suppliche occulte", "Due frammenti di sapere proibito che ti danno capacità permanenti: sceglili qui sotto."]);
    if (l === 3) f.push(["Dono del patto", `Il patrono ti premia con un famiglio, un'arma${opz.tasha ? ", un tomo o un talismano" : " o un tomo"}: scegli qui sotto.`]);
    if (l > 2 && nSuppliche(l)) f.push(["Una supplica occulta in più", "La scegli qui sotto."]);
    if (l > 1 && nSlot(l) > nSlot(l - 1)) f.push(["Uno slot del patto in più", `Ora sono ${nSlot(l)}, e tornano sempre con un riposo breve.`]);
    if (l > 1 && livSlot(l) > livSlot(l - 1)) f.push([`Slot del patto di ${livSlot(l)}° livello`, "Ogni incantesimo si lancia a questo livello, e fino a questo livello puoi impararne di nuovi."]);
    if (l > 1 && conosciuti(l) > conosciuti(l - 1)) f.push(["Un incantesimo conosciuto in più", "Lo scegli tra quelli da warlock fino al livello dei tuoi slot; puoi anche cambiarne uno che conosci già."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (opz.tasha && this.asi.includes(l)) f.push(["Versatilità occulta (Tasha)", `Puoi cambiare un trucchetto da warlock con un altro, oppure il dono del patto${l >= 12 ? " o un incantesimo dell'Arcanum mistico" : ""} (da «Rivedi le scelte»). Le suppliche che chiedevano il dono di prima si cambiano con lui.`]);
    if (l === 4 || l === 10) f.push(["Un trucchetto in più", `Il ${l === 4 ? "terzo" : "quarto"} trucchetto da warlock.`]);
    if (arc) f.push([`Arcanum mistico (${arc[1]}° livello)`, `Un incantesimo da warlock di ${arc[1]}° livello, che scegli qui sotto: lo lanci una volta per riposo lungo, senza spendere slot.`]);
    if (l === 20) f.push(["Maestro dell'occulto", "Una volta per riposo lungo, con 1 minuto di supplica al patrono recuperi tutti gli slot del patto."]);
    return f;
  },
  privilegi(L, X, S, opz) {
    const f = [["Magia del patto", `${nSlot(L)} slot di ${livSlot(L)}° livello: ogni incantesimo si lancia a quel livello, e ${nSlot(L) > 1 ? "gli slot tornano tutti" : "lo slot torna"} con un riposo breve o lungo.`]];
    const prese = scelteElenco(S, "suppliche"), dono = DONI.find(d => d[0] === scelta(S, "dono-patto"));
    if (L >= 2 && !prese.length) f.push(["Suppliche occulte", "Ancora da scegliere."]);
    if (L >= 2) SUPPLICHE.filter(s => prese.includes(s[0])).forEach(s => f.push([`Supplica: ${s[1]}`, testoDi(s, X, L)]));
    if (L >= 3) f.push(dono ? [`Dono del patto: ${dono[1]}`, doniTesto(dono, X, S)] : ["Dono del patto", `Ancora da scegliere: ${doni(opz).map(d => d[1]).join(", ")}.`]);
    ARCANUM.filter(([l]) => L >= l).forEach(([, n]) => f.push([`Arcanum mistico di ${n}° livello`, arcanoTesto(scelta(S, "arcanum-" + n))]));
    if (L >= 20) f.push(["Maestro dell'occulto", "Una volta per riposo lungo: con 1 minuto di supplica al patrono recuperi tutti gli slot del patto."]);
    return f;
  },
  /* suppliche (due al 2° livello, poi una alla volta), dono del patto al 3° (con i trucchetti del Tomo), l'incantesimo di ogni Arcanum mistico.
     Si propongono le suppliche non ancora prese e per cui si ha il livello; quelle legate a un dono solo a chi ha quel dono
     (o a chi il dono non l'ha segnato: il requisito è comunque scritto all'inizio del testo). */
  scelte(l, S, opz = {}) {
    const c = [], n = nSuppliche(l), arc = ARCANUM.find(a => a[0] === l);
    if (n) {
      const prese = scelteElenco(S, "suppliche"), dono = scelta(S, "dono-patto"), eDono = r => DONI.some(d => d[0] === r);
      c.push({ id: "suppliche", titolo: n > 1 ? "Suppliche occulte: scegline due" : "Suppliche occulte: scegline un'altra", quante: n,
        opzioni: SUPPLICHE.filter(s => !prese.includes(s[0]) && s[2] <= l && (opz.tasha || !(s[5] || {}).tasha) && (!eDono(s[3]) || (l > 3 && (!dono || dono === s[3]))))
          .map(s => ({ id: s[0], nome: s[1], testo: `${requisito(s) ? `Requisito: ${requisito(s)}. ` : ""}${testoDi(s, null, l)}` })) });
    }
    if (l === 3) c.push({ id: "dono-patto", titolo: "Dono del patto", opzioni: doni(opz).map(d => ({ id: d[0], nome: d[1], testo: doniTesto(d) })) },
      { id: "trucchetti-tomo", con: ["dono-patto", "tomo"], quante: 3, titolo: "Libro delle ombre: tre trucchetti di qualsiasi classe", opzioni: ELENCO.filter(i => !i.liv && (opz.tasha || i.fonte !== "Tasha")).map(i => ({ id: i.n, nome: i.n, testo: i.t })) });
    if (arc) c.push({ id: "arcanum-" + arc[1], titolo: `Arcanum mistico: quale incantesimo di ${arc[1]}° livello?`, opzioni: perArcanum(arc[1], S, opz).map(i => ({ id: i.n, nome: i.n, testo: i.t })) });
    return c;
  },

  sottoclassi: {
    immondo: { elencoInPiu: immondo.elenco, ...compatta({
      nome: "L'Immondo", testo: "Un patto con un signore dei piani inferiori: fuoco, fortuna e nuove forze a ogni nemico abbattuto.",
      per: {
        1: [["Benedizione dell'Oscuro", "Quando porti a 0 PF una creatura ostile ottieni PF temporanei: Carisma + livello da warlock.",
            (L, X) => `Quando porti a 0 PF una creatura ostile ottieni ${Math.max(1, X.M.car + L)} PF temporanei.`], ...immondo.voci(1)],
        3: immondo.voci(3), 5: immondo.voci(5),
        6: [["Fortuna dell'Oscuro", "Aggiungi 1d10 a una prova di caratteristica o a un tiro salvezza, dopo aver visto il dado; una volta per riposo breve.",
            "Aggiungi 1d10 a una prova di caratteristica o a un tiro salvezza: lo decidi dopo aver visto il dado, prima degli effetti. Una volta per riposo breve."]],
        7: immondo.voci(7), 9: immondo.voci(9),
        10: [["Resistenza immonda", "Dopo ogni riposo scegli un tipo di danno a cui resistere.",
            "Alla fine di un riposo breve o lungo scegli un tipo di danno: gli resisti finché non ne scegli un altro. Le armi magiche e quelle d'argento ignorano questa resistenza."]],
        14: [["Scagliare all'inferno", "Quando colpisci con un attacco, il bersaglio sparisce nei piani inferiori per un turno e subisce 10d10 danni psichici; una volta per riposo lungo.",
            "Quando colpisci una creatura con un attacco puoi farla sparire nei piani inferiori: torna alla fine del tuo prossimo turno dov'era, o nello spazio libero più vicino, e se non è un immondo subisce 10d10 danni psichici. Una volta per riposo lungo."]],
      },
      /* i privilegi del patrono con usi contati, da segnare come le altre risorse */
      risorse: L => [...(L >= 6 ? [{ k: "fortunaOscuro", nome: "Fortuna dell'Oscuro", testo: "+1d10 a una prova di caratteristica o a un tiro salvezza · riposo breve", max: 1, riposo: "breve" }] : []),
        ...(L >= 14 ? [{ k: "inferno", nome: "Scagliare all'inferno", testo: "Quando colpisci: 10d10 danni psichici · riposo lungo", max: 1, riposo: "lungo" }] : [])],
    }) },
    ...WARLOCK,
  },
};
