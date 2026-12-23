// Gestione dei voucher regalo (gestione-voucher.html): pagamento, data, ora e sede di ogni sessione, biglietto ed email.
// Si entra con gli stessi account di gestione-tornei.html (tabella tornei_organizzatori). Le modifiche passano dalla
// funzione gestisci_voucher() (supabase/voucher.sql), l'email dalla Edge Function voucher-regalo.
// La versione delle librerie è fissata: aggiornarla di proposito, non lasciarla flottare.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, dataOra, esc } from './config.js';
import { voucherSvg, voucherPdf, durataTesto, giornoTesto } from '../voucher-grafica.js?v=2026-12-23';

const RESVG = 'https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2';
const { sedi: SEDI } = window.PERSONAL_JAMES;

// Stessa sessione di gestione-tornei.html
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'ifb-tornei-auth' },
});

const $ = (id) => document.getElementById(id);
const dialog = $('dlg-voucher');
let voucher = [];
let filtro = 'aperti';

const foto = (v) => `staff-mini/volti/${encodeURIComponent(v.coach)}.jpg`;
const fissati = (v) => v.appuntamenti.filter(Boolean);
const plurale = (n, uno, tanti) => (n === 1 ? `1 ${uno}` : `${n} ${tanti}`);

function mostra(vista) {
    ['caricamento', 'vista-login', 'vista-negato', 'vista-voucher'].forEach((v) => $(v).classList.toggle('hidden', v !== vista));
}

function avviso(el, msg, ok = false) {
    el.textContent = msg;
    el.className = `rounded-xl text-sm font-bold px-4 py-3 ${ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'} ${msg ? '' : 'hidden'}`;
}

// ─── Accesso ──────────────────────────────────────────────────────────────
const ERRORI_ACCESSO = {
    invalid_credentials: 'Email o password non corrette.',
    email_not_confirmed: 'Questo account non è ancora confermato. Chiedi a Davide di confermarlo da Supabase (Authentication → Users).',
    over_request_rate_limit: 'Troppi tentativi ravvicinati: aspetta qualche minuto e riprova.',
};

async function avvia(session) {
    if (!session) { mostra('vista-login'); return; }
    const { data: org, error } = await supabase.from('tornei_organizzatori').select('nome').eq('user_id', session.user.id).maybeSingle();
    if (error) {
        mostra('vista-login');
        avviso($('login-errore'), `Accesso riuscito, ma il database ha risposto con un errore: ${error.message}`);
        return;
    }
    if (!org) { mostra('vista-negato'); return; }
    mostra('vista-voucher');
    await carica();
    // Dal pulsante "Gestisci voucher" dell'email: gestione-voucher.html#CODICE
    const codice = decodeURIComponent(location.hash.slice(1)).toUpperCase();
    const v = codice && voucher.find((x) => x.codice === codice);
    if (v) apri(v);
}

$('login-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = ev.target.querySelector('[type=submit]');
    avviso($('login-errore'), '');
    btn.disabled = true;
    try {
        const { data, error } = await supabase.auth.signInWithPassword({ email: $('login-email').value.trim(), password: $('login-password').value });
        if (error) avviso($('login-errore'), ERRORI_ACCESSO[error.code] || `Accesso non riuscito: ${error.message}`);
        else await avvia(data.session);
    } catch (e) {
        avviso($('login-errore'), `Accesso non riuscito: ${e.message}`);
    } finally {
        btn.disabled = false;
    }
});

document.querySelectorAll('[data-esci]').forEach((b) => b.addEventListener('click', async () => {
    await supabase.auth.signOut();
    voucher = [];
    avvia(null);
}));

// ─── Elenco ───────────────────────────────────────────────────────────────
// A che punto è il voucher: lo stato nel database più gli appuntamenti fissati
function punto(v) {
    if (v.stato === 'da_attivare') return { k: 'pagare', nome: 'Da pagare', cls: 'bg-amber-100 text-amber-900' };
    if (v.stato === 'usato') return { k: 'usati', nome: 'Usato', cls: 'bg-gray-200 text-gray-700' };
    if (v.stato === 'annullato') return { k: 'annullati', nome: 'Annullato', cls: 'bg-red-100 text-red-800' };
    if (fissati(v).length < v.sessioni) return { k: 'fissare', nome: 'Da fissare', cls: 'bg-purple-100 text-purple-900' };
    return { k: 'fissati', nome: 'Fissato', cls: 'bg-green-100 text-green-900' };
}

const FILTRI = [
    ['aperti', 'Aperti', (k) => ['pagare', 'fissare', 'fissati'].includes(k)],
    ['pagare', 'Da pagare'], ['fissare', 'Da fissare'], ['fissati', 'Fissati'], ['usati', 'Usati'], ['annullati', 'Annullati'],
];
const passa = (id, v) => {
    const k = punto(v).k;
    const f = FILTRI.find((x) => x[0] === id);
    return f[2] ? f[2](k) : k === id;
};
const quando = (a) => `${giornoTesto(a.data).join(' ')}, ore ${a.ora}${a.sede ? `, ${a.sede}` : ''}`;

function riga(v) {
    const p = punto(v);
    const app = fissati(v);
    return `
        <button type="button" data-id="${v.id}" class="w-full text-left bg-white rounded-3xl shadow-sm hover:shadow-lg transition-shadow p-4 sm:p-5 flex items-center gap-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary">
            <img src="${foto(v)}" alt="" width="56" height="56" loading="lazy" class="w-14 h-14 rounded-full object-cover shrink-0" />
            <span class="min-w-0 flex-grow">
                <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span class="font-black text-lg">${esc(v.codice)}</span>
                    <span class="rounded-full px-3 py-1 text-xs font-bold ${p.cls}">${p.nome}</span>
                </span>
                <span class="mt-1 block text-gray-800">Per <b>${esc(v.per)}</b>, da ${esc(v.nome)}</span>
                <span class="block text-sm text-gray-600">${esc(v.coach_nome)}, ${durataTesto(v.minuti)}, ${plurale(v.atleti, 'atleta', 'atleti')}</span>
                ${app.map((a) => `<span class="block text-sm font-bold text-primary">${esc(quando(a))}</span>`).join('')}
            </span>
            <span class="material-symbols-outlined text-gray-400" aria-hidden="true">chevron_right</span>
        </button>`;
}

function disegnaElenco() {
    const q = $('cerca').value.trim().toLowerCase();
    // La ricerca guarda tutti i voucher, anche usati e annullati: serve a controllare un codice
    const trovati = q
        ? voucher.filter((v) => [v.codice, v.per, v.nome, v.email, v.telefono, v.coach_nome].some((x) => x.toLowerCase().includes(q))
            || (/^[\d\s+]{4,}$/.test(q) && v.telefono.replace(/\D/g, '').includes(q.replace(/\D/g, ''))))
        : voucher.filter((v) => passa(filtro, v));
    $('filtri').classList.toggle('hidden', !!q);
    $('filtri').innerHTML = FILTRI.map(([id, nome]) => `
        <button type="button" data-filtro="${id}" aria-pressed="${id === filtro}" class="rounded-full px-4 py-2.5 text-sm font-bold transition-colors ${id === filtro ? 'bg-stage text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}">${nome} <span class="tabular-nums opacity-70">${voucher.filter((v) => passa(id, v)).length}</span></button>`).join('');
    $('lista').innerHTML = trovati.map(riga).join('')
        || `<p class="rounded-3xl bg-white p-8 text-center text-gray-600">${q ? 'Nessun voucher trovato: controlla il codice o prova con il nome.' : 'Nessun voucher qui.'}</p>`;
}

async function carica() {
    const { data, error } = await supabase.from('personal_voucher').select('*').order('creato', { ascending: false });
    if (error) {
        console.error('Caricamento voucher:', error);
        $('lista').innerHTML = '<p class="rounded-3xl bg-red-50 text-red-700 font-bold p-6">Non è stato possibile caricare i voucher. Ricarica la pagina.</p>';
        return;
    }
    voucher = data;
    disegnaElenco();
}

$('cerca').addEventListener('input', disegnaElenco);
$('filtri').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-filtro]');
    if (!b) return;
    filtro = b.dataset.filtro;
    disegnaElenco();
    $('filtri').querySelector(`[data-filtro="${filtro}"]`).focus();
});
$('lista').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-id]');
    if (b) apri(voucher.find((v) => v.id === b.dataset.id));
});

// ─── Biglietto in PDF ─────────────────────────────────────────────────────
// Stesso motore dell'email, così il biglietto è identico. Si carica solo quando serve.
let motore = null;
const scarica = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res;
};
function prepara() {
    motore ??= (async () => {
        const [{ initWasm, Resvg }, ...font] = await Promise.all([
            import(`${RESVG}/+esm`),
            ...['anton', 'lexend'].map(async (n) => new Uint8Array(await (await scarica(`fonts/voucher-${n}.ttf`)).arrayBuffer())),
        ]);
        await initWasm(scarica(`${RESVG}/index_bg.wasm`));
        return { Resvg, font };
    })().catch((e) => { motore = null; throw e; });
    return motore;
}
const dataUri = (blob) => new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
});

async function scaricaBiglietto(v) {
    const [{ Resvg, font }, volto] = await Promise.all([prepara(), scarica(foto(v)).then((r) => r.blob()).then(dataUri)]);
    const disegno = new Resvg(voucherSvg({ ...v, foto: volto }), {
        fitTo: { mode: 'width', value: 2400 },
        background: '#fff',
        font: { fontBuffers: font, defaultFontFamily: 'Lexend' },
    }).render();
    const pdf = await voucherPdf(disegno.pixels, disegno.width, disegno.height);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    a.download = `voucher-${v.codice}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// ─── Scheda ───────────────────────────────────────────────────────────────
function numeroWa(tel) {
    let n = tel.replace(/\D/g, '');
    if (n.startsWith('00')) n = n.slice(2);
    return n.length === 10 && n.startsWith('3') ? `39${n}` : n;
}

function messaggioWa(v) {
    const ciao = `Ciao ${v.nome}, siamo IFB.`;
    if (v.stato === 'da_attivare') return `${ciao} Abbiamo ricevuto il tuo voucher ${v.codice} per un personal con ${v.coach_nome} (${v.valore} €). Ti scriviamo per il pagamento.`;
    const app = fissati(v);
    if (v.stato === 'attivo' && app.length) return `${ciao} Il personal con ${v.coach_nome} per ${v.per} è fissato: ${app.map(quando).join('; ')}. Ecco il biglietto aggiornato.`;
    return `${ciao} Ti scriviamo per il voucher ${v.codice}, un personal con ${v.coach_nome} per ${v.per}.`;
}

const primario = 'rounded-full bg-primary hover:bg-primary-dark text-white font-bold px-6 py-3.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const secondario = 'inline-flex items-center justify-center gap-2 rounded-full bg-white border-2 border-gray-200 hover:border-primary text-gray-900 font-bold px-5 py-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const minore = 'font-bold text-sm text-gray-600 hover:text-primary underline underline-offset-4 py-2';

function sessione(v, i) {
    const a = v.appuntamenti[i];
    return `
        <fieldset data-sessione class="min-w-0">
            <legend class="font-bold text-gray-900 ${v.sessioni > 1 ? '' : 'sr-only'}">Sessione ${i + 1}</legend>
            <div class="grid grid-cols-2 sm:grid-cols-[1.3fr_1fr_1.2fr] gap-3">
                <label class="text-sm font-bold text-gray-700">Data<input type="date" name="data" value="${esc(a?.data)}" class="inp" /></label>
                <label class="text-sm font-bold text-gray-700">Ora<input type="time" name="ora" value="${esc(a?.ora)}" class="inp" /></label>
                <label class="col-span-2 sm:col-span-1 text-sm font-bold text-gray-700">Sede<select name="sede" class="inp">
                    <option value="">Da decidere</option>
                    ${SEDI.map((s) => `<option ${s === a?.sede ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                </select></label>
            </div>
            <p data-giorno class="hidden mt-2 text-sm font-semibold text-amber-800"></p>
        </fieldset>`;
}

function azioni(v) {
    if (v.stato === 'da_attivare') return `
        <h3 class="text-xl font-black">In attesa del pagamento</h3>
        <p class="text-gray-700">Da incassare: <b>${v.valore} €</b>. Dopo il pagamento potrai fissare data, ora e sede.</p>
        <button type="button" data-stato="attivo" class="${primario}">Segna come pagato</button>`;
    if (v.stato === 'attivo') return `
        <form id="form-app" class="space-y-5" novalidate>
            <h3 class="text-xl font-black">${v.sessioni > 1 ? 'Appuntamenti' : 'Appuntamento'}</h3>
            ${Array.from({ length: v.sessioni }, (_, i) => sessione(v, i)).join('')}
            <button type="submit" class="${primario} w-full sm:w-auto">Conferma ${v.sessioni > 1 ? 'appuntamenti' : 'appuntamento'}</button>
        </form>
        ${fissati(v).length ? `
        <div class="border-t border-gray-200 pt-5 space-y-3">
            <button type="button" data-invia class="${secondario} w-full sm:w-auto"><span class="material-symbols-outlined text-xl" aria-hidden="true">mail</span>${v.inviato ? 'Invia di nuovo l\'email' : 'Invia il biglietto per email'}</button>
            <p class="text-sm text-gray-600">${v.inviato ? `Inviata ${esc(dataOra(v.inviato))} a ${esc(v.email)}.` : `Non ancora inviata. Arriva a ${esc(v.email)}, con una copia a voi.`}</p>
        </div>` : ''}`;
    return `
        <h3 class="text-xl font-black">${v.stato === 'usato' ? 'Voucher già usato' : 'Voucher annullato'}</h3>
        ${fissati(v).map((a) => `<p class="text-gray-700">${esc(quando(a))}</p>`).join('')}
        <button type="button" data-stato="attivo" class="${secondario}"><span class="material-symbols-outlined text-xl" aria-hidden="true">undo</span>Riporta tra gli attivi</button>`;
}

let aperto = null;   // voucher nella scheda

function scheda(v) {
    const p = punto(v);
    const dato = (k, val) => `<div class="flex justify-between gap-4 py-2"><dt class="text-gray-600">${k}</dt><dd class="font-bold text-right break-words min-w-0">${val}</dd></div>`;
    return `
        <div class="sticky top-0 z-10 bg-stage text-white px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h2 id="voucher-titolo" tabindex="-1" class="font-poster text-3xl leading-none focus:outline-none">${esc(v.codice)}</h2>
                <span class="rounded-full px-3 py-1 text-xs font-bold ${p.cls}">${p.nome}</span>
            </div>
            <button type="button" data-chiudi class="shrink-0 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center" aria-label="Chiudi"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
        </div>
        <div class="grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] gap-6 lg:gap-x-8 p-5 sm:p-8">
            <div class="min-w-0">
                <div id="biglietto"></div>
                <button type="button" data-scarica class="${secondario} mt-4 w-full"><span class="material-symbols-outlined text-xl" aria-hidden="true">download</span>Scarica il biglietto in PDF</button>
            </div>
            <div class="min-w-0 space-y-5 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                <p data-esito role="status" class="hidden"></p>
                <div class="bg-white rounded-3xl p-5 sm:p-6 space-y-5">${azioni(v)}</div>
                <a href="https://wa.me/${numeroWa(v.telefono)}?text=${encodeURIComponent(messaggioWa(v))}" target="_blank" rel="noopener" class="${secondario} w-full">
                    <span class="material-symbols-outlined text-xl" aria-hidden="true">chat</span>Scrivi su WhatsApp a ${esc(v.nome.split(' ')[0])}</a>
                <div class="flex flex-wrap gap-x-6">
                    ${v.stato === 'attivo' ? `<button type="button" data-stato="usato" class="${minore}">Segna come usato</button>
                    <button type="button" data-stato="da_attivare" class="${minore}">Non è stato pagato</button>` : ''}
                    ${['attivo', 'da_attivare'].includes(v.stato) ? `<button type="button" data-stato="annullato" class="${minore}">Annulla il voucher</button>` : ''}
                </div>
            </div>
            <dl class="min-w-0 divide-y divide-gray-200">
                ${dato('Lo regala', esc(v.nome))}
                ${dato('Telefono', `<a class="underline underline-offset-4" href="tel:${esc(v.telefono.replace(/[^\d+]/g, ''))}">${esc(v.telefono)}</a>`)}
                ${dato('Email', `<a class="underline underline-offset-4" href="mailto:${esc(v.email)}">${esc(v.email)}</a>`)}
                ${dato('Importo', `${v.valore} €`)}
                ${dato('Creato', esc(dataOra(v.creato)))}
            </dl>
        </div>`;
}

// Quello che c'è scritto nei campi: { data, ora, sede } per sessione, null se vuota
const leggi = () => [...dialog.querySelectorAll('[data-sessione]')].map((f) => {
    const [data, ora, sede] = ['data', 'ora', 'sede'].map((n) => f.querySelector(`[name=${n}]`).value);
    return data || ora || sede ? { data, ora: ora.slice(0, 5), sede: sede || null } : null;
});
const uguali = (a, b) => ['data', 'ora', 'sede'].every((k) => (a?.[k] || null) === (b?.[k] || null));
const modificato = () => leggi().some((a, i) => !uguali(a, aperto.appuntamenti[i]));

// Biglietto in diretta mentre si compila; email e immagine solo di ciò che è confermato
function aggiorna() {
    const campi = aperto.stato === 'attivo' ? leggi() : aperto.appuntamenti;
    $('biglietto').innerHTML = voucherSvg({ ...aperto, foto: foto(aperto), appuntamenti: campi.map((a) => (a?.data && a.ora ? a : null)) }, 'scheda');
    const daConfermare = aperto.stato === 'attivo' && modificato();
    dialog.querySelectorAll('[data-invia], [data-scarica]').forEach((b) => {
        b.disabled = daConfermare;
        b.title = daConfermare ? 'Prima conferma le modifiche' : '';
    });
    // Solo un promemoria: con i coach si gioca in settimana, con James nel weekend
    dialog.querySelectorAll('[data-sessione]').forEach((f, i) => {
        const data = campi[i]?.data;
        const weekend = data && [0, 6].includes(new Date(`${data}T12:00:00Z`).getUTCDay());
        const strano = data && weekend !== (aperto.coach === 'james');
        const el = f.querySelector('[data-giorno]');
        el.classList.toggle('hidden', !strano);
        el.textContent = strano ? `È ${giornoTesto(data)[0].toLowerCase()}: di solito con ${aperto.coach_nome} si gioca ${aperto.coach === 'james' ? 'nel weekend' : 'dal lunedì al venerdì'}.` : '';
    });
}

function disegnaScheda(v, esito) {
    aperto = v;
    dialog.innerHTML = scheda(v);
    aggiorna();
    if (esito) {
        avviso(dialog.querySelector('[data-esito]'), esito, true);
        $('voucher-titolo').focus({ preventScroll: true });
    }
}

function apri(v) {
    disegnaScheda(v);
    dialog.showModal();
    dialog.scrollTop = 0;
}

function mostraErrore(msg) {
    const el = dialog.querySelector('[data-esito]');
    avviso(el, msg);
    el.scrollIntoView({ block: 'nearest' });
}

// Disattiva il pulsante mentre lavora e mostra l'eventuale errore nella scheda
async function esegui(btn, testo, fai) {
    const prima = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = testo;
    try {
        await fai();
    } catch (e) {
        console.error(e);
        mostraErrore(e.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = prima;
    }
}

// Mette la riga aggiornata nell'elenco e, se la scheda è ancora su quel voucher, la ridisegna
function sostituisci(nuovo, esito) {
    voucher = voucher.map((v) => (v.id === nuovo.id ? nuovo : v));
    disegnaElenco();
    if (aperto?.id === nuovo.id) disegnaScheda(nuovo, esito);
}

async function salva(modifica, esito) {
    const { data, error } = await supabase.rpc('gestisci_voucher', { p_id: aperto.id, ...modifica });
    if (error) throw new Error(error.code === 'P0001' ? error.message : 'Non è stato possibile salvare. Controlla la connessione e riprova.');
    sostituisci(data, esito);
}

async function invia() {
    const v = aperto;
    const { data, error } = await supabase.functions.invoke('voucher-regalo', { body: { azione: 'conferma', id: v.id } });
    if (error) {
        const r = await error.context?.json?.().catch(() => null);
        throw new Error(r?.errore || 'L\'email non è partita. Riprova tra poco oppure scarica il biglietto e mandalo su WhatsApp.');
    }
    sostituisci({ ...v, inviato: data.inviato }, `Email inviata a ${v.email}, con una copia a voi.`);
}

const CAMBI = {
    attivo: ['Voucher attivo: ora puoi scaricare il biglietto e fissare l\'appuntamento.'],
    usato: ['Voucher segnato come usato.'],
    da_attivare: ['Voucher riportato tra quelli da pagare.', 'Riportare il voucher tra quelli da pagare?'],
    annullato: ['Voucher annullato.', 'Annullare il voucher? Potrai sempre riportarlo tra gli attivi.'],
};

const chiudi = () => {
    if (aperto?.stato === 'attivo' && modificato() && !confirm('Chiudere senza confermare le modifiche?')) return;
    dialog.close();
};

dialog.addEventListener('input', aggiorna);
dialog.addEventListener('cancel', (ev) => { ev.preventDefault(); chiudi(); });
dialog.addEventListener('close', () => {
    if (dialog.open) return;   // l'evento arriva in ritardo: intanto può essere già aperta un'altra scheda
    aperto = null;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
});
dialog.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const app = leggi();
    if (app.some((a) => a && !(a.data && a.ora))) { mostraErrore('Inserisci sia la data sia l\'ora.'); return; }
    const testo = !app.some(Boolean) ? 'Appuntamento tolto.' : 'Confermato. Ora puoi inviare il biglietto per email o scaricarlo.';
    esegui(ev.submitter, 'Salvataggio…', () => salva({ p_appuntamenti: app }, testo));
});
dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog || ev.target.closest('[data-chiudi]')) { chiudi(); return; }
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.stato) {
        const [esito, domanda] = CAMBI[btn.dataset.stato];
        if (!domanda || confirm(domanda)) esegui(btn, 'Salvataggio…', () => salva({ p_stato: btn.dataset.stato }, esito));
    } else if ('invia' in btn.dataset) {
        esegui(btn, 'Invio in corso…', invia);
    } else if ('scarica' in btn.dataset) {
        esegui(btn, 'Preparo il PDF…', () => scaricaBiglietto(aperto).catch((e) => {
            console.error(e);
            throw new Error('Non è stato possibile preparare il PDF. Controlla la connessione e riprova.');
        }));
    }
});

const { data: { session } } = await supabase.auth.getSession();
avvia(session);
