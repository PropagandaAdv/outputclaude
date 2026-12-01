# Audit staging CEMIS (sola lettura) – 1 dicembre 2026

Metodo: richieste GET pubbliche a `cemis-sistemi.propagandaadv.com` (HTML, CSS pubblici Elementor, REST pubblica), screenshot Playwright 1440 px e 390 px. Nessun login, nessuna scrittura, nessuna credenziale usata. Il connettore MCP della sessione puntava a un altro sito (`staging.propagandaadv.com`) e non è stato usato.

Limiti: menu/template/plugin/dati Elementor non leggibili senza autenticazione (401); CSS della Home non generato (post-13.css → 404), layout Home non affidabile.

Contenuto della cartella:
- `html/` HTML renderizzato delle 9 pagine; `css/` CSS Elementor pubblici (Kit #5, pagine, header #256, popup #278, footer #406; `post-13.css` è una pagina 404)
- `shots/` screenshot desktop e mobile (JPG)
- `dom_metrics.json` bottoni, H1, titoli, immagini per pagina · `kit_colors_usage.json` uso colori/font nei CSS · `widgets_per_page.json`
- `old_site_pages.json`, `old_home.html`, `vecchio-sito-301.csv`: vecchio sito (cemis-sistemi.it, dedotto dall'e-mail del footer)
- `root.json`, `pages.json`, `posts.json`, `media1.json`: risposte REST pubbliche
