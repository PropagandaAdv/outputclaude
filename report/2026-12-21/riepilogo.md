# QA siti – 2026-12-21: NON ESEGUITO

Nessun sito è stato controllato. Il proxy di rete dell'ambiente cloud (policy di rete di questa routine) risponde HTTP 403 "connect_rejected" a tutti gli host esterni testati:

- docs.google.com (download del Google Sheet) → bloccato
- bortesicalzature.it, nicfruit.it, baschieri.com (test di raggiungibilità) → bloccati

Non ho aggirato il blocco. Anche l'elenco di riserva non è controllabile da questo ambiente.

## Come sistemare
Nelle impostazioni dell'ambiente della routine "Verifica siti" impostare la policy di rete su accesso completo (oppure consentire docs.google.com e i domini dei clienti, inclusi i *.propagandaadv.com). Poi rilanciare la routine.

Nota: se dopo lo sblocco il foglio restituisce una pagina di login, va condiviso come "Chiunque abbia il link – Visualizzatore".

## Controlli non eseguiti
Tutti (sezioni 1–6), per il motivo sopra. Lo script qa.mjs non è stato creato perché non testabile senza rete.
