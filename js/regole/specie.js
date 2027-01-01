/* Di che specie è una creatura e che segno porta: una figura su un colore, uguale nel bestiario, nella sua scheda e tra chi combatte.
   La specie è la prima parola del genere ("Non morto Medio, legale malvagio"). Se nessuno ha scritto il genere si prova dal nome,
   e se neanche il nome basta non si inventa niente: resta la sua iniziale. Funzioni pure, provate da test/specie.test.js. */

/** Le quindici specie, con il plurale. */
export const SPECIE = [["Aberrazione", "Aberrazioni"], ["Bestia", "Bestie"], ["Celestiale", "Celestiali"], ["Costrutto", "Costrutti"], ["Drago", "Draghi"], ["Elementale", "Elementali"],
  ["Folletto", "Folletti"], ["Gigante", "Giganti"], ["Immondo", "Immondi"], ["Melma", "Melme"], ["Mostruosità", "Mostruosità"], ["Non morto", "Non morti"], ["Sciame", "Sciami"], ["Umanoide", "Umanoidi"], ["Vegetale", "Vegetali"]];
const piano = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const scritta = c => (SPECIE.find(([k]) => String((c && c.genere) || "").startsWith(k)) || [])[0] || "";

/* Le parole che in un nome dicono la specie. L'ordine conta: «Lupo mannaro» è un umanoide, «Scheletro di cavallo» un non morto, «Lupo invernale» una mostruosità. */
const parole = (...l) => new RegExp(`\\b(?:${l.join("|")})\\b`);
const DAL_NOME = [
  [/^sciame\b/, "Sciame"], [parole("mannar[oa]", "mezzodrago"), "Umanoide"],
  [parole("golem", "animat[oa]", "omuncolo", "spaventapasseri", "ritratto", "guardiano protettore", "spada volante", "tappeto soffocante"), "Costrutto"],
  [parole("drago", "draghetto", "pseudodrago", "viverna", "testuggine dragona"), "Drago"],
  [parole("diavol[oai]\\w*", "demon[ei]\\w*", "imp", "quasit", "succube", "incubo", "incubi", "rakshasa", "megera notturna", "segugio infernale", "lemure", "erinni", "balor", "marilith"), "Immondo"],
  [parole("zombi", "scheletr[oi]", "fantasma", "spettr[oi]", "spettrale", "vampir[oai]\\w*", "ghoul", "ghast", "wight", "wraith", "mummi[ae]", "banshee", "revenant", "ombra", "lich", "fuoco fatuo", "teschio", "mano strisciante", "cavaliere della morte"), "Non morto"],
  [parole("megera", "driade", "satiro", "spiritello", "folletto", "cane intermittente"), "Folletto"],
  [parole("unicorno", "pegaso", "deva", "angelo", "couatl", "planetar", "solar"), "Celestiale"],
  [parole("albero", "cespuglio", "arbusto", "rovo", "fungo", "boleto", "pianta", "treant", "rampicante", "avvizzit[oa]", "cumulo strisciante"), "Vegetale"],
  [parole("elementale", "gargoyle", "mephit", "azer", "djinni", "efreeti", "magmin", "salamandra", "xorn", "cacciatore invisibile"), "Elementale"],
  [/^(?:gigante|ogre|troll|ettin|oni)\b/, "Gigante"],
  [parole("melma", "ameba", "cubo gelatinoso", "protoplasma"), "Melma"],
  [parole("aboleth", "chuul", "otyugh", "fauce gorgogliante", "manto assassino"), "Aberrazione"],
  [parole("orsogufo", "grifone", "ippogrifo", "chimera", "manticora", "basilisco", "arpia", "centauro", "cockatrice", "doppelganger", "drider", "ettercap", "gorgone", "idra", "kraken", "lamia", "medusa", "mimic", "minotauro", "naga",
    "\\w*sfinge", "worg", "lupo invernale", "cane della morte", "ragno-fase", "verme purpureo", "ankheg", "behir", "bulette", "grick", "merrow", "remorhaz", "roc", "rugginofago", "mantoscuro", "tarrasque"), "Mostruosità"],
  [parole("alce", "aquila", "asino", "avvoltoio", "babbuino", "beccoaguzzo", "bue", "cammello", "cane", "capra", "cavall\\w+", "cervo", "cinghiale", "civetta", "coccodrillo", "corvo", "daino", "elefante", "faina", "falco", "gatto", "gorilla",
    "granchio", "gufo", "iena", "leone", "lince", "lucertola", "lupo", "mammut", "mastino", "millepiedi", "mulo", "orca", "orso", "pantera", "pecora", "piovra", "pipistrello", "plesiosauro", "pony", "quipper", "ragno", "rana", "ratto",
    "rinoceronte", "rospo", "scarabeo", "sciacallo", "scorpione", "serpente", "squalo", "tasso", "tigre", "tirannosauro", "topo", "triceratopo", "uccello", "vespa", "vipera", "volpe"), "Bestia"],
  [parole("accolit[oa]", "arcimag[oa]", "assassin[oa]", "bandit[oi]", "barbar[oa]", "berserker", "bugbear", "cacciat(?:ore|rice)", "cavaliere", "coboldo", "combattente", "contadin[oa]", "cultist[ai]", "druid[oa]", "druidessa", "duergar", "elf[oa]", "esplorat(?:ore|rice)",
    "fanatic[oa]", "gladiat(?:ore|rice)", "gnoll", "gnomo", "goblin", "grimlock", "guardia", "guerrier[oa]", "hobgoblin", "ladr[oa]", "lucertoloide", "mag[oa]", "malvivente", "marinide", "mercante", "mezzosangue", "monac[oa]", "nan[oa]", "nobile", "nobildonna",
    "orc[oi]", "paladin[oa]", "popolan[oa]", "sacerdote", "sacerdotessa", "sahuagin", "soldat[oa]", "spia", "streg[ah]\\w*", "stregone", "veteran[oa]"), "Umanoide"],
];
/** La specie di una creatura, al singolare: dal genere, se c'è; se no dal nome. "" quando non si capisce. */
export function specie(c) {
  const s = scritta(c); if (s) return s;
  const n = piano(c && c.nome).trim(), dal = n && DAL_NOME.find(([re]) => re.test(n));
  return dal ? dal[1] : c && c.categoria === "persona" ? "Umanoide" : "";
}
/** La specie scritta nel genere, al plurale: per scegliere una parte del Manuale. */
export const specieDi = c => (SPECIE.find(([k]) => k === scritta(c)) || [])[1] || "";
/** Il nome del file del suo ritratto: "Non morto" → "nonmorto". */
export const chiaveSpecie = s => piano(s).replace(/[^a-z]/g, "");

/* La figura di ogni specie, il fondo e il filo. Tra le bestie si riconosce l'animale, tra gli elementali l'elemento */
const VERDE = ["#24502f", "#9fd3ad"], VIOLA = ["#49306b", "#cbaeec"], GRIGIO = ["#3c434e", "#c3cad5"], CREMISI = ["#7f1727", "#f5aab3"], PETROLIO = ["#1d5352", "#92d6d0"], OCRA = ["#664a19", "#ecc877"], BLU = ["#22396a", "#a9c1f2"], RUGGINE = ["#75341b", "#f2b799"];
const SEGNI = { Aberrazione: ["occhio", VIOLA], Bestia: ["zampa", VERDE], Celestiale: ["sole", BLU], Costrutto: ["golem", GRIGIO], Drago: ["drago", CREMISI], Elementale: ["fiamma", OCRA], Folletto: ["farfalla", PETROLIO], Gigante: ["pugno", VIOLA],
  Immondo: ["demone", CREMISI], Melma: ["goccia", VERDE], "Mostruosità": ["artigli", PETROLIO], "Non morto": ["teschio", GRIGIO], Sciame: ["sciame", VERDE], Umanoide: ["maschera", RUGGINE], Vegetale: ["foglia", VERDE] };
const ANIMALI = [[/\b(?:cavalluccio marino|squalo|quipper|orca|pesce)\b/, "pesce"], [/\b(?:ragno|scorpione|drider|ettercap)\b/, "ragno"], [/\b(?:lupo|worg|mastino|sciacallo|cane|iena|volpe)\b/, "lupo"], [/\b(?:serpente|vipera|naga)\b/, "serpe"],
  [/\b(?:cavallo|pony|mulo|asino)\b/, "cavallo"], [/\b(?:aquila|avvoltoio|beccoaguzzo|corvo|falco|gufo|civetta|uccello|roc)\b/, "uccello"], [/\b(?:gatto|leone|pantera|tigre|lince)\b/, "gatto"]];
const PARTICOLARI = { Bestia: ANIMALI, "Mostruosità": ANIMALI, Umanoide: [[/\blupo mannaro\b/, "lupo"], [/\btigre mannara\b/, "gatto"], [/\bcorvo mannaro\b/, "uccello"], [/mannar[oa]\b/, "zampa"]], Celestiale: [[/\b(?:pegaso|unicorno)\b/, "cavallo"]],
  Elementale: [[/\b(?:acqua|vapore)\b/, "goccia"], [/\b(?:terra|polvere|gargoyle|xorn)\b/, "montagne"], [/\b(?:ghiaccio|gelo)\b/, "fiocco di neve"], [/\b(?:aria|djinni|invisibile)\b/, "piuma"]],
  Vegetale: [[/\b(?:albero|treant)\b/, "abete"]], Costrutto: [[/\barmatura\b/, "corazza"], [/\bspada\b/, "spada"]], "Non morto": [[/\bfuoco fatuo\b/, "fiamma"]] };
/** Il segno di una creatura: { specie, figura, campo, filo }. null se la sua specie non si sa. */
export function segnoDi(c) {
  const s = specie(c); if (!s) return null;
  const [figura, [campo, filo]] = SEGNI[s], n = piano(c.nome), sua = (PARTICOLARI[s] || []).find(([re]) => re.test(n));
  return { specie: s, figura: sua ? sua[1] : figura, campo, filo };
}

/* Le immagini fatte per tipo (img/creature): una per specie, alcune per animale e per i nemici più comuni. «bestia» è un lupo: vale per i lupi e per chi gli somiglia */
const VOLTI = [[/\bors[oi]\b/, "orso"], [/\bragn[oi]\b/, "ragno"], [/\b(?:serpent[ei]|viper[ae])\b/, "serpente"], [/\bcorv[oi]\b/, "corvo"], [/\b(?:aquil[ae]|avvolto[io]+|beccoaguzzo|civett[ae]|falc(?:o|hi)|guf[oi])\b/, "rapace"],
  [/\b(?:cavall[oi]|pony|mul[oi]|asin[oi]|pegaso|unicorno)\b/, "cavallo"], [/\b(?:ratt[oi]|top[oi])\b/, "ratto"], [/\b(?:gatt[oi]|leon[ei]|linc[ei]|panter[ae]|tigr[ei])\b/, "felino"], [/\b(?:lup[oi]|can[ei]|mastin[oi]|sciacall[oi]|ien[ae]|volp[ei]|worg)\b/, "bestia"]];
/* I nemici che si incontrano più spesso. Chi non trova la sua tiene quella della specie; uno scheletro di cavallo non prende l'elmo di uno scheletro */
const NEMICI = { Umanoide: [[/\blupo mannaro\b/, "licantropo"], [/\b(?:goblin|hobgoblin|bugbear)\b/, "goblin"], [/\b(?:orc[oh]i?|mezzorc[oh]i?)\b/, "orco"], [/\bcobold[oi]\b/, "coboldo"], [/\bgnoll\b/, "gnoll"], [/\b(?:cultist[aei]|culto|accolit[oaie]|sacerdot\w+)\b/, "cultista"],
    [/\b(?:mag[oa]|maghi|arcimag[oa]|stregon[ei]|streg[ah]e?|incantat(?:ore|ori|rice))\b/, "incantatore"], [/^(?!mezzodrago).*\b(?:guardi[ae]|soldat[oaie]|veteran[oaie]|cavalier[ei]|gladiat\w+)\b/, "soldato"]],
  "Non morto": [[/^scheletr[oi]$/, "scheletro"], [/^(?:zombi|ghoul|ghast)$/, "zombi"], [/\bvampir\w*\b/, "vampiro"], [/\b(?:fantasm[ai]|spettr[oi]|wraith|banshee)\b/, "fantasma"]] };
const COME_ANIMALI = ["Bestia", "Sciame", "Mostruosità", "Celestiale", "Folletto"];
/** Il nome dell'immagine di una creatura tra quelle che ci sono; "" se la sua manca: allora resta il segno. Un alce non prende il muso di un lupo. */
export function immagineDi(c, ci) {
  const s = specie(c); if (!s) return "";
  const n = piano(c.nome).trim(), nemico = (NEMICI[s] || []).find(([re]) => re.test(n)); if (nemico && ci.includes(nemico[1])) return nemico[1];
  const animale = COME_ANIMALI.includes(s) || /\bmannar[oa]\b/.test(n) ? (VOLTI.find(([re]) => re.test(n)) || [])[1] : "";
  if (animale && ci.includes(animale)) return animale;
  const sua = s === "Bestia" || s === "Sciame" ? "" : chiaveSpecie(s); return ci.includes(sua) ? sua : "";
}

/** Il genere nel modulo di una creatura: la specie si sceglie da un elenco, il resto («Medio, legale malvagio») si scrive. */
export function dividiGenere(genere) { const t = String(genere || "").trim(), s = scritta({ genere: t }); return { specie: s, resto: t.slice(s.length).trim() }; }
export const unisciGenere = (s, resto) => [s, String(resto || "").trim()].filter(Boolean).join(" ");
