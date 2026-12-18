// Divise (divise.html): catalogo, richiesta d'ordine e invio a Mulan su WhatsApp.
//
// I capi e i prezzi sono in divise-data.js. All'invio la pagina chiede a Supabase il numero progressivo
// della richiesta (nuovo_ordine_divise() in supabase/divise.sql, es. ORD_26_001) e apre WhatsApp con il
// messaggio pronto. Le taglie non si scelgono qui: si concordano con Mulan in chat.
//
// La richiesta resta salvata nel browser (localStorage) finché non la si svuota, così chi torna sulla pagina
// la ritrova. Se si invia di nuovo la stessa identica richiesta, si riusa il numero già assegnato.

import { rpc, esc } from './tornei/config.js';

const D = window.DIVISE;
const ARTICOLI = new Map(D.articoli.map((a) => [a.id, a]));
const CHIAVE = 'ifb-divise-richiesta';

const euro = (n) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 });
// Foto: un numero è una DIV_xx (due misure, 640 e 1100 px); un nome è un file in divise/ (una misura sola)
const foto = (n, w) => (typeof n === 'string' ? `divise/${n}` : `divise/div-${String(n).padStart(2, '0')}-${w}.webp`);
const srcset = (n) => (typeof n === 'string' ? '' : `${foto(n, 640)} 640w, ${foto(n, 1100)} 1100w`);

// ─── Stato della richiesta ────────────────────────────────────────────────
function carica() {
    try {
        const s = JSON.parse(localStorage.getItem(CHIAVE)) || {};
        const capi = Object.fromEntries(Object.entries(s.capi || {}).filter(([id, q]) => ARTICOLI.has(id) && q > 0));
        return { capi, inviata: s.inviata || null };
    } catch {
        return { capi: {}, inviata: null };
    }
}
let stato = carica();
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(stato)); } catch { /* navigazione privata */ } };

const righe = () => Object.entries(stato.capi).map(([id, qta]) => ({ a: ARTICOLI.get(id), qta }));
const pezzi = () => righe().reduce((s, r) => s + r.qta, 0);
// Capi veri e propri (la personalizzazione non è un capo: si conta a parte)
const capi = () => righe().filter((r) => !r.a.unita).reduce((s, r) => s + r.qta, 0);
const dettagli = () => [...new Set(righe().map((r) => r.a.dettagli).filter(Boolean))];
const totale = () => righe().reduce((s, r) => s + (r.a.prezzo ?? 0) * r.qta, 0);
const senzaPrezzo = () => righe().some((r) => r.a.prezzo == null);
// "Firma" della richiesta: se non cambia, il numero già assegnato resta valido
const firma = () => JSON.stringify(Object.entries(stato.capi).sort());

function imposta(id, qta) {
    qta = Math.max(0, Math.min(20, qta));
    if (qta) stato.capi[id] = qta; else delete stato.capi[id];
    salva();
    aggiornaCard(id);
    aggiornaBarra();
    if (dialog.open && !dialog.dataset.inviata) disegnaRichiesta();
}

// ─── Catalogo ─────────────────────────────────────────────────────────────
const catalogo = document.getElementById('catalogo-sezioni');
const filtri = document.getElementById('catalogo-filtri');

function prezzoHtml(a, grande = true) {
    if (a.prezzo == null) return `<span class="text-sm font-bold text-gray-500 dark:text-gray-400">Prezzo su richiesta</span>`;
    const sconto = a.prezzoPieno && a.prezzoPieno > a.prezzo ? Math.round((1 - a.prezzo / a.prezzoPieno) * 100) : 0;
    return `<span class="${grande ? 'text-2xl' : 'text-base'} font-extrabold text-gray-900 dark:text-white tabular-nums">${euro(a.prezzo)}</span>` +
        (sconto ? ` <s class="text-sm text-gray-400 tabular-nums">${euro(a.prezzoPieno)}</s> <span class="dv-sconto">−${sconto}%</span>` : '');
}

function scelta(a) {
    const q = stato.capi[a.id] || 0;
    if (!q) {
        return `<button type="button" data-agg="${a.id}" class="dv-agg inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-bold pl-3.5 pr-4 py-2.5 transition-colors">
            <span class="material-icons text-lg" aria-hidden="true">add</span>Aggiungi</button>`;
    }
    return `<div class="inline-flex items-center rounded-full bg-primary/10 dark:bg-primary/25 ring-1 ring-primary/40" role="group" aria-label="Quantità di ${esc(a.nome)}">
        <button type="button" data-meno="${a.id}" class="w-10 h-10 rounded-full flex items-center justify-center text-primary dark:text-white hover:bg-primary/15" aria-label="Togli un capo"><span class="material-icons text-lg" aria-hidden="true">remove</span></button>
        <span class="min-w-[2rem] text-center font-extrabold text-gray-900 dark:text-white tabular-nums" aria-live="polite">${q}</span>
        <button type="button" data-piu="${a.id}" class="w-10 h-10 rounded-full flex items-center justify-center text-primary dark:text-white hover:bg-primary/15" aria-label="Aggiungi un altro capo"><span class="material-icons text-lg" aria-hidden="true">add</span></button>
    </div>`;
}

function card(a) {
    const f = a.foto;
    const dots = f.length > 1
        ? `<div class="absolute bottom-3 left-3 flex gap-1.5 rounded-full bg-black/35 backdrop-blur px-2 py-1.5">${f.map((_, i) =>
            `<button type="button" data-foto="${i}" class="dv-dot" aria-label="Foto ${i + 1} di ${f.length}"${i ? '' : ' aria-current="true"'}></button>`).join('')}</div>`
        : '';
    // Senza foto (es. la personalizzazione): un riquadro con una scritta d'esempio al posto della foto
    const media = f.length
        ? `<img src="${foto(f[0], 640)}" srcset="${srcset(f[0])}" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw"
                 alt="${esc(a.nome)}" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover" />${dots}`
        : `<div class="dv-nome absolute inset-0 flex flex-col items-center justify-center text-center p-8" aria-hidden="true">
                <span class="font-poster text-[4.5rem] leading-[0.95] text-white">Il tuo</span>
                <span class="font-poster text-[6rem] leading-[0.9] text-secondary">nome</span>
                <span class="mt-5 text-sm font-bold text-white/80">1 € a scritta</span>
            </div>`;
    return `<article id="capo-${a.id}" data-capo="${a.id}" class="dv-card flex flex-col">
        <div class="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-gray-200 dark:bg-gray-800">
            ${media}
        </div>
        <div class="flex flex-col flex-1 pt-5 px-1">
            <h3 class="font-poster text-[1.7rem] leading-[1.05] text-gray-900 dark:text-white">${esc(a.nome)}</h3>
            <p class="mt-2 text-[0.95rem] leading-relaxed text-gray-600 dark:text-gray-400">${esc(a.descrizione || '')}</p>
            <div class="mt-auto pt-5 flex items-center justify-between gap-3">
                <div class="flex items-baseline flex-wrap gap-x-2">${prezzoHtml(a)}</div>
                <div data-scelta>${scelta(a)}</div>
            </div>
        </div>
    </article>`;
}

function disegnaCatalogo() {
    const cats = Object.entries(D.categorie).filter(([k]) => D.articoli.some((a) => a.categoria === k));
    catalogo.innerHTML = cats.map(([k, c]) => `
        <section id="cat-${k}" data-cat="${k}" class="scroll-mt-28" aria-labelledby="cat-${k}-t">
            <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-2 mb-8">
                <h2 id="cat-${k}-t" class="font-poster text-4xl md:text-5xl text-gray-900 dark:text-white">${esc(c.nome)}</h2>
                <p class="text-gray-600 dark:text-gray-400 max-w-md md:text-right">${esc(c.testo || '')}</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
                ${D.articoli.filter((a) => a.categoria === k).map(card).join('')}
            </div>
        </section>`).join('');

    filtri.innerHTML = [['tutti', 'Tutto'], ...cats.map(([k, c]) => [k, c.nome])].map(([k, n], i) =>
        `<button type="button" data-filtro="${k}" aria-pressed="${i === 0}" class="dv-chip">${esc(n)}</button>`).join('');
}

function aggiornaCard(id) {
    const el = catalogo.querySelector(`[data-capo="${id}"] [data-scelta]`);
    if (el) el.innerHTML = scelta(ARTICOLI.get(id));
}

catalogo.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.agg) {
        imposta(b.dataset.agg, 1);
        catalogo.querySelector(`[data-capo="${b.dataset.agg}"] [data-piu]`)?.focus();
    } else if (b.dataset.piu) imposta(b.dataset.piu, (stato.capi[b.dataset.piu] || 0) + 1);
    else if (b.dataset.meno) {
        const id = b.dataset.meno;
        imposta(id, (stato.capi[id] || 0) - 1);
        if (!stato.capi[id]) catalogo.querySelector(`[data-agg="${id}"]`)?.focus();
    } else if (b.dataset.foto) {
        const art = b.closest('[data-capo]');
        const a = ARTICOLI.get(art.dataset.capo);
        const n = a.foto[+b.dataset.foto];
        const img = art.querySelector('img');
        img.src = foto(n, 640);
        img.srcset = srcset(n);
        art.querySelectorAll('.dv-dot').forEach((d) => d.toggleAttribute('aria-current', d === b));
    }
});

filtri.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-filtro]');
    if (!b) return;
    filtri.querySelectorAll('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    catalogo.querySelectorAll('[data-cat]').forEach((s) => { s.hidden = b.dataset.filtro !== 'tutti' && s.dataset.cat !== b.dataset.filtro; });
});

// ─── Sconti ───────────────────────────────────────────────────────────────
const sconti = document.getElementById('sconti');
if (D.sconti?.length) {
    sconti.querySelector('ul').innerHTML = D.sconti.map((s) => `<li class="flex gap-3"><span class="material-icons text-primary shrink-0" aria-hidden="true">check</span><span>${esc(s)}</span></li>`).join('');
    sconti.hidden = false;
}

// ─── Barra della richiesta ────────────────────────────────────────────────
const barra = document.getElementById('richiesta-barra');

function riepilogo() {
    const n = capi();
    const extra = righe().filter((r) => r.a.unita).map((r) => `${r.qta} ${r.qta === 1 ? r.a.unita : r.a.unita.replace(/a$/, 'e')}`);
    const t = totale();
    const parti = [n ? `${n} ${n === 1 ? 'capo' : 'capi'}` : '', ...extra].filter(Boolean).join(' + ');
    return `${parti}${t ? ` · ${euro(t)}` : ''}${senzaPrezzo() ? (t ? ' + da concordare' : ' · prezzo da concordare') : ''}`;
}

function aggiornaBarra() {
    const n = pezzi();
    barra.hidden = !n;
    barra.querySelector('[data-riepilogo]').textContent = n ? riepilogo() : '';
}

// ─── Finestra della richiesta (il "cedolino") ─────────────────────────────
const dialog = document.getElementById('richiesta-dialog');
const corpo = dialog.querySelector('[data-corpo]');

function waLink(testo) {
    return `https://wa.me/${D.whatsapp}${testo ? `?text=${encodeURIComponent(testo)}` : ''}`;
}

function messaggio(codice) {
    const linee = righe().map(({ a, qta }) =>
        `• ${qta} × ${a.nome}${a.prezzo != null ? ` (${euro(a.prezzo)} ${a.unita ? `a ${a.unita}` : 'cad.'})` : ' (prezzo da concordare)'}`);
    const t = totale();
    return [
        'Ciao Mulan! Ti scrivo dal sito per una richiesta divise.',
        `Numero richiesta: ${codice}`,
        '',
        ...linee,
        '',
        t ? `Totale indicativo: ${euro(t)}${senzaPrezzo() ? ' + capi da concordare' : ''}` : null,
        `Le taglie${dettagli().length ? ` e ${dettagli().join(', ')}` : ''} te le scrivo qui.`,
    ].filter((l) => l !== null).join('\n');
}

function disegnaRichiesta() {
    delete dialog.dataset.inviata;
    if (!pezzi()) {
        corpo.innerHTML = `<p class="py-10 text-center text-gray-600">La richiesta è vuota. Aggiungi i capi dal catalogo.</p>
            <button type="button" data-chiudi class="w-full rounded-full bg-primary text-white font-bold py-3.5">Torna al catalogo</button>`;
        return;
    }
    const riuso = stato.inviata && stato.inviata.firma === firma() ? stato.inviata.codice : null;
    corpo.innerHTML = `
        <ul class="divide-y divide-dashed divide-gray-300">
            ${righe().map(({ a, qta }) => `
            <li class="py-4 flex items-center gap-4">
                ${a.foto.length
                    ? `<img src="${foto(a.foto[0], 640)}" alt="" class="w-14 h-16 rounded-xl object-cover shrink-0" />`
                    : '<span class="dv-nome w-14 h-16 rounded-xl shrink-0 flex items-center justify-center font-poster text-xl text-secondary" aria-hidden="true">Aa</span>'}
                <div class="flex-1 min-w-0">
                    <p class="font-bold text-gray-900 leading-tight">${esc(a.nome)}</p>
                    <p class="text-sm text-gray-500 tabular-nums">${a.prezzo != null ? `${euro(a.prezzo)} ${a.unita ? `a ${a.unita}` : 'cad.'}` : 'Prezzo su richiesta'}</p>
                </div>
                <div class="inline-flex items-center rounded-full ring-1 ring-gray-300" role="group" aria-label="Quantità di ${esc(a.nome)}">
                    <button type="button" data-meno="${a.id}" class="w-9 h-9 rounded-full flex items-center justify-center text-gray-700 hover:bg-gray-100" aria-label="Togli un capo"><span class="material-icons text-base" aria-hidden="true">${qta === 1 ? 'delete' : 'remove'}</span></button>
                    <span class="min-w-[1.75rem] text-center font-extrabold tabular-nums">${qta}</span>
                    <button type="button" data-piu="${a.id}" class="w-9 h-9 rounded-full flex items-center justify-center text-gray-700 hover:bg-gray-100" aria-label="Aggiungi un altro capo"><span class="material-icons text-base" aria-hidden="true">add</span></button>
                </div>
            </li>`).join('')}
        </ul>
        <div class="flex items-baseline justify-between border-t-2 border-gray-900 pt-4 mt-1">
            <span class="font-bold text-gray-900">Totale indicativo</span>
            <span class="text-right">${totale()
                ? `<span class="text-2xl font-extrabold text-gray-900 tabular-nums">${euro(totale())}</span>${senzaPrezzo() ? '<span class="block text-xs text-gray-500">+ capi con prezzo da concordare</span>' : ''}`
                : '<span class="text-lg font-extrabold text-gray-900">Da concordare</span>'}</span>
        </div>
        <p class="mt-5 flex gap-3 rounded-2xl bg-primary/[0.07] p-4 text-sm text-gray-700 leading-relaxed">
            <span class="material-icons text-primary" aria-hidden="true">chat</span>
            <span>Le taglie${dettagli().length ? ` e ${esc(dettagli().join(', '))}` : ''} non si scelgono qui: dopo l'invio le concordi con Mulan su WhatsApp, insieme a tutti gli altri dettagli.</span>
        </p>
        <p data-errore class="hidden mt-4 rounded-2xl bg-red-50 text-red-700 text-sm p-4" role="alert"></p>
        <button type="button" data-invia data-track="divise_invia" class="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-gray-900 font-extrabold py-4 transition-colors disabled:opacity-60 disabled:cursor-wait">
            <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M.057 24l1.687-6.163A11.867 11.867 0 01.157 11.891C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.89 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.743-.981z"/></svg>
            <span data-etichetta>${riuso ? `Invia di nuovo a Mulan (${riuso})` : 'Invia la richiesta a Mulan'}</span>
        </button>
        <p class="mt-3 text-center text-xs text-gray-500">${riuso ? 'La richiesta non è cambiata: resta lo stesso numero.' : 'All\'invio ricevi il numero della richiesta e si apre WhatsApp con il messaggio pronto.'}</p>`;
}

function disegnaInviata(codice, apertoWhatsApp) {
    dialog.dataset.inviata = '1';
    dialog.querySelector('[data-codice]').textContent = codice;
    corpo.innerHTML = `
        <div class="text-center py-2">
            <p class="text-gray-700 leading-relaxed">${apertoWhatsApp
                ? 'Si è aperto WhatsApp con il messaggio pronto: <strong>invialo a Mulan</strong> e concordate le taglie.'
                : 'Apri WhatsApp e invia il messaggio a Mulan: dentro trovi già il numero e i capi.'}</p>
            <a href="${waLink(messaggio(codice))}" target="_blank" rel="noopener" data-track="divise_whatsapp"
               class="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-gray-900 font-extrabold py-4 transition-colors">
                ${apertoWhatsApp ? 'Apri di nuovo WhatsApp' : 'Apri WhatsApp'}
            </a>
            <button type="button" data-copia class="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-full ring-1 ring-gray-300 hover:bg-gray-50 text-gray-900 font-bold py-3.5">
                <span class="material-icons text-lg" aria-hidden="true">content_copy</span><span>Copia il numero ${codice}</span>
            </button>
            <button type="button" data-nuova class="mt-6 text-sm font-bold text-primary underline underline-offset-4">Svuota e inizia una nuova richiesta</button>
        </div>`;
}

function apri() {
    dialog.querySelector('[data-codice]').textContent =
        stato.inviata && stato.inviata.firma === firma() ? stato.inviata.codice : `ORD_${String(new Date().getFullYear()).slice(-2)}_···`;
    disegnaRichiesta();
    dialog.showModal();
}

async function invia(btn) {
    const errore = corpo.querySelector('[data-errore]');
    errore.classList.add('hidden');
    const f = firma();
    let codice = stato.inviata && stato.inviata.firma === f ? stato.inviata.codice : null;

    // La finestra si apre subito, dentro il clic: aperta dopo l'attesa verrebbe bloccata come pop-up
    const finestra = window.open('', '_blank');
    btn.disabled = true;
    btn.querySelector('[data-etichetta]').textContent = 'Assegno il numero…';
    try {
        if (!codice) {
            codice = await rpc('nuovo_ordine_divise', {
                p_articoli: righe().map(({ a, qta }) => ({ id: a.id, nome: a.nome, qta, prezzo: a.prezzo })),
                p_totale: totale(),
            });
            if (typeof codice !== 'string' || !codice.startsWith('ORD_')) throw new Error('Qualcosa è andato storto. Riprova tra poco.');
            stato.inviata = { firma: f, codice };
            salva();
        }
        const url = waLink(messaggio(codice));
        if (finestra) finestra.location.href = url;
        disegnaInviata(codice, !!finestra);
    } catch (e) {
        finestra?.close();
        btn.disabled = false;
        btn.querySelector('[data-etichetta]').textContent = 'Riprova';
        errore.innerHTML = `Non riesco ad assegnare il numero della richiesta. ${esc(e.message)}
            Se il problema continua, <a class="underline font-bold" href="${waLink()}" target="_blank" rel="noopener">scrivi direttamente a Mulan</a>.`;
        errore.classList.remove('hidden');
    }
}

dialog.addEventListener('click', async (ev) => {
    if (ev.target === dialog || ev.target.closest('[data-chiudi]')) return dialog.close();
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.piu) imposta(b.dataset.piu, (stato.capi[b.dataset.piu] || 0) + 1);
    else if (b.dataset.meno) imposta(b.dataset.meno, (stato.capi[b.dataset.meno] || 0) - 1);
    else if ('invia' in b.dataset) invia(b);
    else if ('copia' in b.dataset) {
        const codice = dialog.querySelector('[data-codice]').textContent;
        try { await navigator.clipboard.writeText(codice); b.lastElementChild.textContent = 'Numero copiato'; } catch { /* niente appunti */ }
    } else if ('nuova' in b.dataset) {
        stato = { capi: {}, inviata: null };
        salva();
        [...ARTICOLI.keys()].forEach(aggiornaCard);
        aggiornaBarra();
        dialog.close();
    }
});

barra.querySelector('button').addEventListener('click', apri);

disegnaCatalogo();
aggiornaBarra();
