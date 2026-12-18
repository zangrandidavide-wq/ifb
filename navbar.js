// Navbar di I Follow Beach Volley, iniettata in #navbar-placeholder su ogni pagina.
//
// Le pagine la caricano come "navbar.js?v=<versione>" (lo stesso vale per footer.js): il sito dice ai browser
// di tenere i file in memoria per ore, quindi dopo una modifica al menu cambia la versione in tutte le pagine,
// altrimenti chi ha già visitato il sito continua a vedere il menu vecchio. Basta una stringa nuova (es. la data).
//
// Due soluzioni distinte:
//  - Desktop (lg, ≥1024px): barra bianca in alto con tutte le voci in orizzontale + CTA. Nessun hamburger.
//  - Mobile/tablet (<1024px): nessuna barra in alto, solo la tab bar in basso,
//    raggiungibile col pollice (così la pagina usa tutto lo schermo). Le voci secondarie stanno in un foglio "Altro" che viene
//    costruito solo al primo tocco, così il caricamento iniziale resta leggero.

const PROVA_GRATUITA_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdehZERFZJbABXxK9IsS5zgzaIZMo165lyDfuz3PG4UORf8Kw/viewform';
const WHATSAPP_URL = 'https://wa.me/393494633610';

// Accesso all'area riservata: spento finché il gestionale non è pronto. Per riattivarlo basta metterlo a true.
const SHOW_LOGIN = false;

const ICON_INSTAGRAM = '<path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>';
const ICON_WHATSAPP = '<path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.89 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.743-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/>';
const ICON_FACEBOOK = '<path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>';

// Icona dello Shop (borsa piena): disegnata qui, non presa dal font delle icone, così è identica
// su desktop e mobile in ogni pagina (alcune pagine usano una variante del font senza icone "piene").
const ICON_SHOP = '<path d="M8 7V6a4 4 0 0 1 8 0v1h2.5a1 1 0 0 1 1 .92l1 12A2 2 0 0 1 18.5 22h-13a2 2 0 0 1-2-2.08l1-12A1 1 0 0 1 5.5 7H8Zm2 0h4V6a2 2 0 1 0-4 0v1Z"/>';
const shopSvg = (cls) => `<svg class="${cls} fill-current" viewBox="0 0 24 24" aria-hidden="true">${ICON_SHOP}</svg>`;

const SOCIALS = [
    { label: 'Instagram', href: 'https://www.instagram.com/ifollowbv?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==', icon: ICON_INSTAGRAM, style: 'background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);', cls: '' },
    { label: 'WhatsApp', href: WHATSAPP_URL, icon: ICON_WHATSAPP, style: '', cls: 'bg-[#25D366]' },
    { label: 'Facebook', href: 'https://www.facebook.com/IFOLLOWBV/', icon: ICON_FACEBOOK, style: '', cls: 'bg-[#1877F2]' },
];

const SEDI = [
    { label: 'Basiglio', href: 'sedi.html#basiglio' },
    { label: 'Pero', href: 'sedi.html#pero' },
    { label: 'Corsico', href: 'sedi.html#corsico' },
];

// Corsi: i corsi della stagione, i personal del weekend con James e (su mobile) la prova gratuita.
// cta: riquadro viola pieno; un href esterno si apre in una nuova scheda.
const CORSI = [
    { label: 'Corsi e prezzi', href: 'IFB_corsi.html', icon: 'sports_volleyball', desc: 'Corsi per livello e listino' },
    { label: 'Personal con James', href: 'personal.html', icon: 'event_available', desc: 'Allenamenti nel weekend', accent: true },
    { label: 'Prova gratuita', href: PROVA_GRATUITA_URL, icon: 'sports_volleyball', desc: 'Prenota la tua prima lezione di beach volley', cta: true, track: 'cta_prova_gratuita' },
];

// Eventi: più pagine distinte. Su desktop sono una tendina, su mobile un piccolo menu sopra la tab bar.
const EVENTI = [
    { label: 'Tornei & eventi', href: 'tornei.html', icon: 'emoji_events', desc: 'Tornei IFB ed eventi' },
    { label: 'Tornei federali', href: 'federali.html', icon: 'verified', desc: 'Circuito FIPAV nelle sedi IFB' },
    { label: 'Foto', href: 'foto.html', icon: 'photo', desc: 'Gli album dei tornei' },
    { label: 'Rookie League', href: 'rookie-league.html', icon: 'military_tech', desc: 'Il campionato a coppie miste' },
];

// Staff: la pagina dello staff e il metodo con cui allena
const STAFF = [
    { label: 'Lo staff', href: 'coaches.html', icon: 'groups', desc: 'Maestri e preparatori IFB' },
    { label: 'Metodo IFB', href: 'metodo.html', icon: 'psychology', desc: 'Come alleniamo' },
];

// Barra desktop: tutte le voci, in orizzontale.
// Home è esplicita (non solo il logo): tra 1024 e 1279px mostra solo l'icona per non affollare la barra.
// Per nascondere temporaneamente una voce basta commentarla.
const DESKTOP_LINKS = [
    { label: 'Home', href: './', icon: 'home', compactIcon: true },
    { label: 'Corsi', href: 'IFB_corsi.html' },
    { label: 'Personal con James', short: 'Personal', href: 'personal.html', icon: 'event_available', accent: true },
    { label: 'Sedi', href: 'sedi.html', children: SEDI },
    { label: 'Staff', href: 'coaches.html', children: STAFF },
    { label: 'Shop', href: 'divise.html', featured: true },
    { label: 'Tornei ed Eventi', href: 'tornei.html', children: EVENTI },
];

// Tab bar mobile: le 4 destinazioni più frequenti + "Altro". Al centro, rialzato, lo Shop
// (la prova gratuita è nel menu Corsi).
const MOBILE_TABS = [
    { label: 'Home', href: './', icon: 'home' },
    { label: 'Corsi', icon: 'sports_volleyball', children: CORSI, accent: true },
    { label: 'Shop', href: 'divise.html', center: true },
    { label: 'Eventi', icon: 'emoji_events', children: EVENTI },
    { more: true },
];

// Foglio "Altro" su mobile. featured: riquadro scuro a tutta larghezza, in cima (oggi nessuno: lo Shop è al centro della tab bar)
const MOBILE_SHEET = [
    { label: 'FAQ', href: 'faq.html', icon: 'help' },
    { label: 'Sedi', href: 'sedi.html', icon: 'location_on', children: SEDI, wide: true },
    { label: 'Staff', href: 'coaches.html', icon: 'groups', children: STAFF.slice(1), wide: true },
    ...(SHOW_LOGIN ? [{ label: 'Area riservata', href: 'area/', icon: 'account_circle' }] : []),
];

// La home si linka come "./" (URL canonico "/"), non come "index.html"
function currentPage() {
    const file = window.location.pathname.split('/').pop();
    return file === '' || file === 'index.html' ? './' : file;
}

// Pagina attiva: la voce stessa o una delle sue sotto-pagine
function isActive(item, page) {
    return item.href === page || (item.children || []).some((c) => c.href.split('#')[0] === page);
}

function socialLinks() {
    return SOCIALS.map((s) => `
        <a href="${s.href}" target="_blank" rel="noopener noreferrer" aria-label="${s.label}"
           class="w-10 h-10 ${s.cls} rounded-full flex items-center justify-center text-white" ${s.style ? `style="${s.style}"` : ''}>
            <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">${s.icon}</svg>
        </a>`).join('');
}

function renderDesktopLinks(b, page) {
    return DESKTOP_LINKS.map((link) => {
        const active = isActive(link, page);
        // featured: la voce più in vista dopo la CTA (pillola scura con icona dorata, es. Shop)
        // highlight: voce in evidenza (pillola dorata), un gradino sotto
        const cls = link.featured
            ? `relative inline-flex items-center gap-1.5 pl-2 pr-3 xl:pl-3 xl:pr-4 py-2 rounded-full text-sm font-extrabold whitespace-nowrap transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md hover:shadow-primary/40 text-white ${active
                ? 'bg-primary ring-2 ring-secondary'
                : 'bg-background-dark dark:bg-primary hover:bg-primary'}`
            : link.accent
            ? `relative inline-flex items-center gap-1 pl-1.5 pr-2 xl:pl-2.5 xl:pr-3 py-2 rounded-full text-sm font-extrabold whitespace-nowrap ring-1 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#ff4fa3]/40 ${active
                ? 'text-[#c2185b] bg-[#ff4fa3]/25 ring-[#ff4fa3]'
                : 'text-gray-900 dark:text-white bg-[#ff4fa3]/15 ring-[#ff4fa3]/60 hover:bg-[#ff4fa3]/25 hover:ring-[#ff4fa3]'}`
            : link.highlight
            ? `relative inline-flex items-center gap-1 pl-1.5 pr-1 xl:pl-3 xl:pr-2 py-2 rounded-full text-sm font-extrabold whitespace-nowrap ring-1 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md hover:shadow-secondary/40 ${active
                ? 'text-primary bg-secondary/30 ring-secondary'
                : 'text-gray-900 dark:text-white bg-secondary/20 ring-secondary/60 hover:bg-secondary/40 hover:ring-secondary'}`
            : `relative inline-flex items-center gap-1 px-2 xl:px-3 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-200 ease-out ${active
                ? 'text-primary bg-primary/10'
                : 'text-gray-700 dark:text-gray-200 hover:text-primary hover:bg-primary/5'}`;
        const lead = link.featured
            ? shopSvg('w-4 h-4 xl:w-[1.125rem] xl:h-[1.125rem] text-secondary')
            : link.highlight
            ? `<span class="material-symbols-outlined text-base xl:text-lg text-amber-500" style="font-variation-settings:'FILL' 1" aria-hidden="true">emoji_events</span>`
            : link.accent
            ? `<span class="material-symbols-outlined text-base xl:text-lg text-[#ff4fa3]" style="font-variation-settings:'FILL' 1" aria-hidden="true">${link.icon}</span>`
            : '';
        const dot = active ? '<span class="absolute left-1/2 -bottom-0.5 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-secondary" aria-hidden="true"></span>' : '';
        const badge = link.badge ? '<span class="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" aria-hidden="true"></span>' : '';
        const current = active ? 'aria-current="page"' : '';

        if (link.compactIcon) {
            return `<a href="${b}${link.href}" class="${cls}" ${current} title="${link.label}">` +
                `<span class="material-symbols-outlined text-xl" style="${active ? "font-variation-settings:'FILL' 1" : ''}" aria-hidden="true">${link.icon}</span>` +
                `<span class="sr-only xl:not-sr-only">${link.label}</span>${dot}</a>`;
        }

        if (link.short) {
            return `<a href="${b}${link.href}" class="${cls}" ${current} title="${link.label}">${lead}<span class="xl:hidden">${link.short}</span><span class="hidden xl:inline">${link.label}</span>${dot}</a>`;
        }
        if (!link.children) {
            return `<a href="${b}${link.href}" class="${cls}" ${current}>${lead}${link.label}${badge}${dot}</a>`;
        }

        // Tendina in solo CSS: si apre in hover e con il focus da tastiera
        return `
            <div class="relative group/dd">
                <a href="${b}${link.href}" class="${cls}" ${current}>
                    ${lead}${link.label}
                    <span class="material-symbols-outlined text-lg transition-transform duration-200 group-hover/dd:rotate-180 group-focus-within/dd:rotate-180" aria-hidden="true">expand_more</span>
                    ${dot}
                </a>
                <div class="absolute left-1/2 top-full -translate-x-1/2 pt-3 opacity-0 invisible translate-y-1 group-hover/dd:opacity-100 group-hover/dd:visible group-hover/dd:translate-y-0 group-focus-within/dd:opacity-100 group-focus-within/dd:visible group-focus-within/dd:translate-y-0 transition-all duration-200 ease-out">
                    <ul class="min-w-[12rem] bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-2xl shadow-primary/10 p-2">
                        ${link.children.map((c, i) => {
            const here = c.href === page;
            return `
                            <li>
                                <a href="${b}${c.href}" ${here ? 'aria-current="page"' : ''} class="group/it flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-bold ${here ? 'bg-primary/10 text-primary' : 'text-gray-700 dark:text-gray-200'} hover:bg-primary/5 hover:text-primary transition-colors">
                                    <span class="w-7 h-7 shrink-0 rounded-full ${here ? 'bg-primary text-white' : 'bg-primary/10 text-primary'} text-[11px] font-black flex items-center justify-center group-hover/it:bg-primary group-hover/it:text-white transition-colors">${c.icon ? `<span class="material-symbols-outlined text-base" aria-hidden="true">${c.icon}</span>` : `0${i + 1}`}</span>
                                    <span class="whitespace-nowrap">${c.label}${c.desc ? `<span class="block text-[11px] font-medium text-gray-400">${c.desc}</span>` : ''}</span>
                                </a>
                            </li>`;
        }).join('')}
                    </ul>
                </div>
            </div>`;
    }).join('');
}

function renderMobileTabs(b, page) {
    const sheetPages = MOBILE_SHEET.flatMap((i) => [i.href, ...(i.children || []).map((c) => c.href.split('#')[0])]);
    return MOBILE_TABS.map((tab, i) => {
        if (tab.center) {
            const active = tab.href === page;
            return `
                <li class="flex justify-center">
                    <a href="${b}${tab.href}" ${active ? 'aria-current="page"' : ''}
                       class="-mt-6 flex flex-col items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-900 dark:text-white">
                        <span class="w-14 h-14 rounded-full ${active ? 'bg-primary' : 'bg-background-dark dark:bg-primary'} text-secondary flex items-center justify-center shadow-lg shadow-primary/40 ring-4 ${active ? 'ring-secondary' : 'ring-white dark:ring-background-dark'} active:scale-95 transition-transform">
                            ${shopSvg('w-7 h-7')}
                        </span>
                        ${tab.label}
                    </a>
                </li>`;
        }
        if (tab.more) {
            const active = sheetPages.includes(page);
            return `
                <li>
                    <button id="mobile-more-btn" type="button" aria-expanded="false" aria-controls="mobile-sheet"
                            class="relative w-full flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-gray-500 dark:text-gray-400'}">
                        <span class="material-symbols-outlined text-2xl" aria-hidden="true">menu</span>
                        Altro
                        ${active ? '<span class="absolute top-0 right-1/4 w-1.5 h-1.5 rounded-full bg-secondary" aria-hidden="true"></span>' : ''}
                    </button>
                </li>`;
        }
        const active = isActive(tab, page);
        if (tab.children) {
            // Più pagine sotto la stessa voce: il tocco apre una scelta rapida sopra la tab bar
            return `
            <li>
                <button type="button" data-chooser="${i}" aria-expanded="false" aria-controls="mobile-chooser-${i}"
                        class="relative w-full flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-gray-500 dark:text-gray-400'}">
                    ${tab.accent ? `<span class="relative w-7 h-7 -mb-1 rounded-full bg-[#ff4fa3]/15 ring-2 ring-[#ff4fa3]/60 text-[#e0388a] flex items-center justify-center">
                        <span class="material-symbols-outlined text-[22px]" style="font-variation-settings:'FILL' 1" aria-hidden="true">${tab.icon}</span>
                        <span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff4fa3] ring-2 ring-white dark:ring-background-dark animate-pulse" aria-hidden="true"></span>
                    </span>` : `<span class="material-symbols-outlined text-2xl" style="${active ? "font-variation-settings:'FILL' 1" : ''}" aria-hidden="true">${tab.icon}</span>`}
                    ${tab.label}
                    ${active ? '<span class="absolute -top-1 w-6 h-1 rounded-full bg-secondary" aria-hidden="true"></span>' : ''}
                </button>
            </li>`;
        }
        return `
            <li>
                <a href="${b}${tab.href}" ${active ? 'aria-current="page"' : ''}
                   class="relative flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-gray-500 dark:text-gray-400'}">
                    <span class="material-symbols-outlined text-2xl" style="${active ? "font-variation-settings:'FILL' 1" : ''}" aria-hidden="true">${tab.icon}</span>
                    ${tab.label}
                    ${active ? '<span class="absolute -top-1 w-6 h-1 rounded-full bg-secondary" aria-hidden="true"></span>' : ''}
                </a>
            </li>`;
    }).join('');
}

// Voci della tab bar con più pagine: il tocco apre una scelta rapida sopra la voce stessa
function renderMobileChooser(b, page) {
    const scelte = MOBILE_TABS.map((tab, i) => {
        if (!tab.children) return '';
        // Centro della colonna della voce nella tab bar: lì punta la freccetta
        const x = `${(i + 0.5) * (100 / MOBILE_TABS.length)}%`;
        const tiles = tab.children.map((c, j, tutte) => {
            let active = c.href === page;
            // Numero dispari di voci: l'ultima occupa tutta la riga
            const largo = tutte.length % 2 === 1 && j === tutte.length - 1;
            const pieno = active || c.cta;
            const bordo = pieno ? 'bg-primary text-white border-primary shadow-lg shadow-primary/30' : c.accent ? 'bg-[#ff4fa3]/10 border-[#ff4fa3]/50' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700';
            const tondo = pieno ? 'bg-white/20 text-white' : c.accent ? 'bg-[#ff4fa3] text-white' : 'bg-primary/10 text-primary';
            const esterno = /^https?:/.test(c.href);
            const dest = esterno ? `${c.href}" target="_blank" rel="noopener noreferrer` : `${b}${c.href}`;
            const track = c.track ? ` data-track="${c.track}" data-track-pos="chooser"` : '';
            active = pieno; // testo bianco anche per la CTA
            return `
            <li class="${largo ? 'col-span-2' : ''}">
                <a href="${dest}"${track} ${c.href === page ? 'aria-current="page"' : ''}
                   class="chooser-link relative flex h-full flex-col rounded-3xl border p-4 active:scale-[.97] transition-transform ${bordo}">
                    ${c.accent && !active ? '<span class="absolute top-3 right-3 bg-[#ff4fa3] text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">Novità</span>' : ''}
                    <span class="w-10 h-10 rounded-full ${tondo} flex items-center justify-center mb-3">
                        <span class="material-symbols-outlined text-xl" aria-hidden="true">${c.icon}</span>
                    </span>
                    <span class="block font-black uppercase tracking-tight leading-none ${active ? 'text-white' : 'text-gray-900 dark:text-white'}">${c.label}</span>
                    <span class="mt-1.5 block text-[11px] leading-snug ${active ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'}">${c.desc}</span>
                </a>
            </li>`;
        }).join('');
        return `
    <div id="mobile-chooser-${i}" aria-label="${tab.label}" inert style="transform-origin:${x} 100%"
         class="mobile-chooser is-closed lg:hidden fixed inset-x-3 z-[45] bottom-[calc(4.25rem+env(safe-area-inset-bottom)+.6rem)] rounded-[1.75rem] bg-background-light/95 dark:bg-slate-950/95 backdrop-blur-md border border-gray-200 dark:border-gray-800 shadow-2xl shadow-primary/20 p-2.5">
        <ul class="grid grid-cols-2 gap-2.5">${tiles}</ul>
        <span class="absolute -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-background-light dark:bg-slate-950 border-r border-b border-gray-200 dark:border-gray-800" style="left:${x}" aria-hidden="true"></span>
    </div>`;
    }).join('');
    if (!scelte) return '';
    return `<div id="mobile-chooser-backdrop" class="lg:hidden fixed inset-0 z-30 hidden"></div>${scelte}`;
}

function renderMobileSheet(b, page) {
    // Le voci semplici vanno a coppie: se l'ultima resta da sola occupa tutta la riga
    const semplici = MOBILE_SHEET.filter((i) => !i.children && !i.featured);
    const tiles = MOBILE_SHEET.map((item) => {
        const active = item.href === page;
        const largo = semplici.length % 2 === 1 && item === semplici[semplici.length - 1];
        if (item.featured) {
            return `
            <li class="col-span-2 rounded-3xl p-4 bg-background-dark text-white ${active ? 'ring-2 ring-secondary' : ''}">
                <a href="${b}${item.href}" class="sheet-link flex items-center gap-4" ${active ? 'aria-current="page"' : ''}>
                    <span class="w-12 h-12 shrink-0 rounded-full bg-secondary text-gray-900 flex items-center justify-center">
                        <span class="material-symbols-outlined text-2xl" style="font-variation-settings:'FILL' 1" aria-hidden="true">${item.icon}</span>
                    </span>
                    <span class="flex-1 block font-black uppercase tracking-tight text-xl leading-none">${item.label}</span>
                    ${item.badge ? `<span class="bg-secondary text-gray-900 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">${item.badge}</span>` : ''}
                </a>
            </li>`;
        }
        const base = `${largo ? 'col-span-2 ' : ''}rounded-3xl border p-4 ${active ? 'bg-primary/10 border-primary/30' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'}`;
        const head = `
            <span class="w-10 h-10 rounded-full ${active ? 'bg-primary text-white' : 'bg-primary/10 text-primary'} flex items-center justify-center mb-3">
                <span class="material-symbols-outlined text-xl" aria-hidden="true">${item.icon}</span>
            </span>
            <span class="block font-black uppercase tracking-tight text-lg leading-none ${active ? 'text-primary' : 'text-gray-900 dark:text-white'}">${item.label}</span>
            ${item.badge ? `<span class="mt-2 inline-flex bg-secondary text-gray-900 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">${item.badge}</span>` : ''}`;

        if (item.children) {
            return `
                <li class="col-span-2 ${base}">
                    <a href="${b}${item.href}" class="sheet-link block" ${active ? 'aria-current="page"' : ''}>${head}</a>
                    <div class="mt-3 flex flex-wrap gap-2">
                        ${item.children.map((c) => `<a href="${b}${c.href}" class="sheet-link inline-flex items-center gap-1 bg-background-light dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 px-3 py-2 rounded-full active:bg-primary active:text-white">${c.label}<span class="material-symbols-outlined text-base text-primary" aria-hidden="true">south_east</span></a>`).join('')}
                    </div>
                </li>`;
        }
        return `
            <li class="${base}">
                <a href="${b}${item.href}" class="sheet-link block" ${active ? 'aria-current="page"' : ''}>${head}</a>
            </li>`;
    }).join('');

    return `
        <div class="mx-auto w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600 mb-4" aria-hidden="true"></div>
        <div class="flex items-center justify-between mb-4">
            <p class="text-[11px] font-bold uppercase tracking-[0.25em] text-primary">Esplora IFB</p>
            <button id="mobile-sheet-close" type="button" aria-label="Chiudi" class="w-10 h-10 rounded-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-500 flex items-center justify-center">
                <span class="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
        </div>
        <ul class="grid grid-cols-2 gap-3">${tiles}</ul>
        <div class="mt-5 flex items-center justify-between">
            <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400">Seguici</p>
            <div class="flex items-center gap-2">${socialLinks()}</div>
        </div>`;
}

function renderNavbar() {
    const navbarPlaceholder = document.getElementById('navbar-placeholder');
    if (!navbarPlaceholder) return;

    const b = window.IFB_NAV_BASE || '';
    const page = currentPage();

    navbarPlaceholder.innerHTML = `
    <style>
        #ifb-nav .nav-inner { transition: padding .3s ease; }
        #ifb-nav.is-scrolled { box-shadow: 0 12px 30px -18px rgba(127,19,236,.45); }
        @media (min-width: 1024px) { #ifb-nav.is-scrolled .nav-inner { padding-top: .5rem; padding-bottom: .5rem; } }
        #nav-progress { transform-origin: left; transform: scaleX(0); }
        /* Finché il font delle icone non è caricato, nasconde il nome testuale (es. "sports_volleyball") */
        #navbar-placeholder .material-symbols-outlined { display: inline-block; width: 1em; overflow: hidden; white-space: nowrap; }

        /* Mobile: spazio per la tab bar in basso e banner cookie sopra di essa */
        @media (max-width: 1023.98px) {
            body { padding-bottom: calc(4.25rem + env(safe-area-inset-bottom)); }
            #cookie-banner { bottom: calc(4.25rem + env(safe-area-inset-bottom)); }
        }
        .mobile-chooser { transition: opacity .2s ease, transform .3s cubic-bezier(.32,.72,0,1); }
        .mobile-chooser.is-closed { opacity: 0; transform: translateY(12px) scale(.96); pointer-events: none; }
        .mobile-chooser li { transition: opacity .3s ease, transform .35s cubic-bezier(.32,.72,0,1); }
        .mobile-chooser li:nth-child(2) { transition-delay: .05s; }
        .mobile-chooser li:nth-child(3) { transition-delay: .1s; }
        .mobile-chooser.is-closed li { opacity: 0; transform: translateY(10px); }
        @media (prefers-reduced-motion: reduce) { .mobile-chooser, .mobile-chooser li { transition: none; } }
        #mobile-sheet { transition: transform .3s cubic-bezier(.32,.72,0,1); }
        #mobile-sheet-backdrop { transition: opacity .25s ease; }
        @media (prefers-reduced-motion: reduce) { #mobile-sheet, #mobile-sheet-backdrop { transition: none; } }
    </style>

    <!-- BARRA SUPERIORE -->
    <nav id="ifb-nav" class="max-lg:hidden fixed w-full z-50 top-0 start-0 border-b border-primary/10 bg-white/90 dark:bg-background-dark/90 backdrop-blur-md" aria-label="Navigazione principale">
        <!-- Griglia 1fr | auto | 1fr: le voci restano centrate qualunque sia la larghezza di logo e CTA -->
        <div class="nav-inner max-w-7xl mx-auto px-4 py-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4">

            <a class="group justify-self-start shrink-0 flex items-center justify-center w-[120px] h-10 bg-[#74297c] rounded-full shadow-md overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30" href="${b || './'}" aria-label="I Follow Beach Volley, home">
                <img src="${b}logo-trasparente-mini.webp" alt="Logo IFB" class="h-8 w-auto object-contain" />
            </a>

            <!-- Desktop: tutte le voci in orizzontale -->
            <div class="flex items-center gap-0.5 xl:gap-1 [&>a:first-child]:mr-1 [&>a:first-child]:after:content-[''] [&>a:first-child]:after:absolute [&>a:first-child]:after:-right-1 [&>a:first-child]:after:top-1/2 [&>a:first-child]:after:-translate-y-1/2 [&>a:first-child]:after:h-5 [&>a:first-child]:after:w-px [&>a:first-child]:after:bg-gray-200 dark:[&>a:first-child]:after:bg-gray-700">
                ${renderDesktopLinks(b, page)}
            </div>

            <div class="justify-self-end flex shrink-0 items-center gap-1">
            ${SHOW_LOGIN ? `<a href="${b}area/" title="Area riservata"
               class="inline-flex items-center gap-1 px-2 xl:px-3 py-2 rounded-full text-sm font-bold whitespace-nowrap text-gray-700 dark:text-gray-200 hover:text-primary hover:bg-primary/5 transition-all duration-200 ease-out">
                <span class="material-symbols-outlined text-xl" aria-hidden="true">account_circle</span>
                <span class="sr-only xl:not-sr-only">Accedi</span>
            </a>` : ''}
            <a href="${PROVA_GRATUITA_URL}" target="_blank" rel="noopener noreferrer" data-track="cta_prova_gratuita" data-track-pos="navbar"
               class="inline-flex shrink-0 items-center gap-1.5 bg-primary hover:bg-primary-dark text-white text-sm font-extrabold pl-4 pr-5 py-2.5 rounded-full shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all duration-200 ease-out hover:-translate-y-0.5">
                <span class="material-symbols-outlined text-lg" aria-hidden="true">sports_volleyball</span>
                Prova gratuita
            </a>
            </div>
        </div>

        <!-- Barra di avanzamento della lettura -->
        <div class="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden" aria-hidden="true">
            <div id="nav-progress" class="h-full bg-gradient-to-r from-secondary via-primary to-secondary"></div>
        </div>
    </nav>

    <!-- MOBILE: TAB BAR IN BASSO -->
    <nav class="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white dark:bg-background-dark border-t border-gray-200 dark:border-gray-800 pb-[env(safe-area-inset-bottom)]" aria-label="Navigazione rapida">
        <ul class="grid grid-cols-5 items-end h-[4.25rem] px-1">
            ${renderMobileTabs(b, page)}
        </ul>
    </nav>

    <!-- MOBILE: SCELTE RAPIDE "CORSI" ED "EVENTI" -->
    ${renderMobileChooser(b, page)}

    <!-- MOBILE: FOGLIO "ALTRO" (contenuto creato al primo tocco) -->
    <div id="mobile-sheet-backdrop" class="lg:hidden fixed inset-0 z-[60] bg-gray-900/50 opacity-0 pointer-events-none"></div>
    <div id="mobile-sheet" role="dialog" aria-modal="true" aria-label="Altre pagine" inert
         class="lg:hidden fixed inset-x-0 bottom-0 z-[70] max-h-[85svh] overflow-y-auto bg-background-light dark:bg-slate-950 rounded-t-[2rem] px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl translate-y-full"></div>`;

    // Scroll (solo desktop, dove la barra è visibile): navbar compatta + barra di avanzamento
    const nav = document.getElementById('ifb-nav');
    const progress = document.getElementById('nav-progress');
    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const y = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            nav.classList.toggle('is-scrolled', y > 12);
            progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
            ticking = false;
        });
    }
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    function syncScrollListener() {
        if (desktopMq.matches) {
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        } else {
            window.removeEventListener('scroll', onScroll);
        }
    }
    desktopMq.addEventListener('change', syncScrollListener);
    syncScrollListener();

    // Scelte rapide "Corsi" ed "Eventi" (solo mobile): una sola aperta alla volta
    const chooserBtns = [...document.querySelectorAll('[data-chooser]')];
    const chooserBackdrop = document.getElementById('mobile-chooser-backdrop');
    let chooserAperto = null;
    function setChooser(i) {   // i = indice della voce da aprire, null = chiudi tutto
        chooserAperto = i;
        chooserBtns.forEach((btn) => {
            const open = btn.dataset.chooser === i;
            const el = document.getElementById(`mobile-chooser-${btn.dataset.chooser}`);
            el.classList.toggle('is-closed', !open);
            el.toggleAttribute('inert', !open);
            btn.setAttribute('aria-expanded', String(open));
        });
        if (chooserBackdrop) chooserBackdrop.classList.toggle('hidden', i == null);
    }
    if (chooserBtns.length) {
        chooserBtns.forEach((btn) => btn.addEventListener('click', () => setChooser(chooserAperto === btn.dataset.chooser ? null : btn.dataset.chooser)));
        chooserBackdrop.addEventListener('click', () => setChooser(null));
        document.querySelectorAll('.chooser-link').forEach((a) => a.addEventListener('click', () => setChooser(null)));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && chooserAperto != null) {
                const btn = chooserBtns.find((x) => x.dataset.chooser === chooserAperto);
                setChooser(null);
                btn?.focus();
            }
        });
        window.addEventListener('scroll', () => { if (chooserAperto != null) setChooser(null); }, { passive: true });
        desktopMq.addEventListener('change', (e) => { if (e.matches) setChooser(null); });
    }

    // Foglio "Altro" (solo mobile)
    const moreBtn = document.getElementById('mobile-more-btn');
    const sheet = document.getElementById('mobile-sheet');
    const backdrop = document.getElementById('mobile-sheet-backdrop');
    if (!moreBtn || !sheet || !backdrop) return;

    function openSheet() {
        setChooser(null);
        if (!sheet.childElementCount) {
            sheet.innerHTML = renderMobileSheet(b, page);
            sheet.querySelectorAll('.sheet-link').forEach((a) => a.addEventListener('click', closeSheet));
            document.getElementById('mobile-sheet-close').addEventListener('click', closeSheet);
        }
        sheet.removeAttribute('inert');
        sheet.classList.remove('translate-y-full');
        backdrop.classList.remove('opacity-0', 'pointer-events-none');
        moreBtn.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
    }

    function closeSheet() {
        sheet.classList.add('translate-y-full');
        sheet.setAttribute('inert', '');
        backdrop.classList.add('opacity-0', 'pointer-events-none');
        moreBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    }

    moreBtn.addEventListener('click', () => {
        if (sheet.classList.contains('translate-y-full')) openSheet();
        else closeSheet();
    });
    backdrop.addEventListener('click', closeSheet);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !sheet.classList.contains('translate-y-full')) {
            closeSheet();
            moreBtn.focus();
        }
    });
    // Se si ruota/allarga lo schermo fino al desktop, il foglio si chiude
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) closeSheet(); });
}

renderNavbar();
