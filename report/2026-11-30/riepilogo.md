# QA siti – 2026-11-30

## Stato: NON ESEGUITO (0 siti controllati)

Il proxy di uscita dell'ambiente cloud blocca (HTTP 403 `connect_rejected`) tutti i domini esterni necessari:

- `docs.google.com` (Google Sheet con l'elenco siti) → download CSV impossibile
- `nicfruit.it`, `baschieri.com`, `cemis-sistemi.propagandaadv.com` (test di raggiungibilità sull'elenco di riserva) → bloccati

Di conseguenza nessun controllo (raggiungibilità, SSL, rendering, crawl, SEO, moduli, conformità) è stato eseguito e `qa.mjs` non è stato creato/validato. Nessun dato inventato.

## Azioni richieste
1. Nelle impostazioni dell'ambiente cloud della routine impostare la rete su "Accesso completo" (oppure aggiungere in allowlist `docs.google.com` e i domini dei siti cliente, inclusi `*.propagandaadv.com`).
2. Verificare che il foglio sia condiviso come "Chiunque abbia il link – Visualizzatore".
3. Rilanciare la routine.

## Controlli non eseguiti
Tutti (1–6), motivo: egress di rete bloccato dal proxy.
