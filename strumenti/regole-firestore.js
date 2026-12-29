/* Legge il file delle regole di Firestore (firestore.rules) e dice se un'operazione è permessa.
   Serve solo alle prove (test/regole-database.test.js): l'app non lo usa. Non è il motore di Google, ma capisce la parte
   di linguaggio che usiamo, e così le prove controllano il file vero, quello che si incolla nella console.
   Un errore dentro una condizione nega il permesso, come fa Google. Non è documentato se "errore || vero" valga vero:
   ogni permesso si calcola nei due modi, e se il risultato cambia la regola è ambigua e la prova si ferma. */

class Nega extends Error {}
const nega = perche => { throw new Nega(perche); };
class Percorso { constructor(t) { this.t = t; } }
class Differenza { constructor(a, b) { this.a = a; this.b = b; } }

const mappa = x => !!x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype;
const ha = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
const uguali = (a, b) => a === b
  || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => uguali(x, b[i])))
  || (mappa(a) && mappa(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => ha(b, k) && uguali(a[k], b[k])));
const vero = x => typeof x === "boolean" ? x : nega("non è un sì o un no");
const contiene = (dove, x) => Array.isArray(dove) ? dove.some(y => uguali(x, y)) : dove instanceof Set ? dove.has(x) : mappa(dove) ? ha(dove, x) : nega("in: non è un elenco né una mappa");
const campo = (x, k) => mappa(x) && ha(x, k) ? x[k] : Array.isArray(x) && Number.isInteger(k) && k in x ? x[k] : nega(`manca «${String(k)}»`);
const TIPI = { string: x => typeof x === "string", bool: x => typeof x === "boolean", int: Number.isInteger, number: x => typeof x === "number", map: mappa, list: Array.isArray };
const confronta = { "<=": (a, b) => a <= b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, ">": (a, b) => a > b };

function metodo(x, n, arg) {
  const gruppo = x instanceof Set ? [...x] : Array.isArray(x) ? x : null;
  if (gruppo) {
    const altri = arg[0] instanceof Set ? [...arg[0]] : arg[0];
    if (n === "hasOnly") return gruppo.every(y => contiene(altri, y));
    if (n === "hasAll") return altri.every(y => contiene(gruppo, y));
    if (n === "hasAny") return altri.some(y => contiene(gruppo, y));
    if (n === "size") return gruppo.length;
  } else if (typeof x === "string") {
    if (n === "matches") return new RegExp(`^(?:${arg[0]})$`).test(x);
    if (n === "split") return x.split(new RegExp(arg[0]));
    if (n === "size") return x.length;
  } else if (x instanceof Differenza) {
    const { a, b } = x, in_ = Object.keys(a).filter(k => !ha(b, k)), out = Object.keys(b).filter(k => !ha(a, k)), diversi = Object.keys(a).filter(k => ha(b, k) && !uguali(a[k], b[k]));
    if (n === "affectedKeys") return new Set([...in_, ...out, ...diversi]);
    if (n === "addedKeys") return new Set(in_);
    if (n === "removedKeys") return new Set(out);
    if (n === "changedKeys") return new Set(diversi);
  } else if (mappa(x)) {
    if (n === "diff") return mappa(arg[0]) ? new Differenza(x, arg[0]) : nega("diff: non è una mappa");
    if (n === "get") return ha(x, arg[0]) ? x[arg[0]] : arg[1];
    if (n === "keys") return Object.keys(x);
    if (n === "size") return Object.keys(x).length;
  }
  return nega(`${n}() non vale qui`);
}

/** Il testo delle regole diventa un albero di blocchi: match, allow, funzioni. */
export function leggiRegole(testo) {
  let i = 0;
  const errore = che => { throw new SyntaxError(`firestore.rules, riga ${testo.slice(0, i).split("\n").length}: ${che}`); };
  const con = re => { re.lastIndex = i; const r = re.exec(testo); if (r) i += r[0].length; return r; };
  const salta = () => { while (con(/\s+|\/\/[^\n]*/y)); };
  const vede = s => { salta(); return testo.startsWith(s, i); };
  const prendi = s => vede(s) && !!(i += s.length);
  const vuole = s => prendi(s) || errore(`qui serve «${s}»`);
  const parola = p => { salta(); return !!con(new RegExp(p + "(?![A-Za-z0-9_])", "y")); };
  const nome = () => { salta(); const r = con(/[A-Za-z_][A-Za-z0-9_]*/y); return r ? r[0] : errore("qui serve un nome"); };
  const elenco = fine => { const v = []; if (prendi(fine)) return v; do v.push(espr()); while (prendi(",")); vuole(fine); return v; };

  /* ogni espressione diventa una funzione: ambiente → valore */
  const espr = () => { const c = oppure(); if (!prendi("?")) return c; const si = espr(); vuole(":"); const no = espr(); return A => vero(c(A)) ? si(A) : no(A); };
  const logico = (sotto, segno, chiude) => () => {
    let a = sotto();
    while (prendi(segno)) {
      const x = a, y = sotto();
      a = A => {
        A.stato.passi++;
        let sx;
        try { sx = vero(x(A)); } catch (e) { if (!(e instanceof Nega) || A.stato.severo) throw e; if (vero(y(A)) === chiude) return chiude; throw e; }
        return sx === chiude ? chiude : vero(y(A));
      };
    }
    return a;
  };
  const uguaglianza = () => { let a = tipo(); for (;;) { const s = ["==", "!="].find(prendi); if (!s) return a; const x = a, y = tipo(); a = A => uguali(x(A), y(A)) === (s === "=="); } };
  const tipo = () => { const a = dentro(); if (!parola("is")) return a; const t = nome(); if (!TIPI[t]) errore(`tipo sconosciuto: ${t}`); return A => TIPI[t](a(A)); };
  const dentro = () => { let a = relazione(); while (parola("in")) { const x = a, y = relazione(); a = A => contiene(y(A), x(A)); } return a; };
  const relazione = () => { const a = somma(), s = Object.keys(confronta).find(prendi); if (!s) return a; const b = somma(); return A => { const x = a(A), y = b(A); return typeof x === typeof y && ["number", "string"].includes(typeof x) ? confronta[s](x, y) : nega("confronto tra cose diverse"); }; };
  const somma = () => { let a = unario(); for (;;) { const s = ["+", "-"].find(prendi); if (!s) return a; const x = a, y = unario(); a = A => { const p = x(A), q = y(A); return typeof p === "number" && typeof q === "number" ? (s === "+" ? p + q : p - q) : s === "+" && typeof p === "string" && typeof q === "string" ? p + q : nega("somma tra cose diverse"); }; } };
  const unario = () => { if (prendi("!")) { const a = unario(); return A => !vero(a(A)); } return coda(); };
  const oppure = logico(logico(uguaglianza, "&&", false), "||", true);
  const coda = () => {
    let a = primario();
    for (;;) {
      const x = a;
      if (prendi(".")) { const n = nome(); if (prendi("(")) { const arg = elenco(")"); a = A => { A.stato.passi++; return metodo(x(A), n, arg.map(f => f(A))); }; } else a = A => campo(x(A), n); }
      else if (prendi("[")) { const k = espr(); vuole("]"); a = A => campo(x(A), k(A)); }
      else return a;
    }
  };
  const primario = () => {
    if (prendi("(")) { const a = espr(); vuole(")"); return a; }
    if (prendi("[")) { const v = elenco("]"); return A => v.map(f => f(A)); }
    if (prendi("{")) { vuole("}"); return () => ({}); }
    if (vede("/")) return percorso();
    let r = con(/'([^'\n]*)'|"([^"\n]*)"/y); if (r) { const t = r[1] ?? r[2]; return () => t; }
    r = con(/\d+/y); if (r) { const n = +r[0]; return () => n; }
    for (const [p, v] of [["true", true], ["false", false], ["null", null]]) if (parola(p)) return () => v;
    const n = nome();
    if (!prendi("(")) return A => ha(A.v, n) || n in A.v ? A.v[n] : nega(`variabile sconosciuta: ${n}`);
    const arg = elenco(")");
    return A => A.chiama(n, arg.map(f => f(A)));
  };
  const percorso = () => {
    const pezzi = [];
    while (testo[i] === "/") { i++; if (testo.startsWith("$(", i)) { i += 2; pezzi.push(espr()); vuole(")"); } else { const r = con(/[A-Za-z0-9_-]+/y) || errore("percorso scritto male"); pezzi.push(() => r[0]); } }
    return A => new Percorso(pezzi.map(f => String(f(A))).join("/"));
  };
  const modello = () => {
    salta(); const v = [];
    while (testo[i] === "/") { i++; const r = con(/\{([A-Za-z_]\w*)(=\*\*)?\}|[A-Za-z0-9_-]+/y) || errore("percorso scritto male"); v.push(r[1] ? { nome: r[1], tutto: !!r[2] } : r[0]); }
    return v.length ? v : errore("qui serve un percorso");
  };
  const blocco = () => {
    const B = { funzioni: {}, match: [], allow: [] };
    while (!prendi("}")) {
      if (parola("function")) {
        const n = nome(), par = [], fissi = []; vuole("(");
        if (!prendi(")")) { do par.push(nome()); while (prendi(",")); vuole(")"); }
        vuole("{");
        while (parola("let")) { const v = nome(); vuole("="); fissi.push([v, espr()]); vuole(";"); }
        if (fissi.length > 10) errore("troppi let (al massimo 10)");
        if (!parola("return")) errore("qui serve return");
        const esce = espr(); prendi(";"); vuole("}");
        B.funzioni[n] = { par, fissi, esce };
      } else if (parola("match")) { const p = modello(); vuole("{"); B.match.push({ p, ...blocco() }); }
      else if (parola("allow")) {
        const metodi = [nome()]; while (prendi(",")) metodi.push(nome());
        vuole(":"); if (!parola("if")) errore("qui serve if");
        const se = espr(); vuole(";"); B.allow.push({ metodi, se });
      } else errore("non capisco questa riga");
    }
    return B;
  };
  if (!con(/\s*(\/\/[^\n]*\n\s*)*rules_version\s*=\s*'2'\s*;/y)) errore("serve rules_version = '2'");
  if (!parola("service")) errore("serve service"); nome(); vuole("."); nome(); vuole("{");
  const radice = blocco(); salta();
  if (i < testo.length) errore("c'è altro dopo la fine");
  return radice;
}

const VALE = { read: ["get", "list"], write: ["create", "update", "delete"] };
/* tutti i modi in cui un modello combacia con l'inizio di un percorso: [variabili, ciò che resta] */
function combacia(modello, pezzi) {
  const v = {}; let n = 0;
  for (const m of modello) {
    if (typeof m === "string") { if (pezzi[n++] !== m) return null; }
    else if (m.tutto) { v[m.nome] = pezzi.slice(n).join("/"); n = pezzi.length; }
    else { if (n >= pezzi.length) return null; v[m.nome] = pezzi[n++]; }
  }
  return n > pezzi.length ? null : [v, pezzi.slice(n)];
}

function calcola(regole, { db, auth = null, metodo: m, percorso, dati }, severo) {
  const stato = { severo, letti: new Set(), profondita: 0, passi: 0 }, BASE = "databases/(default)/documents/";
  const documento = p => p instanceof Percorso && p.t.startsWith(BASE) ? p.t.slice(BASE.length) : nega("percorso non completo");
  const leggi = p => { const d = documento(p); stato.letti.add(d); if (stato.letti.size > 10) nega("troppe letture"); return db[d]; };
  const ambiente = (sopra, v, funzioni) => {
    const A = { stato, v: Object.assign(Object.create(sopra ? sopra.v : null), v) };
    A.chiama = (n, arg) => {
      if (ha(funzioni, n)) {
        const f = funzioni[n]; if (arg.length !== f.par.length) throw new Error(`${n}: numero di argomenti sbagliato`);
        if (++stato.profondita > 10) throw new Error(`${n}: troppe funzioni una dentro l'altra`);
        const dentro = ambiente(A, Object.fromEntries(f.par.map((p, i) => [p, arg[i]])), {});
        try { f.fissi.forEach(([k, e]) => { dentro.v[k] = e(dentro); }); return f.esce(dentro); } finally { stato.profondita--; }
      }
      if (sopra) return sopra.chiama(n, arg);
      if (n === "exists") return leggi(arg[0]) !== undefined;
      if (n === "get") { const d = leggi(arg[0]); return d === undefined ? null : { data: d }; }
      throw new Error(`funzione sconosciuta: ${n}`);
    };
    return A;
  };
  const prima = db[percorso];
  const sopra = ambiente(null, { request: { auth, method: m, ...(dati !== undefined ? { resource: { data: dati } } : {}) }, resource: prima === undefined ? null : { data: prima } }, {});
  const prova = (blocchi, pezzi, A) => blocchi.some(b => {
    const c = combacia(b.p, pezzi); if (!c) return false;
    const qui = ambiente(A, c[0], b.funzioni);
    return (!c[1].length && b.allow.some(a => {
      if (!a.metodi.some(x => x === m || (VALE[x] || []).includes(m))) return false;
      try { return vero(a.se(qui)); } catch (e) { if (e instanceof Nega) return false; throw e; }
    })) || prova(b.match, c[1], qui);
  });
  const si = prova(regole.match, (BASE + percorso).split("/"), ambiente(sopra, {}, regole.funzioni));
  if (stato.passi > 900) throw new Error("condizione troppo lunga: il limite di Google è 1000 passi");
  return si;
}

/** L'operazione è permessa? metodo: get, list, create, update, delete. db: { percorso: dati }. dati = il documento come diventerebbe. */
export function permette(regole, operazione) {
  const a = calcola(regole, operazione, true), b = calcola(regole, operazione, false);
  if (a !== b) throw new Error(`regola ambigua per ${operazione.metodo} ${operazione.percorso}: un errore a sinistra di «||» o «&&» decide il risultato`);
  return a;
}
