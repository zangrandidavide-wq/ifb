-- Voucher regalo "Personal con James" (personal.html, sezione "Regala un personal con James").
-- Da eseguire una volta in Supabase → SQL Editor (progetto gwqtkuwfipgvegeipygh). Si può rieseguire senza danni.
--
-- Come funziona:
--  - la pagina chiama crea_voucher() con la chiave pubblica (anon): la funzione controlla i dati, calcola il valore,
--    genera il codice e salva il voucher come 'da_attivare' (sul sito non si paga nulla);
--  - quando IFB riceve il pagamento, in Table Editor si cambia lo stato in 'attivo'; dopo l'allenamento in 'usato';
--  - la tabella non è leggibile né modificabile con la chiave pubblica (RLS attiva, nessuna regola per anon);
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

create index if not exists personal_voucher_email_idx on public.personal_voucher (email, creato);

alter table public.personal_voucher enable row level security;
revoke all on public.personal_voucher from anon, authenticated;

create or replace function public.crea_voucher(
    p_sessioni  int,
    p_atleti    int,
    p_per       text,
    p_nome      text,
    p_email     text,
    p_telefono  text,
    p_da        text default null,
    p_dedica    text default null,
    p_privacy   boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    c_lettere constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   -- senza 0/O, 1/I/L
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

    -- Stessi valori di personal-data.js: james.regalo (sessioni), james.durata (90) e james.prezzi (a persona)
    if p_sessioni is null or p_sessioni not in (1, 2, 3) then
        raise exception 'Scegli la durata.' using errcode = 'P0001';
    end if;
    v_prezzo := case p_atleti when 1 then 130 when 2 then 75 when 3 then 55 when 4 then 45 when 6 then 30 end;
    if v_prezzo is null then
        raise exception 'Scegli per quanti atleti è il personal.' using errcode = 'P0001';
    end if;
    v_valore := v_prezzo * p_atleti * p_sessioni;
    v_minuti := 90 * p_sessioni;

    -- Limiti contro invii ripetuti e spam
    if (select count(*) from personal_voucher where email = p_email and creato > now() - interval '1 day') >= 5 then
        raise exception 'Hai già creato diversi voucher oggi: ti ricontattiamo al più presto.' using errcode = 'P0001';
    end if;
    if (select count(*) from personal_voucher where creato > now() - interval '1 hour') >= 30 then
        raise exception 'Stiamo ricevendo molte richieste: riprova tra poco o scrivici su WhatsApp.' using errcode = 'P0001';
    end if;

    loop
        select 'JM-' || string_agg(substr(c_lettere, 1 + floor(random() * length(c_lettere))::int, 1), '')
          into v_codice from generate_series(1, 6);
        exit when not exists (select 1 from personal_voucher where codice = v_codice);
    end loop;

    insert into personal_voucher (codice, sessioni, minuti, atleti, valore, per, da, dedica, nome, email, telefono)
    values (v_codice, p_sessioni, v_minuti, p_atleti, v_valore, p_per, p_da, p_dedica, p_nome, p_email, p_telefono);

    return jsonb_build_object('codice', v_codice, 'valore', v_valore, 'minuti', v_minuti);
end;
$$;

revoke all on function public.crea_voucher(int, int, text, text, text, text, text, text, boolean) from public;
grant execute on function public.crea_voucher(int, int, text, text, text, text, text, text, boolean) to anon, authenticated;
