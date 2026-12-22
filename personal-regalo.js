// Regala un personal (personal.html): anteprima del voucher nella pagina e finestra per crearlo.
// Allenatori, durate e prezzi vengono da personal-data.js (allenatori, durata, prezzi, regalo di ifb e james).
// Il voucher va alla funzione crea_voucher() su Supabase (supabase/voucher.sql), che calcola il valore,
// genera il codice e fa partire l'email a IFB. Sul sito non si paga: il voucher si attiva dopo il pagamento.
import { rpc, esc } from './tornei/config.js';
import { voucherSvg } from './voucher-grafica.js?v=2026-12-22b';

const { ifb: IFB, james: JAMES } = window.PERSONAL_JAMES;
// Tutti gli allenatori, ognuno con il listino del suo tipo di personal
const COACH = [IFB, JAMES].flatMap((listino) => Object.entries(listino.allenatori).map(([id, nome]) => ({ id, nome, listino })));
const coachDi = (id) => COACH.find((c) => c.id === id) || COACH[0];
const foto = (id) => `staff-mini/volti/${id}.jpg`;
const WA = '393494633610';
const dialog = document.getElementById('regalo-dialog');
const valoreDi = (listino, sessioni, atleti) => listino.prezzi[atleti] * atleti * sessioni;
const atletiTesto = (n) => (n === 1 ? '1 atleta' : `${n} atleti`);

const etichetta = 'block text-sm font-bold text-gray-900';
const facoltativo = '<span class="font-normal text-gray-500">(facoltativo)</span>';
const input = 'mt-1.5 w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 font-semibold text-gray-900 placeholder:text-gray-400 placeholder:font-normal focus:border-primary focus:ring-0 transition';
const scelta = 'relative cursor-pointer rounded-2xl border-2 border-gray-200 text-center transition has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary';

// Ridisegna il voucher tenendo la foto già caricata, che altrimenti sfarfalla a ogni lettera scritta
function disegna(dove, v, id) {
    const prima = dove.querySelector('image');
    dove.innerHTML = voucherSvg(v, id);
    const ora = dove.querySelector('image');
    if (prima && ora && prima.getAttribute('href') === ora.getAttribute('href')) ora.replaceWith(prima);
}

// Voucher d'esempio nella sezione: cambia con il volto su cui si passa; il clic apre il modulo con quel coach
const esempio = document.getElementById('regalo-esempio');
const mostraEsempio = ({ id, nome, listino }) => disegna(esempio, {
    per: 'Giulia', da: 'Marco', dedica: 'Adesso niente più scuse sul bagher!',
    sessioni: 1, minuti: listino.durata, atleti: 1, valore: valoreDi(listino, 1, 1), coach_nome: nome, foto: foto(id),
}, 'esempio');
mostraEsempio(COACH[0]);

const volti = document.getElementById('regalo-volti');
volti.innerHTML = COACH.map((c) => `
    <li><button type="button" data-regalo="${c.id}" aria-label="Regala un personal con ${esc(c.nome)}" title="${esc(c.nome)}"
        class="block rounded-full overflow-hidden w-11 h-11 sm:w-14 sm:h-14 ring-2 ring-gray-900 hover:ring-4 hover:ring-primary focus-visible:ring-4 focus-visible:ring-primary focus:outline-none transition-shadow">
        <img src="${foto(c.id)}" alt="" width="56" height="56" loading="lazy" decoding="async" class="w-full h-full object-cover" /></button></li>`).join('');
for (const evento of ['pointerover', 'focusin']) {
    volti.addEventListener(evento, (ev) => {
        const b = ev.target.closest('[data-regalo]');
        if (b) mostraEsempio(coachDi(b.dataset.regalo));
    });
}

function modulo(scelto) {
    return `
        <div class="grid lg:grid-cols-2">
            <div class="bg-background-dark text-white p-5 sm:p-8 lg:p-10">
                <div class="lg:sticky lg:top-10">
                    <div class="flex items-start justify-between gap-4">
                        <h2 class="font-poster text-4xl sm:text-5xl leading-[1.05]">Crea il voucher</h2>
                        <button type="button" data-chiudi class="lg:hidden shrink-0 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center" aria-label="Chiudi">
                            <span class="material-icons" aria-hidden="true">close</span></button>
                    </div>
                    <div data-anteprima class="mt-6"></div>
                    <p class="hidden lg:block mt-6 text-gray-300 leading-relaxed">Il voucher si aggiorna mentre scrivi. Dopo l'invio ti contattiamo per il pagamento, poi è pronto da regalare.</p>
                </div>
            </div>
            <form class="relative p-5 sm:p-8 lg:p-10 lg:pt-16" novalidate>
                <button type="button" data-chiudi class="hidden lg:flex absolute top-4 right-5 w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 items-center justify-center" aria-label="Chiudi">
                    <span class="material-icons" aria-hidden="true">close</span></button>
                <div class="space-y-6">
                    <fieldset class="min-w-0">
                        <legend class="${etichetta}">Con chi si allena?</legend>
                        <div class="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2">
                            ${COACH.map((c) => `
                                <label class="${scelta} pt-2.5 pb-2 px-1">
                                    <input type="radio" name="coach" value="${c.id}" ${c === scelto ? 'checked' : ''} class="sr-only" />
                                    <img src="${foto(c.id)}" alt="" width="56" height="56" decoding="async" class="mx-auto w-14 h-14 rounded-full object-cover" />
                                    <span class="mt-1.5 block text-xs leading-tight font-bold text-gray-900">${esc(c.nome).replace(' ', '<br>')}</span>
                                </label>`).join('')}
                        </div>
                        <p data-quando class="mt-2.5 text-sm text-gray-600" aria-live="polite"></p>
                    </fieldset>
                    <fieldset class="min-w-0">
                        <legend class="${etichetta}">Quanto dura?</legend>
                        <div class="mt-2 grid grid-cols-3 gap-2">
                            ${scelto.listino.regalo.map((s, k) => `
                                <label class="${scelta} py-3 px-1">
                                    <input type="radio" name="sessioni" value="${s}" ${k === 0 ? 'checked' : ''} class="sr-only" />
                                    <span class="block whitespace-nowrap text-sm sm:text-base font-black text-gray-900" data-minuti="${s}"></span>
                                    <span class="block text-xs font-semibold text-gray-600">${s === 1 ? '1 sessione' : `${s} sessioni`}</span>
                                    <span class="mt-1 block font-black text-primary tabular-nums" data-prezzo="${s}"></span>
                                </label>`).join('')}
                        </div>
                    </fieldset>
                    <fieldset class="min-w-0">
                        <legend class="${etichetta}">Per quanti atleti?</legend>
                        <div class="mt-2 grid grid-cols-5 gap-2">
                            ${Object.keys(scelto.listino.prezzi).map(Number).map((n) => `
                                <label class="${scelta} py-2.5 px-1">
                                    <input type="radio" name="atleti" value="${n}" ${n === 1 ? 'checked' : ''} class="sr-only" />
                                    <span class="block text-xl font-black text-gray-900">${n}</span>
                                    <span class="sr-only">${n === 1 ? 'atleta' : 'atleti'}</span>
                                </label>`).join('')}
                        </div>
                    </fieldset>
                    <div class="grid sm:grid-cols-2 gap-4">
                        <label class="${etichetta}">Per chi è?<input name="per" required maxlength="24" class="${input}" placeholder="Giulia" autocomplete="off" /></label>
                        <label class="${etichetta}">Da parte di ${facoltativo}<input name="da" maxlength="24" class="${input}" placeholder="Marco" autocomplete="off" /></label>
                    </div>
                    <label class="${etichetta}">Dedica ${facoltativo}
                        <input name="dedica" maxlength="80" class="${input}" placeholder="Niente più scuse sul bagher!" autocomplete="off" /></label>
                    <fieldset class="min-w-0 space-y-4 border-t border-gray-200 pt-6">
                        <legend class="float-left w-full mb-4 font-black text-lg text-gray-900">I tuoi contatti</legend>
                        <label class="clear-both ${etichetta}">Nome e cognome<input name="nome" required minlength="2" maxlength="80" class="${input}" autocomplete="name" /></label>
                        <div class="grid sm:grid-cols-2 gap-4">
                            <label class="${etichetta}">Email<input name="email" type="email" required maxlength="200" class="${input}" autocomplete="email" placeholder="nome@email.it" /></label>
                            <label class="${etichetta}">Telefono<input name="telefono" type="tel" required maxlength="25" class="${input}" autocomplete="tel" inputmode="tel" placeholder="333 1234567" /></label>
                        </div>
                    </fieldset>
                    <!-- Campo trappola per i bot: invisibile alle persone -->
                    <label class="hidden" aria-hidden="true">Sito web<input name="sito" tabindex="-1" autocomplete="off" /></label>
                    <label class="flex items-start gap-3 text-sm text-gray-700 cursor-pointer">
                        <input name="privacy" type="checkbox" required class="mt-0.5 w-5 h-5 rounded-md border-2 border-gray-300 text-primary focus:ring-primary" />
                        <span>Ho letto l'<a href="privacy.html#personal" target="_blank" class="text-primary font-bold underline">informativa privacy</a> e acconsento all'uso di questi dati per il voucher.</span>
                    </label>
                </div>
                <div data-errore class="hidden mt-5 rounded-xl bg-red-50 text-red-700 text-sm font-bold px-4 py-3" role="alert"></div>
                <button type="submit" class="mt-6 w-full rounded-full bg-primary hover:bg-primary-dark text-white font-extrabold text-lg px-7 py-4 transition-colors disabled:opacity-60">Crea il voucher</button>
                <p class="mt-3 text-center text-sm text-gray-600">Ora non paghi nulla: ti contattiamo noi.</p>
            </form>
        </div>`;
}

function fatto(v) {
    return `
        <div class="bg-background-dark text-white px-5 py-10 sm:p-12 text-center">
            <div class="ps-arriva max-w-2xl mx-auto">${voucherSvg(v, 'creato')}</div>
            <h2 class="mt-8 font-poster text-4xl sm:text-5xl leading-[1.05]" tabindex="-1">Voucher creato</h2>
            <p class="mt-4 max-w-lg mx-auto text-gray-300 leading-relaxed">Ti contattiamo per il pagamento di ${v.valore} €. Appena lo riceviamo attiviamo il codice <b class="text-white">${esc(v.codice)}</b> e ti mandiamo il voucher da regalare.</p>
            <button type="button" data-chiudi class="mt-8 rounded-full bg-secondary hover:bg-white text-gray-900 font-extrabold px-10 py-4 transition-colors">Chiudi</button>
        </div>`;
}

function apri(id) {
    dialog.innerHTML = modulo(coachDi(id));
    const form = dialog.querySelector('form');
    const errore = dialog.querySelector('[data-errore]');
    const anteprima = dialog.querySelector('[data-anteprima]');

    const leggi = () => {
        const f = new FormData(form);
        const sessioni = Number(f.get('sessioni')), atleti = Number(f.get('atleti'));
        const { id: coach, nome, listino } = coachDi(f.get('coach'));
        return {
            per: f.get('per').trim(), da: f.get('da').trim(), dedica: f.get('dedica').trim(),
            sessioni, atleti, minuti: sessioni * listino.durata, valore: valoreDi(listino, sessioni, atleti),
            coach, coach_nome: nome, foto: foto(coach),
        };
    };
    const aggiorna = () => {
        const v = leggi();
        const { listino } = coachDi(v.coach);
        disegna(anteprima, v, 'anteprima');
        form.querySelectorAll('[data-prezzo]').forEach((el) => { el.textContent = `${valoreDi(listino, Number(el.dataset.prezzo), v.atleti)} €`; });
        form.querySelectorAll('[data-minuti]').forEach((el) => { el.textContent = `${el.dataset.minuti * listino.durata} minuti`; });
        const quando = `Con ${v.coach_nome} si gioca così: ${listino.quando.toLowerCase()}. Ogni sessione dura ${listino.durata} minuti.`;
        const riga = form.querySelector('[data-quando]');
        if (riga.textContent !== quando) riga.textContent = quando;
    };
    form.addEventListener('input', aggiorna);
    aggiorna();

    const mostraErrore = (msg, wa) => {
        errore.innerHTML = `<p>${esc(msg)}</p>` + (wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener" class="mt-2 inline-block underline">Oppure chiedi il voucher su WhatsApp</a>` : '');
        errore.classList.remove('hidden');
    };

    form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        errore.classList.add('hidden');
        const v = leggi();
        const f = new FormData(form);
        const manca = form.querySelector('input:invalid') || (!v.per && form.elements.per);
        if (manca) {
            const MSG = {
                per: 'Scrivi per chi è il regalo.',
                nome: 'Scrivi il tuo nome e cognome.',
                email: 'Controlla l\'indirizzo email.',
                telefono: 'Scrivi il tuo numero di telefono.',
                privacy: 'Per creare il voucher devi accettare l\'informativa privacy.',
            };
            mostraErrore(MSG[manca.name] || 'Completa tutti i campi obbligatori.');
            manca.focus();
            return;
        }
        if (f.get('sito')) return; // bot

        const btn = form.querySelector('[type=submit]');
        btn.disabled = true;
        btn.textContent = 'Creazione in corso…';
        try {
            const r = await rpc('crea_voucher', {
                p_sessioni: v.sessioni,
                p_atleti: v.atleti,
                p_per: v.per,
                p_nome: f.get('nome'),
                p_email: f.get('email'),
                p_telefono: f.get('telefono'),
                p_da: v.da || null,
                p_dedica: v.dedica || null,
                p_privacy: true,
                p_coach: v.coach,
            });
            dialog.innerHTML = fatto({ ...v, ...r });
            dialog.scrollTop = 0;
            dialog.querySelector('h2').focus({ preventScroll: true });
        } catch (e) {
            const testo = `Ciao! Vorrei regalare un personal con ${v.coach_nome}: ${v.minuti} minuti, ${atletiTesto(v.atleti)}, ${v.valore} €. È per ${v.per}. Sono ${f.get('nome')}.`;
            mostraErrore(e.message, `https://wa.me/${WA}?text=${encodeURIComponent(testo)}`);
            btn.disabled = false;
            btn.textContent = 'Crea il voucher';
        }
    });

    dialog.showModal();
    dialog.scrollTop = 0;
}

document.querySelectorAll('[data-regalo]').forEach((b) => b.addEventListener('click', () => apri(b.dataset.regalo)));
dialog.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-chiudi]') || ev.target === dialog) dialog.close();
});
