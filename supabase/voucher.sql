-- Voucher regalo per un personal con un coach IFB o con James (personal.html, sezione "Regala un personal").
-- Da eseguire una volta in Supabase → SQL Editor (progetto gwqtkuwfipgvegeipygh). Si può rieseguire senza danni.
--
-- Come funziona:
--  - la pagina chiama crea_voucher() con la chiave pubblica (anon): la funzione controlla i dati, calcola il valore,
--    genera il codice e salva il voucher come 'da_attivare' (sul sito non si paga nulla);
--  - gli organizzatori (tabella tornei_organizzatori, gli stessi di gestione-tornei.html) lo gestiscono da
--    gestione-voucher.html: pagato → 'attivo', data, ora e sede di ogni sessione, dopo l'allenamento 'usato';
--  - la tabella non è leggibile con la chiave pubblica; gli organizzatori la leggono ma la modificano solo
--    con gestisci_voucher() e voucher_inviato(), che controllano i dati;
--  - l'email con il voucher la manda la Edge Function voucher-regalo, chiamata da un Database Webhook
--    (vedi supabase/functions/voucher-regalo/README.md).

create table if not exists public.personal_voucher (
    id          uuid primary key default gen_random_uuid(),
    creato      timestamptz not null default now(),
    codice      text not null unique,
    sessioni    smallint not null,
    minuti      smallint not null,
    atleti      smallint not null,
    valore      integer not null,      -- euro, in tutto
    per         text not null,         -- a chi è regalato
    da          text,                  -- firma sul voucher
    dedica      text,
    nome        text not null,         -- chi lo regala e paga
    email       text not null,
    telefono    text not null,
    stato       text not null default 'da_attivare' check (stato in ('da_attivare', 'attivo', 'usato', 'annullato'))
);

-- Allenatore scelto (aggiunto dopo: i voucher già creati sono tutti con James)
alter table public.personal_voucher add column if not exists coach      text not null default 'james';
alter table public.personal_voucher add column if not exists coach_nome text not null default 'James Martins';

-- Appuntamenti: uno per sessione, in ordine. { "data": "AAAA-MM-GG", "ora": "HH:MM", "sede": "Pero" o null },
-- oppure null per una sessione ancora da fissare. "inviato" è quando è partita l'email con questi appuntamenti.
alter table public.personal_voucher add column if not exists appuntamenti jsonb not null default '[]'::jsonb;
alter table public.personal_voucher add column if not exists inviato timestamptz;

create index if not exists personal_voucher_email_idx on public.personal_voucher (email, creato);

alter table public.personal_voucher enable row level security;
revoke all on public.personal_voucher from anon, authenticated;

-- Versione precedente, senza allenatore
drop function if exists public.crea_voucher(int, int, text, text, text, text, text, text, boolean);

create or replace function public.crea_voucher(
    p_sessioni  int,
    p_atleti    int,
    p_per       text,
    p_nome      text,
    p_email     text,
    p_telefono  text,
    p_da        text default null,
    p_dedica    text default null,
    p_privacy   boolean default false,
    p_coach     text default 'james'
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    c_lettere constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   -- senza 0/O, 1/I/L
    v_coach   text;
    v_prezzo  int;
    v_valore  int;
    v_minuti  int;
    v_codice  text;
begin
    if not coalesce(p_privacy, false) then
        raise exception 'Per creare il voucher devi accettare l''informativa privacy.' using errcode = 'P0001';
    end if;

    p_per      := btrim(regexp_replace(coalesce(p_per, ''), '\s+', ' ', 'g'));
    p_da       := nullif(btrim(regexp_replace(coalesce(p_da, ''), '\s+', ' ', 'g')), '');
    p_dedica   := nullif(btrim(regexp_replace(coalesce(p_dedica, ''), '\s+', ' ', 'g')), '');
    p_nome     := btrim(coalesce(p_nome, ''));
    p_email    := lower(btrim(coalesce(p_email, '')));
    p_telefono := btrim(coalesce(p_telefono, ''));

    if length(p_per) < 1 or length(p_per) > 24 then
        raise exception 'Scrivi per chi è il regalo (massimo 24 caratteri).' using errcode = 'P0001';
    end if;
    if length(p_da) > 24 then
        raise exception 'La firma può essere lunga al massimo 24 caratteri.' using errcode = 'P0001';
    end if;
    if length(p_dedica) > 80 then
        raise exception 'La dedica può essere lunga al massimo 80 caratteri.' using errcode = 'P0001';
    end if;
    if length(p_nome) < 2 or length(p_nome) > 80 then
        raise exception 'Scrivi il tuo nome e cognome.' using errcode = 'P0001';
    end if;
    if length(p_email) > 200 or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
        raise exception 'Controlla l''indirizzo email.' using errcode = 'P0001';
    end if;
    if length(p_telefono) > 25 or regexp_replace(p_telefono, '[^0-9]', '', 'g') !~ '^[0-9]{6,15}$' then
        raise exception 'Controlla il numero di telefono.' using errcode = 'P0001';
    end if;

    -- Stessi valori di personal-data.js: allenatori, regalo (sessioni), durata e prezzi (a persona) di ifb e james
    v_coach := case p_coach
        when 'james' then 'James Martins'
        when 'arcaini' then 'Sofia Arcaini'
        when 'latini' then 'Giovanni Latini'
        when 'ceccoli' then 'Edgardo Ceccoli'
        when 'lucca' then 'Davide Lucca'
        when 'verrigni' then 'Stefania Verrigni'
        when 'passi' then 'Nicolò Passi'
        when 'zangrandi' then 'Davide Zangrandi'
        when 'bernini' then 'Mirko Bernini'
        when 'cappadonna' then 'Antonino Cappadonna'
        when 'mannino' then 'Yari Mannino'
        when 'pesce' then 'Alessandro Pesce'
    end;
    if v_coach is null then
        raise exception 'Scegli l''allenatore.' using errcode = 'P0001';
    end if;
    if p_sessioni is null or p_sessioni not in (1, 2, 3) then
        raise exception 'Scegli la durata.' using errcode = 'P0001';
    end if;
    if p_coach = 'james' then
        v_prezzo := case p_atleti when 1 then 130 when 2 then 75 when 3 then 55 when 4 then 45 when 6 then 30 end;
        v_minuti := 90 * p_sessioni;
    else
        v_prezzo := case p_atleti when 1 then 80 when 2 then 50 when 3 then 35 when 4 then 30 when 6 then 20 end;
        v_minuti := 60 * p_sessioni;
    end if;
    if v_prezzo is null then
        raise exception 'Scegli per quanti atleti è il personal.' using errcode = 'P0001';
    end if;
    v_valore := v_prezzo * p_atleti * p_sessioni;

    -- Limiti contro invii ripetuti e spam
    if (select count(*) from personal_voucher where email = p_email and creato > now() - interval '1 day') >= 5 then
        raise exception 'Hai già creato diversi voucher oggi: ti ricontattiamo al più presto.' using errcode = 'P0001';
    end if;
    if (select count(*) from personal_voucher where creato > now() - interval '1 hour') >= 30 then
        raise exception 'Stiamo ricevendo molte richieste: riprova tra poco o scrivici su WhatsApp.' using errcode = 'P0001';
    end if;

    loop
        select case when p_coach = 'james' then 'JM-' else 'IFB-' end || string_agg(substr(c_lettere, 1 + floor(random() * length(c_lettere))::int, 1), '')
          into v_codice from generate_series(1, 6);
        exit when not exists (select 1 from personal_voucher where codice = v_codice);
    end loop;

    insert into personal_voucher (codice, sessioni, minuti, atleti, valore, per, da, dedica, nome, email, telefono, coach, coach_nome)
    values (v_codice, p_sessioni, v_minuti, p_atleti, v_valore, p_per, p_da, p_dedica, p_nome, p_email, p_telefono, p_coach, v_coach);

    return jsonb_build_object('codice', v_codice, 'valore', v_valore, 'minuti', v_minuti);
end;
$$;

revoke all on function public.crea_voucher(int, int, text, text, text, text, text, text, boolean, text) from public;
grant execute on function public.crea_voucher(int, int, text, text, text, text, text, text, boolean, text) to anon, authenticated;

-- ─── Gestione (gestione-voucher.html) ───────────────────────────────────────

create or replace function public.voucher_organizzatore() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from tornei_organizzatori where user_id = auth.uid()) $$;

revoke all on function public.voucher_organizzatore() from public, anon;
grant execute on function public.voucher_organizzatore() to authenticated;

grant select on public.personal_voucher to authenticated;
drop policy if exists "Gli organizzatori leggono i voucher" on public.personal_voucher;
create policy "Gli organizzatori leggono i voucher" on public.personal_voucher
    for select to authenticated using ((select public.voucher_organizzatore()));

-- Cambia stato e/o appuntamenti; quello che non si passa (null) resta com'è
create or replace function public.gestisci_voucher(
    p_id            uuid,
    p_stato         text default null,
    p_appuntamenti  jsonb default null
) returns public.personal_voucher
language plpgsql
security definer
set search_path = public
as $$
declare
    v      personal_voucher;
    a      jsonb;
    v_app  jsonb := '[]'::jsonb;
    v_data text;
    v_ora  text;
    v_sede text;
begin
    if not voucher_organizzatore() then
        raise exception 'Questo account non può gestire i voucher.' using errcode = 'P0001';
    end if;
    select * into v from personal_voucher where id = p_id for update;
    if not found then
        raise exception 'Voucher non trovato.' using errcode = 'P0001';
    end if;

    if p_stato is not null then
        if p_stato not in ('da_attivare', 'attivo', 'usato', 'annullato') then
            raise exception 'Stato non valido.' using errcode = 'P0001';
        end if;
        v.stato := p_stato;
    end if;

    if p_appuntamenti is not null then
        if v.stato <> 'attivo' then
            raise exception 'Per fissare un appuntamento il voucher deve essere pagato e attivo.' using errcode = 'P0001';
        end if;
        if jsonb_typeof(p_appuntamenti) <> 'array' or jsonb_array_length(p_appuntamenti) <> v.sessioni then
            raise exception 'Gli appuntamenti non corrispondono alle sessioni del voucher.' using errcode = 'P0001';
        end if;
        for a in select value from jsonb_array_elements(p_appuntamenti) with ordinality order by ordinality loop
            if jsonb_typeof(a) = 'null' then
                v_app := v_app || 'null'::jsonb;
                continue;
            end if;
            v_data := coalesce(a->>'data', '');
            v_ora  := coalesce(a->>'ora', '');
            v_sede := nullif(a->>'sede', '');
            if v_data !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' or v_ora !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
                raise exception 'Inserisci sia la data sia l''ora.' using errcode = 'P0001';
            end if;
            begin
                perform v_data::date;
            exception when others then
                raise exception 'La data non esiste.' using errcode = 'P0001';
            end;
            -- Stesse sedi di personal-data.js
            if v_sede is not null and v_sede not in ('Basiglio', 'Pero', 'Corsico') then
                raise exception 'Scegli una sede dall''elenco.' using errcode = 'P0001';
            end if;
            v_app := v_app || jsonb_build_array(jsonb_build_object('data', v_data, 'ora', v_ora, 'sede', v_sede));
        end loop;
        -- Appuntamenti cambiati: l'email già partita non vale più
        if v_app is distinct from v.appuntamenti then
            v.inviato := null;
        end if;
        v.appuntamenti := v_app;
    end if;

    update personal_voucher set stato = v.stato, appuntamenti = v.appuntamenti, inviato = v.inviato where id = p_id;
    return v;
end;
$$;

revoke all on function public.gestisci_voucher(uuid, text, jsonb) from public, anon;
grant execute on function public.gestisci_voucher(uuid, text, jsonb) to authenticated;

-- La chiama la Edge Function dopo aver spedito l'email con gli appuntamenti
create or replace function public.voucher_inviato(p_id uuid) returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare v_quando timestamptz;
begin
    if not voucher_organizzatore() then
        raise exception 'Questo account non può gestire i voucher.' using errcode = 'P0001';
    end if;
    update personal_voucher set inviato = now() where id = p_id returning inviato into v_quando;
    return v_quando;
end;
$$;

revoke all on function public.voucher_inviato(uuid) from public, anon;
grant execute on function public.voucher_inviato(uuid) to authenticated;

-- Accesso per ifollowbv@gmail.com. L'account va creato prima in Authentication → Users: se non c'è ancora,
-- qui non succede nulla e basta rieseguire il file dopo averlo creato.
insert into public.tornei_organizzatori (user_id, nome)
select u.id, 'IFB' from auth.users u
where lower(u.email) = 'ifollowbv@gmail.com'
  and not exists (select 1 from public.tornei_organizzatori o where o.user_id = u.id);

notify pgrst, 'reload schema';

-- Risultato mostrato alla fine: dice se ifollowbv@gmail.com può entrare
select case when exists (
    select 1 from public.tornei_organizzatori o join auth.users u on u.id = o.user_id where lower(u.email) = 'ifollowbv@gmail.com'
) then 'Tutto pronto: ifollowbv@gmail.com ha accesso'
  else 'Voucher pronti, ma manca l''account ifollowbv@gmail.com: crealo in Authentication → Users e riesegui questo file' end as esito;
