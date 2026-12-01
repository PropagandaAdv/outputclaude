# Piano operativo – sviluppo nuovo sito CEMIS

_Documento interno (non per il cliente). Data audit: 1 dicembre 2026. Sito analizzato: `cemis-sistemi.propagandaadv.com`. **Nessuna modifica eseguita sul sito.**_

## 0. Come è stato fatto l'audit (e cosa non ho potuto vedere)

- **Il connettore MCP WordPress agganciato a questa sessione punta a `staging.propagandaadv.com` («Propaganda Adv»), non a CEMIS**, e il connettore `Royal_Mcp` non si è collegato (errore 502). Non ho usato il primo per non toccare il sito sbagliato. Ho quindi lavorato solo con **richieste GET pubbliche** al sito CEMIS (HTML delle pagine, CSS pubblici di Elementor, REST API pubblica, screenshot Playwright 1440 px e 390 px). Nessun login, nessun invio di form, nessun file scritto sul sito. Nessuna credenziale usata né salvata.
- **Non accessibili senza autenticazione** (401): elenco menu/template via API, dati Elementor (JSON), elenco plugin, impostazioni. Quindi: outline Elementor ricostruito dall'HTML renderizzato e dai CSS, lista plugin dedotta dagli asset caricati. Se vuoi un audit completo, ricollega il connettore al sito CEMIS e rilancio solo la parte mancante.
- **La Home sullo staging ha il CSS non generato** (`post-13.css` restituisce una pagina 404): negli screenshot appare «sfasciata» (card impilate, loghi enormi, titolo tagliato). Non so se il problema è dello staging o solo della cache: i punti Home (4, 10, 11, 12, 21) sono stimati su HTML e struttura, non sul layout reale.
- **SITO_VECCHIO non era compilato**. Ho dedotto `cemis-sistemi.it` dall'e-mail nel footer; risponde 200 ed è un WordPress con BeTheme (17 pagine). L'ho usato solo per la mappa dei 301. Verifica che sia quello giusto.
- **TARIFFA_ORARIA vuota** → il piano riporta solo ore. Nel foglio `stima.xlsx` c'è la cella `Riepilogo!B3`: inserendo la tariffa gli importi si calcolano da soli.

## 1. Sintesi

Perimetro verificato sul file: **23 attività** dello Sviluppatore (18 solo + 5 condivise), 7 attività fuori perimetro. Ore base dell'Excel: **56–96 h** (somma dei livelli di complessità). Ore stimate dopo l'audit: **78–125,5 h** per le sole attività di sviluppo (62,5–100 h) più **15,5–25,5 h** di inserimento contenuti condizionato all'arrivo dei testi.

| | Ore min | Ore max |
|---|---:|---:|
| Sviluppo (23 attività, escl. inserimento contenuti) | 62,5 | 100 |
| Inserimento contenuti (quando arrivano i testi) | 15,5 | 25,5 |
| **Totale core, senza margine** | **78** | **125,5** |
| **Totale core, con margine imprevisti 15%** | **89,7** | **144,3** |
| Voci trasversali/extra opzionali (T1–T5 + System Creator) | 20 | 30,5 |
| Totale core + opzionali, senza margine | 98 | 156 |
| Totale core + opzionali, con margine 15% | 112,7 | 179,4 |
| Importo | _tariffa non indicata: solo ore_ | |

### Per fase (core, senza margine / con margine 15%)

| Fase | Min | Max | Min +15% | Max +15% |
|---|---:|---:|---:|---:|
| 1. Interventi globali | 8 | 13 | 9,2 | 14,9 |
| 2. Servizi e Settori | 40,5 | 64 | 46,6 | 73,6 |
| 3. Homepage | 4,5 | 8 | 5,2 | 9,2 |
| 4. Galleria e Referenze | 13 | 20 | 14,9 | 23 |
| 5. Pagine secondarie (Chi siamo, Abilitazioni, Ricerca personale) | 12 | 20,5 | 13,8 | 23,6 |

### Per priorità Excel (core, senza margine / con margine 15%)

| Priorità | Min | Max | Min +15% | Max +15% |
|---|---:|---:|---:|---:|
| Alta | 48 | 76 | 55,2 | 87,4 |
| Media | 18 | 29 | 20,7 | 33,3 |
| Bassa | 12 | 20,5 | 13,8 | 23,6 |

**Offerta a step suggerita**: *Step 1 – Alta* (fasi 1 e 2: fondamenta, Servizi, Settori, RAL, Home settori) è il blocco che regge tutto il resto e vale **48–76 h** (55,2–87,4 con margine); *Step 2 – Media* (Home, Galleria, Referenze) **18–29 h**; *Step 3 – Bassa* (Chi siamo, Abilitazioni, intro Ricerca) **12–20,5 h**. Nota: le fasi non coincidono con le priorità (il punto 9 «Voce Homepage nel menu» è Media ma sta nella fase 1; la Home «settori» Alta è nella fase 2), quindi per proporre step al cliente usa la tabella per priorità, per pianificare usa quella per fase.

### Dove ho cambiato le ore rispetto all'Excel

| Att. | Complessità Excel | Ore base | Ore stimate | Perché |
|---|---|---:|---:|---|
| 3 | Molto basso | 0,5–1 | 3–5 | Il rosso è globale (bene) ma il font ha ~113 dichiarazioni locali; 64/65 bottoni rossi; QA su 9 pagine. |
| 2 | Molto basso | 0,5–1 | 2–3 | Il footer è praticamente da rifare (solo contatti oggi) e mancano le pagine Privacy/Cookie. |
| 5 | Alto | 6–10 | 13,5–20,5 | Comprende il template condiviso, 6 pagine, sottomenu (e i contenuti a parte). |
| 14 | Alto | 6–10 | 9–13 | 64 casi da migrare in CPT + filtro; non 5. |
| 22 | Medio | 3–5 | 4–6,5 | ~35 partner: la griglia loghi richiede preparazione di ogni logo. |
| 13 | Alto | 6–10 | 4–7 | Più semplice: 1 widget gallery, 22 immagini; ma le miniature sono 300×225. |
| 4 | Medio | 3–5 | 2–4 | La sezione esiste già: si riusa. |
| 8 | Medio | 3–5 | 4,5–8 | Template già pronto dai Settori. |
| 11 | Basso | 1–2 | 0,5–1 | Nella stessa sezione del punto 4. |
| 23 | Basso | 1–2 | 0,5–1 | Solo inserimento del testo. |
| 7 | Basso | 1–2 | 1–1,5 | 2 sole posizioni. |
| 1 | Basso | 1–2 | 1,5–2,5 | Test menu mobile/ancore. |
| 20 | Medio | 3–5 | 3–4,5 | 9+4 card. |
| 19 | Medio | 3–5 | 2,5–4 | 6 card omogenee. |

Le altre attività (6, 9, 10, 12, 15, 16, 17, 18, 21) restano sulle ore base o con scostamento minimo, motivato nel foglio `Stima` di `stima.xlsx`.

## 2. Cosa ho trovato sullo staging

| Voce | Evidenza |
|---|---|
| WordPress | 7.1.5 (meta generator) |
| Tema | **Hello Elementor** (tema padre; nessun tema child rilevato) |
| Builder | **Elementor 4.4.2** + **Elementor Pro** + Happy Elementor Addons; Kit #5; Theme Builder: header #256, footer #406, popup menu mobile #278 |
| Plugin SEO | **nessuno** (no meta description, no `wp-sitemap.xml`, `sitemap.xml` risponde 301) |
| Gallery/filtri/redirect | Nessun plugin dedicato: gallery = widget Elementor; **nessun plugin di redirect** rilevato |
| Hosting | one.com (plugin onecom, media su `usercontent.one`) |
| Pagine | 9 pubblicate: Homepage, Chi siamo, Servizi, Certificazioni, Referenze, Settori di competenza, Galleria, Ricerca Personale, Contatti (1 articolo, 144 media). Nessuna pagina Privacy/Cookie |
| Menu | Homepage · Chi siamo · Servizi · Certificazioni · Referenze · Settori · Galleria · Ricerca Personale + bottone Contattaci; non sticky |
| Kit globale | primary #0D296D, secondary #FFFFFF, text #000000, **accent #E31E24**, #F4F4F4, #111B4F. Font: titoli **Playfair Display** (grazie), testo IBM Plex Sans Condensed (bastoni). Bottoni 20 px maiuscolo, raggio 999 px |
| Uso del rosso | 64 bottoni su 65 sono rossi (Home 18/19). Il rosso è richiamato via variabile globale; solo **4 regole con #E31E24 fisso** (tutte in Referenze #227). Home non verificabile |
| Uso del font | Playfair Display come nome fisso in **~113** dichiarazioni CSS di pagina (Referenze 70) |
| Struttura SEO | tutte le sottopagine hanno **2 H1** (titolo banner + «Contattaci») |
| Referenze (#227) | **64 casi** (62 titoli distinti), 5 gruppi, 16 carousel annidati; nessun CPT/tassonomia; 61 immagini, 13,5 MB totali (mediana 94 KB, max 1,1 MB) |
| Galleria (#756) | 1 widget image-gallery, **22 immagini** 300×225 / 225×300, 0,56 MB totali, nomi «oppo_0/oppo_32» |
| Ricerca personale (#251) | 2 blocchi posizione identici costruiti a mano + form con upload CV; nessun CPT/ACF |
| Home | video hero (mp4 + poster generato con AI), 4 contatori, partner con link esterni, 4 card settori con icone vuote, testimonial-carousel + video sovrapposto |
| Vecchio sito `cemis-sistemi.it` | WordPress + BeTheme, 17 pagine: servizi-offerti, rivelazione-incendi, rivelazione-e-allarme-incendi-rivelazione-gas, evac-e-diffusione-sonora, antintrusione, videosorveglianza-2, controllo-accessi, cablaggio-strutturato, prodotti, staff, certificazioni, referenze, chi-siamo, contatti, ricerca-personale, home (+CPT portfolio) |

File: `audit/` (screenshot `audit/shots/*.jpg`, HTML `audit/html/`, CSS `audit/css/`, `dom_metrics.json`, `kit_colors_usage.json`, `old_site_pages.json`, `vecchio-sito-301.csv`, `riepilogo-audit.md`).

## 3. Piano per fasi (ordine di esecuzione)

Dipendenze: il Kit va prima di tutto; i template prima delle pagine; le pagine prima dei link in Home/hub.

### Fase 1. Interventi globali  —  8–13 h

**1. Menu: menu sticky** · Alta · Excel: Basso (1–2 h) → **1,5–2,5 h**
- Stato attuale: Header costruito con Theme Builder (template #256, location header), position static; 2 widget nav-menu (desktop + popup mobile #278). Nessun comportamento sticky.
- Intervento: Attivare sticky sul contenitore header (Elementor Pro), eventuale versione ridotta allo scroll, offset per le ancore, test del menu mobile.
- Dipendenze/input: Nessuno da CEMIS.
- Rischi/punti aperti: Con l'header sticky il logo/menu possono coprire i banner hero: da verificare su tutte le pagine.
- Ore: Menu sticky 1,5–2,5 h — Header = template Theme Builder #256 (posizione statica, nessuno sticky). Si attiva lo sticky Elementor Pro e si verifica il menu mobile (popup #278 a scorrimento). +0,5 h sul Basso per test offset ancore e menu mobile.

**2. Footer: layout e link** · Alta · Excel: Molto basso (0,5–1 h) → **2–3 h**
- Stato attuale: Footer #406: solo indirizzo (Budrio), tel, fax, e-mail, P.IVA. Nessun link rapido, nessun link normativo, nessun logo, nessun social.
- Intervento: Rifare il template footer in 4 colonne: link rapidi, link Privacy/Cookie, loghi certificazioni, icona LinkedIn; versione mobile.
- Dipendenze/input: Loghi certificazioni (file e permesso d'uso), URL profilo LinkedIn, pagine Privacy e Cookie Policy (non esistono: testi legali da CEMIS/consulente, banner cookie da valutare).
- Rischi/punti aperti: Senza le pagine legali i link sono vuoti. Nessun plugin cookie (Complianz o simili) rilevato sul front-end.
- Ore: Footer: layout e link 2–3 h — Footer = template #406 con solo indirizzo/contatti. Va ridisegnato con 4 blocchi (link rapidi, normativi, loghi certificazioni, LinkedIn) e reso responsive. Scostamento +1,5/+2 sul Molto basso. Le pagine Privacy/Cookie NON esistono sul sito (9 pagine in tutto).

**3. Colori e Font: impostazioni del tema** · Alta · Excel: Molto basso (0,5–1 h) → **3–5 h**
- Stato attuale: Kit globale #5: colori primary #0D296D, secondary #FFFFFF, text #000000, accent #E31E24 (rosso), #F4F4F4, #111B4F. Font: titoli Playfair Display (grazie) 600/300, testo IBM Plex Sans Condensed. Bottoni 20px maiuscolo, raggio 999px. Il rosso è usato via variabile globale (solo 4 regole con #E31E24 fisso, tutte in Referenze #227); i bottoni calcolati rossi sono 64/65 sulle 9 pagine; Playfair compare come nome font fisso ~113 volte nei CSS pagina (Referenze 70).
- Intervento: Cambiare 'accent' nel Kit (o ricollegare i CTA a un colore non-rosso, es. il blu primary), sostituire il font titoli nel Kit e riallineare le dichiarazioni locali con ricerca/sostituzione controllata sui dati Elementor; regolare stati hover/contrasti; QA 9 pagine.
- Dipendenze/input: Decisione di CEMIS/design: quale colore per i CTA e quale font a bastoni (IBM Plex Sans è già il font testo).
- Rischi/punti aperti: Il rosso 'accent' è usato anche per titoli decorativi e icone: cambiarlo lo toglie ovunque. Se si vuole il rosso solo come accento e non nei CTA servono override (+1–2 h). CSS della Home non leggibile (post-13.css non generato).
- Ore: Colori e Font: impostazioni del tema 3–5 h — Il rosso #E31E24 è colore globale 'accent' del Kit #5 ed è richiamato da variabile in tutte le pagine (solo 4 regole con rosso fisso, in Referenze): cambio centralizzabile. Il font Playfair Display (grazie) è globale (titoli) MA ha ~113 dichiarazioni locali nei CSS delle pagine: vanno riallineate (ricerca/sostituzione sui dati Elementor + QA su 9 pagine). 64 bottoni su 65 sono rossi. Scostamento +2,5/+4 sul Molto basso.

**9. Voce Homepage nel menu: eliminarla** · Media · Excel: Molto basso (0,5–1 h) → **0,5–1 h**
- Stato attuale: Il menu contiene 'Homepage' (primo link) sia nell'header desktop sia nel popup mobile.
- Intervento: Rimozione dal menu WP; verifica che il logo sia linkato alla home (theme-site-logo).
- Dipendenze/input: Nessuno.
- Rischi/punti aperti: Nessuno.
- Ore: Voce Homepage nel menu: eliminarla 0,5–1 h — Si toglie dal menu WP usato dal widget nav-menu dell'header #256 e dal popup mobile #278 (2 istanze). Fatta insieme al punto 1, stessa sessione.

**7. Ricerca del personale – RAL** · Alta · Excel: Basso (1–2 h) → **1–1,5 h**
- Stato attuale: Pagina Ricerca Personale #251: 2 blocchi posizione identici 'Elettricista/Tecnico di Cantiere Impianti Speciali di Sicurezza' (requisiti in elenco) + form con campo 'Posizione Lavorativa' e upload CV. Nessuna RAL.
- Intervento: Aggiungere RAL/fascia in ogni posizione e riflettere il dato dove serve (campo form).
- Dipendenze/input: RAL o fascia per ogni posizione (D.Lgs. 96/2026 citato nel documento).
- Rischi/punti aperti: I 2 blocchi sono identici: probabilmente placeholder; se le posizioni diventeranno più numerose conviene un CPT (+4–6 h, opzionale).
- Ore: Ricerca del personale – RAL 1–1,5 h — Pagina #251 con 2 blocchi posizione identici costruiti a mano (heading + text-editor): nessun CPT/ACF. Si aggiunge la riga RAL in entrambi e nel campo 'Posizione' del form. -0,5 h sul max. Adempimento di legge: da non rimandare.

### Fase 2. Servizi e Settori  —  40,5–64 h

**4. Homepage – settori di competenze: nuova sezione con link** · Alta · Excel: Medio (3–5 h) → **2–4 h**
- Stato attuale: La Home ha già una sezione 'settori di competenza' con 4 card (Industriale, Commerciale & Retail, Terziario & Uffici, PA), testo breve e bottone 'Scopri', più bottone 'Vedi i settori'. Le icone sono cerchi vuoti.
- Intervento: Collegare le card alle nuove pagine (aree business e/o ambiti), sistemare griglia e CTA. Va fatto insieme al punto 11.
- Dipendenze/input: Pagine di destinazione pubblicate (punto 8 e 6); scelta di quali settori mostrare.
- Rischi/punti aperti: Il documento parla di 'inserire' una sezione, ma esiste già. Home CSS non generato: layout reale non verificabile.
- Ore: Homepage – settori di competenze: sezione con link alle pagine 2–4 h — La Home ha GIÀ una sezione 'settori di competenza' con 4 card (Industriale, Commerciale & Retail, Terziario & Uffici, PA) e bottoni 'Scopri'. Si riusa e si collegano alle nuove pagine: -1 h sul Medio. Va deciso se mostrare le 4 aree business o i 9 ambiti. Dopo le pagine di destinazione.

**5. Servizi – pagine dedicate** · Alta · Excel: Alto (6–10 h) → **13,5–20,5 h**
- Stato attuale: Pagina Servizi #146 con 6 servizi in sezioni lunghe e bottone 'Chiedi un preventivo' ripetuto; nessuna pagina figlia. Ha un secondo H1 ('Contattaci').
- Intervento: Template di dettaglio unico + 6 pagine figlie /servizi/…, sottomenu, H1 unico, meta, breadcrumb, link hub↔figlie, CTA finale con destinazione form.
- Dipendenze/input: Testi SEO dei 6 servizi (alberatura: tutti 'new', Cemis), immagini per pagina, conferma slug.
- Rischi/punti aperti: Senza plugin SEO le meta non hanno uno strumento (vedi T2). Template 'unico' per servizi+settori è la scelta consigliata ma da validare col designer.
- Ore: Servizi – template pagina di dettaglio (base condivisa) 5–7 h — Template unico riutilizzabile (hero con H1, intro, blocchi contenuto, CTA finale al form, breadcrumb, mobile). Base anche per i Settori.; Servizi – creazione 6 pagine + sottomenu 4–6 h — 6 pagine figlie di /servizi/ (0,5–0,75 h ciascuna: slug, gerarchia, voce menu, H1 unico, meta, breadcrumb, link hub↔figlie) + sottomenu Servizi desktop/mobile (1–1,5 h).; Servizi – inserimento contenuti (6 pagine) 4,5–7,5 h _(contenuti)_ — 0,75–1,25 h per pagina. I testi dei 6 servizi esistono già nella pagina Servizi: vanno spostati e adattati al template. Condizionato all'arrivo dei testi ottimizzati.

**19. Servizi: struttura hub (parte sviluppo)** · Alta · Excel: Medio (3–5 h) → **2,5–4 h**
- Stato attuale: Vedi #5: 6 sezioni con testo lungo.
- Intervento: Trasformare l'hub in griglia di 6 card (immagine, microtesto, link alla pagina) + CTA finale.
- Dipendenze/input: Microtesti e titoli (SEO specialist), immagini per card.
- Rischi/punti aperti: Parte SEO esclusa.
- Ore: Servizi – hub con immagini, microtesto e link (parte sviluppo) 2,5–4 h — La pagina #146 ha 6 sezioni lunghe con CTA rossa ripetuta (10 bottoni): diventa una griglia di 6 card con immagine+microtesto+link e CTA finale. -0,5 h sul Medio (blocco omogeneo). Anche 2 H1 da correggere (il secondo è 'Contattaci').

**6. Settori – pagine dedicate (9 ambiti)** · Alta · Excel: Alto (6–10 h) → **15–23 h**
- Stato attuale: Pagina Settori #195: 6 sezioni (Rivelazione incendi, EVAC e diffusione sonora…) con liste di ambienti; nessuna pagina figlia.
- Intervento: Variante del template per gli ambiti e creazione di 9 pagine figlie con slug proposti (vedi 'Pagine nuove').
- Dipendenze/input: Testi: 6 ambiti ripresi dal vecchio sito (SEO), 3 nuovi (Cemis: gas, spegnimento, supervisione); immagini.
- Rischi/punti aperti: Conflitto di conteggi: Alberatura 9 ambiti, Chi siamo 10 voci (EVAC e diffusione sonora separati), Settori attuale 6.
- Ore: Settori – variante template per ambiti 2–3 h — Derivata dal template Servizi (blocco 'ambienti tipici', box partner/tecnologie).; Settori – creazione 9 pagine ambiti 4,5–7 h — 9 pagine figlie di /settori/ a 0,5–0,75 h. Nota: 9 ambiti dall'ALBERATURA vs 10 voci in Chi siamo vs 6 sezioni attuali.; Settori – inserimento contenuti (9 pagine) 8,5–13 h _(contenuti)_ — 6 ambiti con testo ripreso dal vecchio sito/staging: 1–1,5 h ciascuna (6–9 h). 3 ambiti con testo nuovo: 0,75–1,25 h ciascuna (2,5–4 h). Condizionato ai testi SEO/CEMIS.

**20. Settori: struttura hub (parte sviluppo)** · Alta · Excel: Medio (3–5 h) → **3–4,5 h**
- Stato attuale: Vedi #6.
- Intervento: Hub a card con 9 ambiti + 4 aree business e CTA finale.
- Dipendenze/input: Microtesti e immagini.
- Rischi/punti aperti: Stessa questione dei conteggi.
- Ore: Settori – hub con immagini, microtesto e link (parte sviluppo) 3–4,5 h — La pagina #195 oggi contiene 6 sezioni di testo lunghe: diventa un hub con 9 card ambiti + 4 card aree business, con CTA finale. -0,5 sul Medio max, +0 min.

**8. Settori business (4 aree)** · Alta · Excel: Medio (3–5 h) → **4,5–8 h**
- Stato attuale: Non esistono pagine per Industria, Commerciale e Retail, Terziario e Uffici, PA: solo le 4 card in Home.
- Intervento: 4 pagine con la variante del template; collegamento dalle card.
- Dipendenze/input: Testi nuovi (Cemis) e immagini.
- Rischi/punti aperti: Dubbio: le 4 aree vanno sotto /settori/ insieme agli ambiti o sotto un genitore dedicato?
- Ore: Settori business – variante template + 4 pagine 2,5–4 h — 4 pagine (Industria, Commerciale e Retail, Terziario e Uffici, PA) con template Settori già pronto: variazione blocchi 0,5–1 h + 4×0,5–0,75 h. -0,5/-1 h sul Medio.; Settori business – inserimento contenuti (4 pagine) 2–4 h _(contenuti)_ — 0,5–1 h per pagina, testi nuovi (CEMIS) e probabilmente brevi.

### Fase 3. Homepage  —  4,5–8 h

**10. Homepage – video → foto** · Media · Excel: Molto basso (0,5–1 h) → **0,5–1 h**
- Stato attuale: Hero con widget video (poster AI) e controlli visibili; il documento segnala che lo stesso video riappare in Testimonianze.
- Intervento: Sostituire con foto full-width e rimuovere il video dal hero.
- Dipendenze/input: Foto (CEMIS, nessuna produzione).
- Rischi/punti aperti: Hero/poster oggi sono immagini generate con AI: da non confermare senza decisione del cliente.
- Ore: Homepage – video → foto 0,5–1 h — Il video hero (.mp4 su usercontent.one) è un widget video con poster generato con AI ('ChatGPT-Image'). Sostituzione con foto a tutto schermo: serve la foto.

**11. Homepage – settori: icone** · Media · Excel: Basso (1–2 h) → **0,5–1 h**
- Stato attuale: 4 widget icona, resa come cerchi vuoti.
- Intervento: Sostituire con icone coerenti o toglierle, nella stessa passata del punto 4.
- Dipendenze/input: Scelta (icone o niente).
- Rischi/punti aperti: Nessuno.
- Ore: Homepage – settori: icone 0,5–1 h — 4 widget icona: oggi si vedono come cerchi vuoti. Sostituzione/rimozione in blocco, nella stessa sezione del punto 4 (risparmio già considerato: -0,5/-1 sul Basso).

**12. Homepage – testimonianze** · Media · Excel: Medio (3–5 h) → **3–5 h**
- Stato attuale: testimonial-carousel + video in contenitore sovrapposto al banner Servizi; nessuna introduzione.
- Intervento: Riorganizzare i contenitori, rimuovere/sostituire il video, aggiungere introduzione.
- Dipendenze/input: Testo introduttivo; eventuale video/foto pertinente.
- Rischi/punti aperti: Home CSS non generato: il comportamento dell'overlap va visto nell'editor.
- Ore: Homepage – testimonianze: layout e sovrapposizione con Servizi 3–5 h — Testimonial-carousel + widget video (stesso mp4 dell'hero) in contenitore sovrapposto al banner Servizi. Ricostruzione senza margini negativi + eventuale introduzione. CSS della Home non generato sullo staging: stima prudente, valore confermato.

**21. Homepage – loghi partner: togliere i link** · Media · Excel: Molto basso (0,5–1 h) → **0,5–1 h**
- Stato attuale: Sezione 'I nostri Partner' con ~7 immagini, almeno 5 con link a siti esterni; logo Cefla molto grande rispetto agli altri.
- Intervento: Togliere i link, uniformare dimensioni, oscurare i loghi senza autorizzazione.
- Dipendenze/input: Elenco dei loghi autorizzati (CEMIS).
- Rischi/punti aperti: L'oversize di Cefla può dipendere dal CSS Home mancante.
- Ore: Homepage – loghi partner: togliere i link 0,5–1 h — Almeno 5 loghi con link esterni (Illumia, Unipol, BPER, Florim). Rimozione link + eventuale oscuramento di box senza autorizzazione. Spesa minima.

### Fase 4. Galleria e Referenze  —  13–20 h

**13. Galleria: layout e formati** · Media · Excel: Alto (6–10 h) → **4–7 h**
- Stato attuale: Pagina Galleria #756 (template header/footer): 1 image-gallery, 22 immagini uniche 300×225 o 225×300, nomi 'oppo_0/oppo_32', 0,56 MB totali.
- Intervento: Griglia/masonry uniforme con lightbox, alt e dimensioni corrette; WebP.
- Dipendenze/input: Originali ad alta risoluzione (le miniature non bastano per un lightbox).
- Rischi/punti aperti: Con le miniature attuali l'ingrandimento sarà sgranato.
- Ore: Galleria: layout e formati delle immagini 4–7 h — Pagina #756 = 1 widget image-gallery con 22 immagini uniche: tutte miniature 300×225 / 225×300 (peso 6–145 KB, tot 0,56 MB), nomi 'oppo_0/oppo_32'. Griglia uniforme + lightbox. -2/-3 h sul Alto perché la pagina è semplice; +2–3 h se CEMIS fornisce gli originali da ottimizzare e ricaricare.

**14. Referenze: slider → galleria filtrabile** · Media · Excel: Alto (6–10 h) → **9–13 h**
- Stato attuale: Referenze #227: 64 casi, titoli h3 Playfair, 5 gruppi (Rivelazione incendio, EVAC, Rivelazione gas, Videosorveglianza + intro) con 16 carousel annidati; tutto manuale, nessun CPT/tassonomia.
- Intervento: CPT + tassonomia, migrazione dei 64 casi, loop grid con filtro per settore, card a due righe (cliente / area), slider Home da CPT.
- Dipendenze/input: Quale tassonomia: oggi 4 categorie tecnologiche, il documento dice 'settore' (aree business?) → classificazione dei 64 casi da parte di CEMIS; titoli uniformati dal SEO specialist.
- Rischi/punti aperti: Il titolo dei casi ha formati diversi (con/senza ':' e '/'): lo split cliente/area è semiautomatico. Nessun plugin CPT/ACF verificabile.
- Ore: Referenze: slider → galleria unica filtrabile 9–13 h — 64 casi (62 titoli distinti) in 5 gruppi/16 carousel annidati, tutti widget manuali (75 heading, 64 immagini, 61 file, 13,5 MB, mediana 94 KB, max 1,1 MB). Serve CPT + tassonomia (1,5–2 h), import/migrazione dei 64 casi (3–5 h), loop grid + filtro + card (2,5–4 h), slider Home da CPT (0,5–1 h), QA (1–1,5 h). +3/+3 h sul Alto.

### Fase 5. Pagine secondarie (Chi siamo, Abilitazioni, Ricerca personale)  —  12–20,5 h

**15. Chi siamo – layout grafico** · Bassa · Excel: Medio (3–5 h) → **3–5 h**
- Stato attuale: Chi siamo #184: solo testo (origini, chi è oggi, filosofia), 6 immagini, nessun video.
- Intervento: Timeline/infografica con contenitori, galleria fotografica e eventuale video.
- Dipendenze/input: Date/eventi, foto storiche, video (CEMIS); l'infografica illustrata va prodotta da un grafico.
- Rischi/punti aperti: Nessuna produzione grafica inclusa.
- Ore: Chi siamo – layout grafico (infografica, immagini, video) 3–5 h — Pagina #184: 8 titoli, 6 immagini, nessun video. Timeline/storyline con contenitori Elementor + galleria foto. NON include la produzione grafica dell'infografica.

**16. Chi siamo – team** · Bassa · Excel: Medio (3–5 h) → **3–5 h**
- Stato attuale: Non esiste una sezione team; sul vecchio sito c'è una pagina 'Staff'. Il testo cita solo il fondatore.
- Intervento: Sezione team in Chi siamo e pagina /chi-siamo/team/ con griglia card.
- Dipendenze/input: Elenco membri: foto, nome, ruolo, link LinkedIn, consensi.
- Rischi/punti aperti: Numero di membri non noto (assunti ≤10).
- Ore: Chi siamo – team: sezione + pagina Team 2,5–4 h — Griglia card (foto, nome, ruolo, LinkedIn) + pagina /chi-siamo/team/ (voce ALBERATURA, Cemis). Sul vecchio sito esiste una pagina 'Staff'.; Chi siamo – team: inserimento membri 0,5–1 h _(contenuti)_ — Assunti ≤10 membri, ~6 min ciascuno, con foto/dati forniti.

**22. Chi siamo – partnership: loghi** · Bassa · Excel: Medio (3–5 h) → **4–6,5 h**
- Stato attuale: Elenco testuale di ~35 partner (SECURITON, SIEMENS, BOSCH, HONEYWELL...) con descrizione.
- Intervento: Griglia loghi uniforme o elenco ordinato per categoria.
- Dipendenze/input: Loghi in alta definizione + autorizzazioni (o decisione per l'elenco testuale).
- Rischi/punti aperti: Se mancano molti loghi, usare griglia mista; tempo cresce con il numero.
- Ore: Chi siamo – partnership: loghi 4–6,5 h — Oggi elenco testuale di ~35 partner ('MARCA • descrizione'). Griglia loghi 1,5–2,5 h + preparazione loghi 0,07–0,12 h cadauno. +1/+1,5 sul Medio. Alternativa solo testo ordinato (senza loghi): 1,5–2,5 h.

**17. Certificazioni → Abilitazioni** · Bassa · Excel: Molto basso (0,5–1 h) → **0,5–1 h**
- Stato attuale: Pagina 'Certificazioni' #172 (menu, H1 'Qualifiche, abilitazioni e conformità normativa').
- Intervento: Rinomina titolo/menu/H1, eventuale cambio slug + 301.
- Dipendenze/input: Conferma nome e slug.
- Rischi/punti aperti: Su vecchio sito /certificazioni/ esiste già.
- Ore: Certificazioni → Abilitazioni 0,5–1 h — Titolo pagina #172, H1 banner, voce menu, footer. Con cambio slug si aggiunge un 301.

**18. Certificazioni – documenti scaricabili** · Bassa · Excel: Basso (1–2 h) → **1–2 h**
- Stato attuale: 6 schede (DM 37/08, Tecnico Manutentore, UNI 9795/11224, MAIA, strumentazione, UNI TR 11694) con testi lunghi e immagini; nessun download.
- Intervento: Bottone/lista 'Scarica' per scheda, upload PDF.
- Dipendenze/input: PDF delle abilitazioni (CEMIS) e conferma che possono essere pubblici.
- Rischi/punti aperti: Documenti con dati sensibili/attestati con firme.
- Ore: Certificazioni – documenti scaricabili 1–2 h — 6 voci (DM 37/08, Tecnico Manutentore, UNI 9795/11224, MAIA, strumentazione, UNI TR 11694): pulsante/lista 'Scarica' + upload. Dipende dai PDF.

**23. Ricerca del personale: testo di intro (inserimento)** · Bassa · Excel: Basso (1–2 h) → **0,5–1 h**
- Stato attuale: Intro attuale: 'Cerchiamo persone motivate…'.
- Intervento: Inserimento del nuovo testo.
- Dipendenze/input: Testo da CEMIS (lo sviluppatore non scrive).
- Rischi/punti aperti: Nessuno.
- Ore: Ricerca del personale: testo di intro (solo inserimento) 0,5–1 h — Solo inserimento del testo ricevuto in #251. -0,5/-1 sul Basso.

## 4. Pagine nuove: gerarchia, template e ore

**Proposta URL** (da validare con il SEO specialist). Struttura piatta sotto gli hub, come sul vecchio sito, con slug brevi e senza date:

```
/servizi/                                   (hub, pagina esistente #146)
  /servizi/consulenza-strategica-analisi-predittiva/
  /servizi/progettazione-ingegneria-di-sistema/
  /servizi/configurazione-networking-avanzato/
  /servizi/collaudo-certificazione-as-built/
  /servizi/formazione-assistenza-post-vendita/
  /servizi/manutenzione-normata-control-room/
/settori/                                   (hub, pagina esistente #195)
  Ambiti di intervento (9)
  /settori/rivelazione-incendi/  /settori/videosorveglianza/  /settori/evac-diffusione-sonora/
  /settori/antintrusione/  /settori/controllo-accessi/  /settori/networking-cablaggio-strutturato/
  /settori/rivelazione-gas-industriali/  /settori/impianti-di-spegnimento/  /settori/impianti-di-supervisione/
  Aree di business (4)
  /settori/industria/  /settori/commerciale-retail/  /settori/terziario-uffici/  /settori/pubblica-amministrazione/
/chi-siamo/team/
/system-creator/                            (extra alberatura, scopo da chiarire)
```

**Un template unico basta?** Sì, come base condivisa: hero con H1 unico, intro, blocchi di contenuto ripetibili, CTA finale verso il form, breadcrumb e link hub↔figlie sono identici. Le differenze (ambienti tipici e box partner per gli ambiti; pagine brevi per le aree business) si gestiscono con una **variante** (+2–3 h) invece di un secondo template. Costo: un template ≈ 5–7 h + variante 2–3 h = 7–10 h, contro 10–14 h con due template separati.

| Componente | Ore min | Ore max |
|---|---:|---:|
| Template pagina di dettaglio (base, Servizi) | 5 | 7 |
| Variante Settori | 2 | 3 |
| Variante Aree business (inclusa nel punto 8.1) | 0,5 | 1 |
| Creazione pagine e impostazioni: 6 servizi (+ sottomenu) 4–6 · 9 ambiti 4,5–7 · 4 aree 2–3 | 10,5 | 16 |
| Inserimento contenuti: 6 servizi 4,5–7,5 · 9 ambiti 8,5–13 · 4 aree 2–4 | 15 | 24,5 |

(Il Team è nel punto 16. Per pagina: servizi 0,75–1,25 h; ambiti con testo ripreso 1–1,5 h; ambiti con testo nuovo 0,75–1,25 h; aree business 0,5–1 h.)

Per pagina l'impostazione include: slug e gerarchia, voce di menu, H1 unico, meta title/description, breadcrumb e link interni hub↔figlie (assumendo il plugin SEO, vedi T2).

## 5. Attività trasversali (voci separate e opzionali)

| ID | Voce | Min | Max | Note |
|---|---|---:|---:|---|
| T1 | Backup iniziale (opzionale) | 0,5 | 1 | Backup completo file+DB prima di toccare Kit/Theme Builder. Il sito è su hosting one.com (plugin onecom attivi). |
| T2 | Setup SEO tecnico di base: plugin SEO, sitemap, meta, breadcrumb (opzionale) | 2 | 3 | Nessun plugin SEO rilevato, nessuna meta description, wp-sitemap.xml 404 (sitemap.xml risponde 301): senza questo i 'meta e breadcrumb' di ogni pagina non hanno uno strumento. Se già previsto dal SEO specialist, togliere. |
| T3 | Verifica responsive e QA finale (opzionale) | 6 | 9 | ~30 pagine finali × desktop/tablet/mobile + link, form, sticky, filtro Referenze, lightbox. |
| T4 | Redirect 301 dal vecchio sito (opzionale) | 2 | 3 | Mappa di ~14 URL (vedi audit/vecchio-sito-301.csv), plugin Redirection da installare/configurare, test. Il cutover DNS NON è incluso. |
| T5 | Project management e 2 giri di revisione (opzionale) | 8 | 12 | Coordinamento SEO/CEMIS, raccolta input, 2 giri di correzioni. |
| X1 | Pagina System Creator – layout e setup (extra ALBERATURA, non tra le 23) | 1,5 | 2,5 | Pagina in ALBERATURA (Alta, SEO specialist). Scopo e contenuti sconosciuti: stima solo layout con template esistente + setup. Contenuti a parte. |

Totale opzionali: **20–30,5 h**. **Non stimati**: cutover DNS/migrazione dal dominio staging a `cemis-sistemi.it`, installazione/configurazione banner cookie, produzione di foto, video o infografiche, SEO e testi.

## 6. Input da richiedere a CEMIS

- **Loghi partner/clienti** in alta definizione + **autorizzazione all'uso** (Home e Chi siamo, ~35 partner); elenco dei loghi da oscurare.
- **Decisione su colore dei CTA** (al posto del rosso) e **font a bastoni** per i titoli.
- **RAL o fascia retributiva** per ogni posizione aperta (obbligo D.Lgs. 96/2026, citato nel documento) e, se cambia, il testo di intro della sezione.
- **Foto** per la Home (sostituzione del video hero, nessuna produzione) e per le pagine nuove; **video** per Chi siamo (se esiste).
- **Originali ad alta risoluzione** delle 22 immagini della Galleria (oggi miniature 300×225).
- **PDF delle abilitazioni** + conferma che possono essere pubblici (6 schede).
- **Dati del team**: nome, ruolo, foto, profilo LinkedIn, consenso alla pubblicazione (~≤10 persone; sul vecchio sito esiste una pagina «Staff»).
- **Testi delle pagine nuove**: 6 servizi, 3 ambiti nuovi (gas, spegnimento, supervisione), 4 aree business, Team, System Creator (via SEO specialist o CEMIS).
- **Pagine Privacy e Cookie Policy** (testi legali) e URL del profilo LinkedIn per il footer.
- **Classificazione dei 64 casi studio** per settore/area (Referenze) e conferma di quale tassonomia usare.
- **Date ed eventi** della storia per la timeline di Chi siamo.

## 7. Assunzioni da inserire nell'offerta

- Tutti i contenuti (testi, foto, loghi, PDF, dati team) sono forniti da CEMIS o dal SEO specialist; **testi e ottimizzazione SEO esclusi**.
- Nessuna produzione di foto, video, grafica o infografica; nessuna fornitura di icone o immagini a pagamento.
- **Due giri di revisione** inclusi per fase (T5), oltre quelli le correzioni sono a consumo.
- L'inserimento contenuti si stima quando i testi arrivano nella loro versione finale e già strutturati (titolo, sottotitolo, corpo, immagini indicate).
- Si lavora sul tema esistente (Hello Elementor + Elementor Pro); nessuna ricostruzione del tema.
- Le pagine 301 e il cutover sul dominio definitivo sono voci separate (T4 opzionale / non incluso).
- Il plugin SEO e il suo setup di base (T2) sono a carico dello sviluppatore solo se la voce viene accettata; altrimenti li fornisce il SEO specialist.
- La Home è stimata su struttura e HTML: il CSS non è generato sullo staging (vedi sezione 0).
- 64 casi di Referenze migrati con i titoli attuali; uniformazione titoli a carico del SEO specialist.
- Sticky menu: comportamento standard Elementor Pro.
- Nessun intervento sul form (se non il campo posizione/RAL), nessuna nuova integrazione.

## 8. Fuori perimetro (a carico di SEO specialist / cliente)

- Homepage – Mission (SEO specialist)
- Titoli e sottotitoli (SEO specialist)
- Homepage – contatori (SEO specialist)
- Homepage – referenze: titoli uniformati (SEO specialist)
- Certificazioni – micro testi (SEO specialist)
- Chi siamo – testo (SEO specialist)
- Chi siamo – Comservice: logo e testo (SEO specialist)
- Tutti i **testi delle pagine nuove** (6 servizi, 9 ambiti, 4 aree business, Team): SEO specialist (6 ambiti con testo ripreso dal vecchio sito) / Cemis (testi nuovi)
- **System Creator**: pagina a carico del SEO specialist per i contenuti. Lo sviluppatore fa solo layout e setup (voce X1, opzionale).
- Decisioni di grafica (nuovo colore CTA, scelta del font) a carico del cliente/design.

## 9. Dubbi da chiarire

1. **Connettore MCP**: la sessione è collegata a `staging.propagandaadv.com`, non al sito CEMIS. Ricollegare `Royal_Mcp`/il connettore del sito CEMIS per completare l'audit (menu, template, dati Elementor, plugin).
2. **Home «Inserire una sezione settori»** (punto 4): la sezione esiste già con 4 card. Va confermato se si mostrano le 4 aree business, i 9 ambiti o entrambi.
3. **9 ambiti vs 10 voci**: ALBERATURA ha 9 pagine («Sistemi EVAC e diffusione sonora» unica), Chi siamo elenca 10 voci con «Diffusione sonora e infotainment» a parte, la pagina Settori attuale ha 6 sezioni. Quante pagine, quali nomi?
4. **Settori vs Aree business**: il documento parla di «settori» sia per gli ambiti tecnici sia per Industria/Retail/Terziario/PA; sotto lo stesso genitore `/settori/`? E il filtro di Referenze: per ambito (le 4 categorie attuali) o per area business?
5. **Nome «Abilitazioni» e slug**: il testo suggerisce di rinominare solo se non ci sono certificazioni; la pagina contiene abilitazioni, qualifiche e membership. Cambio slug con 301 o solo etichetta?
6. **Colore CTA**: il documento chiede «non usare il rosso nei CTA» ma non indica l'alternativa; il blu primary (#0D296D) è disponibile. Il rosso resta come accento nei titoli?
7. **Immagini generate con AI**: hero poster e immagini Home sono file «ChatGPT-Image»; vanno tenute o sostituite con foto reali? Il documento stesso parla di «video da banca dati».
8. **Privacy/Cookie**: il footer deve linkare pagine che oggi non esistono; nessun banner cookie rilevato. Chi le fornisce?
9. **Ricerca personale**: le 2 posizioni sono identiche; sono dati reali? Se verranno aggiornate spesso, serve un CPT (+4–6 h).
10. **Vecchio sito**: ho assunto `cemis-sistemi.it`. Il mapping 301 (vedi CSV in `audit/`) ha alcune scelte da confermare: `/rivelazione-e-allarme-incendi-rivelazione-gas/` → solo incendi, `/prodotti/` senza equivalente, CPT `portfolio`.
11. **System Creator**: cos'è (prodotto, servizio, strumento)? Senza questo non si può neppure scegliere il layout.
12. **Tempi**: le stime non includono il go-live. Quando è la data prevista?
