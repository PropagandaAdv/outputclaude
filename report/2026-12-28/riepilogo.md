# QA siti – 2026-12-28: NON ESEGUITO

Nessun sito è stato controllato. Il proxy dell'ambiente cloud risponde 403 (host non consentito dalle impostazioni di rete) a docs.google.com e a tutti i 22 siti. Non significa che i siti siano giù. Il blocco non è stato aggirato. Stesso esito nei run del 30/11 e del 21/12.

L'elenco è stato letto dal connettore Google Drive: coincide con quello di riserva (22 siti).

## Come sistemare
Nell'ambiente cloud della routine "Verifica siti" impostare l'accesso di rete completo, oppure consentire docs.google.com, i domini dei clienti (con e senza www) e *.propagandaadv.com. Con un elenco di domini consentiti, i link esterni risulterebbero comunque bloccati: serve l'accesso completo per controllarli.
Documentazione: https://code.claude.com/docs/en/claude-code-on-the-web

## Script
`qa.mjs` è pronto (`npm i && node qa.mjs`). Provato solo su un sito locale di prova: SSL, redirect, www e sitemap con contenuto non sono ancora stati verificati su un sito vero. Dietro il proxy di questo ambiente cloud SSL (inclusa la scadenza) e redirect http→https non sono misurabili: lo script li elenca tra i non eseguiti. Per averli va eseguito da una macchina con accesso diretto.

## Controlli non eseguiti
Tutti (sezioni 1–6) su tutti i siti, per il blocco di rete.
