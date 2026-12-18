-- Divise (divise.html): numero progressivo delle richieste d'ordine, es. ORD_26_001.
-- Da eseguire una volta in Supabase → SQL Editor (progetto gwqtkuwfipgvegeipygh). Si può rieseguire senza danni.
--
-- Come funziona:
--  - quando qualcuno invia la richiesta, la pagina chiama nuovo_ordine_divise() con la chiave pubblica (anon);
--  - la funzione salva la richiesta e restituisce il codice: ORD_ + ultime due cifre dell'anno + _ + numero a 3 cifre;
--  - il numero riparte da 001 ogni anno (anno di Roma) e non si ripete mai: due richieste nello stesso istante
--    ricevono numeri diversi;
--  - la pagina poi apre WhatsApp verso Mulan con il codice e l'elenco dei capi;
--  - la tabella non è leggibile né modificabile con la chiave pubblica (RLS attiva, nessuna regola per anon):
--    le richieste si vedono in Supabase → Table Editor → divise_ordini.
--  - Per far ripartire la numerazione dell'anno, cancella le righe di quell'anno (attenzione: i codici si ripeteranno).

create table if not exists public.divise_ordini (
    id        bigint generated always as identity primary key,
    creato    timestamptz not null default now(),
    anno      smallint not null,
    numero    int not null,
    codice    text not null unique,
    articoli  jsonb not null,
    totale    numeric(8, 2),
    unique (anno, numero)
);

alter table public.divise_ordini enable row level security;
revoke all on public.divise_ordini from anon, authenticated;

create or replace function public.nuovo_ordine_divise(
    p_articoli jsonb,
    p_totale   numeric default null
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
    v_anno   smallint := extract(year from (now() at time zone 'Europe/Rome'))::smallint;
    v_numero int;
    v_codice text;
begin
    if p_articoli is null or jsonb_typeof(p_articoli) <> 'array'
       or jsonb_array_length(p_articoli) = 0 or jsonb_array_length(p_articoli) > 40 then
        raise exception 'La richiesta è vuota: aggiungi almeno un capo.';
    end if;
    if p_totale is not null and (p_totale < 0 or p_totale > 10000) then
        raise exception 'Il totale della richiesta non è valido.';
    end if;

    -- Freno agli invii a raffica (es. un bot): al massimo 30 richieste in 10 minuti da tutto il sito
    if (select count(*) from divise_ordini where creato > now() - interval '10 minutes') >= 30 then
        raise exception 'Troppe richieste in questo momento. Riprova tra qualche minuto o scrivi a Mulan su WhatsApp.';
    end if;

    -- Un invio alla volta: così due richieste contemporanee non prendono lo stesso numero
    perform pg_advisory_xact_lock(hashtext('divise_ordini'));

    select coalesce(max(numero), 0) + 1 into v_numero from divise_ordini where anno = v_anno;
    v_codice := 'ORD_' || lpad((v_anno % 100)::text, 2, '0') || '_' || lpad(v_numero::text, 3, '0');

    insert into divise_ordini (anno, numero, codice, articoli, totale)
    values (v_anno, v_numero, v_codice, p_articoli, p_totale);

    return v_codice;
end;
$$;

revoke all on function public.nuovo_ordine_divise(jsonb, numeric) from public;
grant execute on function public.nuovo_ordine_divise(jsonb, numeric) to anon, authenticated;
