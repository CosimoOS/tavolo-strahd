/* Quale figura sta nel medaglione di una cosa: si sceglie dalle parole del suo nome, e se nessuna dice niente da ciò che è.
   Le figure sono in js/disegno/figure.js. Funzioni pure, provate da test/qualeFigura.test.js. */
import { definizione } from "./oggetti.js";
import { nudo } from "./origine.js";

const cerca = (parole, k) => parole.find(([r]) => r.test(k))?.[1] || "";

/* ---- armi ---- */
const ARMI = [
  [/ascia|accetta|alabarda|scure|mannaia/, "ascia"], [/balestr/, "balestra"], [/\barc[oh]/, "arco"], [/giavellott|\blanci|picca|tridente|falcione d'asta|brandistocco/, "lancia"],
  [/pugnal|dard[oi]|coltell|stiletto|daga/, "pugnale"], [/martell|magli[oa]|mazz|randell|clava|baston|flagell|stella del mattino|piccone/, "martello"],
  [/senz'armi|disarmat|pugn|calci/, "pugno"], [/artigl|morso|zann|corn[ao]|zoccol/, "zampa"], [/fionda|cerbottan|rete/, "bersaglio"], [/spad|stocc|scimitarr|falcion|falcett|lama\b/, "spada"],
];
/** I disegni che si possono scegliere a mano per un oggetto (d.fig), dalle armi alle cose da viaggio. */
export const FIGURE_OGGETTI = ["spada", "spade", "pugnale", "ascia", "martello", "lancia", "arco", "balestra", "freccia", "pugno", "scudo", "corazza", "veste", "stivale", "mano", "corona", "anello", "amuleto", "bacchetta", "ampolla", "gemma", "pergamena", "libro", "chiave", "zaino", "forziere",
  "corda", "catena", "liuto", "campana", "clessidra", "maschera", "teschio", "occhio", "fiamma", "goccia", "fulmine", "fiocco di neve", "sole", "luna", "stelle", "cuore", "rosa", "foglia", "piuma", "zampa", "artigli", "lupo", "drago", "serpe", "ragno", "demone", "mela"];
const suaFigura = d => d && FIGURE_OGGETTI.includes(d.fig) ? d.fig : "";
/** La sagoma di un'arma. Se il nome non dice che arma è: un arco se colpisce da lontano, altrimenti una spada. */
export const figuraArma = (nome, { distanza = false } = {}) => cerca(ARMI, nudo(nome)) || (distanza ? "arco" : "spada");
/** La sagoma di un attacco della scheda S: quella dell'arma che è, anche se si chiama con un nome suo. */
export const sagoma = (S, nome, distanza = false) => { const d = definizione(S, nome); return suaFigura(d) || figuraArma((d && d.arma && d.arma.da) || nome, { distanza: !!distanza }); };

/* ---- poteri e risorse ---- */
const PAROLE = [
  [/^dad[oi] vita/, "cuore"],
  [/critic|preda|mira|bersagli|nemico prescelto|colpo (furtivo|preciso)|frecc|arcier|tiro/, "bersaglio"], [/recuper|energie|second[oa] vita|vitalit|resistenza draconica|ristor|cura|guari|robust|tenac/, "battito"],
  [/mani|tocco|guanto/, "mano"], [/impet|fulmin|scatto|raffica|tempest|rapid|velo[cz]/, "fulmine"], [/punizion|fuoco|fiamm|ira\b|furia|draco|infern/, "fiamma"],
  [/inimiciz/, "maschera"], [/percezion/, "stelle"], [/divin|sacr|luce|radios|aura|benedi|canalizz|voto|giurament|sole|celest/, "sole"], [/difes|protez|scudo|scherm|armatur|parat|indomit|resist/, "scudo"],
  [/duell|arm[ai] (singol|a due)|spad|attacco extra|attaccant|combatt|manovr|marzial|lame|maestr/, "spade"], [/atlet|movimento|passo|camminat|agil|schiv|elusi|furtiv|nascond|acrobat/, "stivale"],
  [/incantesim|magi[ac]|trucchett|rituale|libro|conoscenz|sapien|lingu|slot|metamagia/, "libro"], [/druid|natur|\bterren|bosc|esplorat|primord|verde/, "foglia"], [/selvatic|bestia|animal|compagno|totem|lupo/, "zampa"],
  [/ispirazion|bard|canto|music|parole/, "liuto"], [/scurovision|sensi|percep|vista|occhi|senza sonno|trance|fatat|ascendenz/, "stelle"], [/mort|maledi|tenebr|ombr|necro|spirit/, "teschio"],
  [/supplic|patto|patron|segret|arcanum/, "chiave"], [/nobil|posizion|privilegiat|rango/, "corona"], [/ladr|scassin|inganno|travest|maschera/, "maschera"], [/tempo|riposo|attesa/, "clessidra"],
  [/strument|attrezz|artefic|infusion|fucin/, "martello"], [/pugn[oi]\b|disarmat|ki\b|monac/, "pugno"], [/zaino|viaggi|vagabond/, "zaino"],
];
/* i poteri meno comuni: guardati per ultimi, dopo le armi, così non tolgono la figura a nessuno */
const RARE = [
  [/uccisor|sterminat|ritorsion|vendic|vendett|contrattacc|opportunist/, "spade"], [/intimid|intimor|terrif|terror|spavent|abiur|conquist|assassin|mortal|mietitur/, "teschio"], [/drago/, "drago"], [/\bali\b|\bvol[oa]\b/, "piuma"],
  [/sciame|insett/, "farfalla"], [/tentacol|\bpresa\b/, "mano"], [/invisib|illusion|illusor|duplicit|mutaforma|trasmut/, "maschera"], [/interdizion|baluard|bastion|barrier|guardian|sentinell|santuari/, "scudo"], [/balzo|teletrasport|trasposizion/, "stivale"],
  [/spore|fungin/, "foglia"], [/frenesi/, "fiamma"], [/legam/, "catena"], [/cannon/, "martello"], [/gigant/, "montagne"], [/fascin|ammali|seduc/, "cuore"], [/maesta\b/, "corona"], [/nebbia|immersion/, "goccia"],
];
const DEL_GRUPPO = { stile: "spada", talento: "stella", razza: "sole", background: "pergamena", altro: "stelle" };
/** La figura di un potere o di una risorsa. Un potere che porta il nome di un'arma ne prende la sagoma. */
export function figuraDi(nome, gruppo = "") {
  const k = nudo(nome);
  return cerca(PAROLE, k) || cerca(ARMI, k) || cerca(RARE, k) || DEL_GRUPPO[gruppo] || "stella";
}

/* ---- le classi, quando se ne sceglie una ---- */
const CLASSE = { artefice: "ampolla", barbaro: "ascia", bardo: "liuto", chierico: "sole", druido: "foglia", guerriero: "spade", ladro: "pugnale", mago: "libro", monaco: "pugno", paladino: "scudo", ranger: "arco", stregone: "fiamma", warlock: "occhio", "seguace-guerriero": "spade", "seguace-esperto": "chiave", "seguace-incantatore": "libro" };
export const figuraClasse = id => CLASSE[id] || "stella";

/* ---- le mosse di una creatura: attacchi e azioni del bestiario ---- */
const MOSSE = [
  [/multiattacc/, "spade"], [/guaritor|\bcura/, "battito"],
  [/fuoco|fiamm|infuocat|rovent/, "fiamma"], [/gelo|gelid|ghiaccio|freddo|neve/, "fiocco di neve"], [/fulmin|folgor|tempesta|tuon/, "fulmine"], [/soffio (di )?sonno|accecant/, "occhio chiuso"], [/soffio pietrif|roccia|macign|masso|sasso|pietr/, "montagne"], [/rallentant|lentezza/, "clessidra"],
  [/acid|velen|vapore|inchiostr|nube|vortice|sommerg|soffoc|pungigl|acule|pseudopod|sputo|spruzzo/, "goccia"], [/repulsiv|vento|\bali\b|\bvol[oa]\b/, "piuma"], [/^soffi/, "drago"],
  [/ragnatel|caten|frust|rete\b/, "catena"], [/coda\b|serpent|stritol/, "serpe"], [/zoccol/, "cavallo"], [/becc[oh]/, "uccello"], [/mors[oi]\b|artigl|zann|corn[ao]\b|incornat|graffi|tenagl|antenn/, "zampa"],
  [/schiant|pugn[oi]\b|pestone|sfondament|schiacci|travol|calci/, "pugno"], [/tentacol|avvilupp|stretta|afferr/, "mano"], [/ruggit|stridio|urlo|grido|gemito/, "campana"], [/\bcant[oi]\b/, "liuto"],
  [/presenza|terrif|spavent|orrore|mortal|letale|risucchi|inarident|marcesc|putref|funest|inghiott|spettro|incub|possession|oscurita|prosciug/, "teschio"], [/sguardo|occhi|\bvista|lettura/, "occhio"], [/tocco/, "mano"],
  [/forma eterea|creare|evoca|figli/, "stelle"], [/forma|invisib|illus|allucin|ingrand/, "maschera"], [/teletrasport|passo|passaggio|balzo|velocita|carica\b/, "stivale"], [/fascin|seduc|bacio/, "cuore"], [/schiavizz|autorita|comand|domin/, "corona"], [/spore|frond|radic/, "foglia"],
];
const FERITE = [[/fuoco/, "fiamma"], [/freddo/, "fiocco di neve"], [/fulmin|tuono/, "fulmine"], [/acido|veleno/, "goccia"], [/radios|radiant/, "sole"], [/necrotic/, "teschio"], [/perforant/, "pugnale"], [/contundent/, "pugno"], [/taglient/, "zampa"]];
/** La figura di una mossa del bestiario: dal nome, poi dall'arma che è, poi dai danni che fa. */
export function figuraMossa(nome, danni = "") {
  const k = nudo(String(nome).replace(/\(.*/, ""));
  /* «Sguardo funesto» è prima di tutto uno sguardo, «Tocco Guaritore» una cura */
  return (/^(sguardo|occhi)/.test(k) ? "occhio" : "") || cerca(MOSSE, k) || cerca(ARMI, k) || cerca(FERITE, String(danni || "").toLowerCase()) || "stelle";
}

/* ---- incantesimi ---- */
const MAGIE = [
  [/^arma\b|\blama|\bspad/, "spada"], [/^armatura|pelle di/, "corazza"], [/cur[ae] ferit|guari|ristor|\bvita\b|vitalit|eroismo|rianim|rinasc|resurrez|rigener|salvare i morenti|\baiuto/, "battito"],
  [/cibo|banchetto/, "mela"], [/pugnal|coltello di(?! ghiaccio)/, "pugnale"], [/fuoco|fiamm|infuocat|rovent|incandescent|incendi|brucian|falo\b|vampa|immolaz|meteor|pirotecn|metallo/, "fiamma"], [/gelo|gelid|ghiaccio|freddo|neve|nevischio|congelant|agathys/, "fiocco di neve"], [/fulmin|folgor|tuono|tonant|tempesta|roboant|elettri/, "fulmine"],
  [/mort[ei]?\b|mortal|necro|infermit|inarid|vampir|ferite|ferire|paura|terror|scheletr|maledi|anatema|debilit|contagio|affaticam|infern|demon|immond|macabr|hadar|uccidere|dolore/, "teschio"],
  [/occhi|vedere|scurovision|chiarovegg|scrutare|visione|individuaz|localizz|presagio|divinaz|prevision|identific|trappole|sensi|sguardo|verita/, "occhio"],
  [/invisibil|camuff|alterare|illus|immagin|specular|sembrare|metamorf|trasformaz|sfocatur|miraggio|celare|simulacro|ombra/, "maschera"], [/destrier|cavalcatur/, "cavallo"], [/animal|besti[ae]|famiglio|segugio|insett|ragn[oi]/, "zampa"],
  [/pietr|\bterr[ae]|\bterreno|terrest|terremoto|roccia|tellur/, "montagne"], [/vento|vola|piuma|morbida|gassos|levitaz|zefiro|folata|turbine|aere/, "piuma"], [/piant|vegetal|spin[eo]|intralcia|bosc|druid|natur|arbore|corteccia|bacche|silvan|shillelagh|randello/, "foglia"],
  [/acid|velen|acqu|\bonda|marea|nebbi|\bnube|maelstrom|tsunami|corrosiv|vetriol|\bunto/, "goccia"], [/marchio|colpo accurato|frecc|faretra|raffica|proiettil|catapult/, "bersaglio"], [/dardo|globo|raggio|deflagraz|stell[ae]/, "stella"],
  [/serratur|scassin|segret|arcan[oa] serrat/, "chiave"], [/scrigno/, "forziere"], [/lingu|scritt|legger|glifo|simbolo|conoscenz|messag|inviare|lettera/, "libro"], [/corda/, "corda"], [/blocca|costriz|vincolo|legame|ragnatel|afferrant|intrappol|catena|imprigion|gabbia|prigione|labirinto|lenza|esili/, "catena"],
  [/scudo|protez|interdiz|santuario|invulner|resistenz|barrier|\bmuro|guscio|anti-magia|fortezza|elastica/, "scudo"], [/capanna|reggia|torre|tempio/, "torre"], [/drago/, "drago"],
  [/luce|luci\b|sole|solar|\balba|divin|sacr|bened|faro|radios|celest|santific|aura|crociato|fede|fulgor|bagliore/, "sole"], [/lentezz|tempo|velocit|sonnellin/, "clessidra"], [/passo|ritirata|saltare|movimento|camminare|passare|teletrasport|porta dimens|scatto|liberta|percorso/, "stivale"],
  [/charme|amiciz|suggest|emozion|estasi/, "cuore"], [/comando|dominare|parola/, "corona"], [/\bman[oi]\b|tocco|stretta|bracci|tentacol|telecines|servitore|presa/, "mano"], [/risata|danza|sussurr|beffa|dissonant|compuls/, "liuto"], [/ascia|martell/, "martello"], [/oscurita|cecita/, "occhio chiuso"], [/silenzio/, "orecchio chiuso"], [/punizion|duello/, "spade"],
];
const DANNI = [[/da fuoco/, "fiamma"], [/da freddo/, "fiocco di neve"], [/da (fulmine|tuono)/, "fulmine"], [/da (acido|veleno)/, "goccia"], [/radios|radiant/, "sole"], [/necrotic/, "teschio"], [/recupera|ridà \S+ pf/, "battito"]];
/** La figura di un incantesimo { n, t }: dal nome, o dai danni che fa; se non dicono niente, delle stelle. */
export const figuraIncantesimo = i => cerca(MAGIE, nudo(i.n)) || cerca(DANNI, String(i.t || "").toLowerCase()) || "stelle";

/* ---- oggetti ---- */
const TIPI = { armatura: "corazza", scudo: "scudo", pozione: "ampolla", pergamena: "pergamena", munizioni: "freccia", anello: "anello", bacchetta: "bacchetta", bastone: "bacchetta", verga: "bacchetta" };
const ROBA = [
  [/anell/, "anello"], [/amulet|collan|medaglion|ciondol|talisman|simbolo sacro|periapt|spilla|pendent/, "amuleto"], [/bacchett|verga|scettr|baston/, "bacchetta"], [/pozion|olio|unguent|fiala|ampoll|boccett|velen|acido|acquasant|elisir|filtro|bottigl|flacon|antitossin/, "ampolla"],
  [/frecc|dard[oi]|quadrell|proiettil|munizion|faretr/, "freccia"], [/mantell|veste|abit[oi]|tunic|cappa|vestit|coperta|giaciglio|sciarpa|farsett/, "veste"], [/stival|scarp|calzar|ciaspol/, "stivale"], [/guant|braccial/, "mano"], [/elmo|cappell|diadema|corona|copricapo/, "corona"],
  [/torc[ei]|torcia|lantern|candel|acciarin|lampad|esca\b|legna/, "fiamma"], [/razion|cibo|pane|formaggi|carne|frutt|viveri/, "mela"], [/acqua|otre|borracc|vino|birra|sidro/, "goccia"], [/corda|fune|spago/, "corda"], [/catena|manett|ceppi/, "catena"], [/chiav|grimald|scasso|lucchett/, "chiave"],
  [/zaino|borsa|sacc[oa]|bisacci|tasca/, "zaino"], [/lettera|mappa|document|fogli[oa]|pergamen|messaggi|contratt|invito/, "pergamena"], [/libro|tomo|manuale|taccuin|diario|grimorio/, "libro"], [/penna|inchiostr|piuma/, "piuma"],
  [/gemma|rubin|diamant|smeraldo|zaffir|perla|pietra preziosa|ametist|topazi|opale|cristall/, "gemma"], [/liuto|flaut|\blira|tamburo|viola|ciaramell|dulcimer|strumento musicale/, "liuto"], [/corno|campan|fischiett/, "campana"], [/specchi|cannocchial|lente/, "occhio"],
  [/piede di porco|martell|chiod|piccon|attrezz|arnes|pala\b|vanga|incudine|sega\b|kit|strument|utensil/, "martello"], [/cavall|mulo|pony|sella|finiment/, "cavallo"], [/tenda|palo/, "abete"], [/clessidr|orologi/, "clessidra"], [/statu|idolo|maschera|bambol/, "maschera"], [/scudo/, "scudo"], [/armatur|corazz|\bcotta|usbergo/, "corazza"],
];
/** La figura di un oggetto: da ciò che è (d, la sua definizione), poi dal nome. Quello che non si riconosce sta in un forziere. */
export function figuraOggetto(nome, d = null) {
  const k = nudo(nome), t = (d && d.tipo) || ""; if (suaFigura(d)) return d.fig;
  if (t === "arma") return cerca(ARMI, k) || figuraArma((d.arma && d.arma.da) || "", { distanza: !!(d.arma && d.arma.distanza) });
  return TIPI[t] || cerca(ROBA, k) || cerca(ARMI, k) || (t === "strumento" ? "martello" : t === "focus" ? "amuleto" : t === "tesoro" ? "gemma" : "forziere");
}

const CONDIZIONI = { Accecato: "occhio chiuso", Affascinato: "cuore", Afferrato: "mano", Assordato: "orecchio chiuso", Avvelenato: "goccia", Incapacitato: "clessidra", Invisibile: "maschera", Paralizzato: "fulmine", Pietrificato: "montagne", Prono: "a terra", Spaventato: "teschio", Stordito: "stelle", Trattenuto: "catena" };
/** La figura di una condizione (CONDS di base.js). */
export const figuraCondizione = nome => CONDIZIONI[nome] || "stelle";
