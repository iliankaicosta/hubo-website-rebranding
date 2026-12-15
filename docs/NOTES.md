# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 4/6 ronde 2 / T2, tijdelijk gepauzeerd voor wireframes met Ilian (hij heeft niet het gevoel dat de bouw overeenkomt met zijn beeld). Wireframes eerst, dan verder bouwen.
- **Status:** `main` staat gelijk met origin, alles gepusht (155 tests groen). US-03.2 (klusplanner), US-02.3 en US-03.3 zijn door de reviewer-agent goedgekeurd zonder blokkades; de 6 verbeterpunten staan als `Open` in `docs/project/feedback.md` (rijen van 2026-12-15, stap 7). Map `docs/project/wireframes/` bevat `home.html` (versie 2: hero met planner-toestanden, plus de goedgekeurde beginschets). Bekijken: `python3 -m http.server 8001 -d docs/project` en open `http://localhost:8001/wireframes/home.html` (of Simple Browser in VS Code).
- **Wireframe-afspraken Home (Ilian):** hero met tekstvak links en adviseur rechts (illustratie van bv. Sofie, verfafdeling); baseline "Doe-het-zelf, maar niet alleen." vet erboven; korte titel "Beschrijf je klus. Wij maken je plan."; één regel "Met de HUBO-projectplanner"; drie stappen (Zo werkt het) zitten IN de hero onder de knop; daaronder belofte en "Jouw winkel en adviseurs". Te druk en te veel tekst is af te raden. "Gratis, in 2 minuten" is door Claude bedacht, nog bevestigen.
- **Volgende actie:** (1) Flow van `wireframes/home.html` (versie 2) is goedgekeurd door Ilian (2026-12-15). Nieuw: `wireframes/home-3-klussen.html` werkt 3 voorbeeldklussen uit met persona's Emma (muur schilderen, Sofie), Jeroen (laminaat, Joren) en Karim (badkamermuur betegelen, Amina); Ilian keurt de keuze van klussen en persona's af. Besluit Ilian 2026-12-15: trefwoorden zijn genoeg, geen echte AI. Bouwidee stap 1: trefwoorden per klus in de mockdata (`keywords`, ruimtes) en een pure functie `matchProjects(tekst)`; beste match voorgeselecteerd, rest als alternatief, geen match = uitweg naar adviseur; later vervangbaar door een echte AI-aanroep. Wireframe v2 bevat ook: rechterpaneel met animatie per klus, maten met schuifjes (200 tot 800 cm) of iPhone-scan (besluit Ilian 2026-12-15: scan in de showcase nagebootst; echte LiDAR vraagt een app), en overzicht "Jouw stappen" met "wijzig". Designwens: de balkjes "1 Beschrijf, 2 Plan, 3 Haal op" worden een voortgangsbalk. Besluit 2026-12-15: de planner blijft op de home; de hero heeft 5 toestanden (A begin, B project, C maten, D keuzes, E klaar met knop naar Mijn klusplan), `#stap-N` in de URL, zonder JS een link naar `klusplanner.html`. Nog te bevestigen: "Gratis, in 2 minuten" en 4 stappen. (2) Daarna op dezelfde manier met vragen en een grijze schets: Klusplanner, Mijn klusplan, Winkel en advies, en de 4 mobiele schermen. (3) Ilian legt eerst 3 klussen vast die bij HUBO passen (voorstel: muur schilderen, laminaat leggen, badkamermuur betegelen; wandrek valt dan af) en keurt het visuele plan af: `plan-for-review.md` stond in de sessie-scratchpad en is mogelijk weg; vraag het opnieuw. (4) Pas daarna: de reviewpunten uit `feedback.md` verwerken (test eerst) en US-03.3 verder bouwen (per klus een andere weergave; ruimte bij verven/laminaat/tegels, plaatsing bij rek of schap). `/review` op US-03.2 is al gedaan.
- **Site online:** https://iliankaicosta.github.io/hubo-website-rebranding/ (GitHub Pages; ververst na elke push met groene tests).
- **Projectplan:** `docs/project/storymap.md` (storymap: kolommen Attract, Interact, Sale; rijen Basis, Cool, Straf met tussenstops T0 tot T5 tot 1 januari 2027; visueel in `storymap.html`; werk de status daar bij na elke ronde).
- **Lees nu ook:** `docs/project/storymap.md`, `docs/project/demos/ronde-01.md`, `docs/project/rondes/ronde-02.md`, `docs/project/feedback.md`, `docs/project/wireframes/home.html`
- **Open vragen aan Ilian:** (1) persoonlijk e-mailadres staat in `docs/wow/setup-runbook.md` regel 28 en de repo is nu openbaar: vervangen door een neutrale tekst? (2) Rondeplan 2: goedgekeurd (3) wat komt er in de lege cel Sale/Cool van de storymap? (6) Adviseur in de hero: illustratie of foto? (7) Bouwvolgorde US-02.3 vóór US-03.3?? (8) Kloppen de woorden en rekenregels in de klusplanner ("lengte" bij muur, "3 liter verf (liter)")? Ilian controleert in de demo. (4) demo ronde 1: footertekst, copy zoekbalk, knopkleuren, stockbeeld en mockdata (zie `docs/project/demos/ronde-01.md`). (5) Beelden doorlopend goedkeuren: plaatshouders staan er nog.

## De acht stappen
Elke stap eindigt met een beslismoment van Ilian. Pas na zijn akkoord gaat de stand hierboven naar de volgende stap.

| # | Stap | Hoe (skill, commando of agent) | Model, effort | Resultaat in de repo | Akkoord van Ilian op |
| --- | --- | --- | --- | --- | --- |
| 1 | Onderzoek en interview voor de PRD | skill `prd-interview` | Opus, hoog | `docs/project/interview-notes.md` | Klopt de samenvatting? |
| 2 | PRD verfijnen tot eerste use cases en stories | skill `prd-interview` (afronding) | Opus, midden | `docs/project/prd.md` | PRD goedgekeurd |
| 3 | Backlog opstellen met stories | skill `backlog-from-prd` | Opus, midden | `docs/project/backlog.md` | Volgorde en omvang |
| 4 | Planning: wat tonen we in de eerstvolgende review? | `/start-ronde`, agent `planner` | Sonnet, midden | `docs/project/rondes/ronde-NN.md`, sectie "Demo-doel" | Is dit wat je wilt zien? |
| 5 | Gekozen stories uitwerken met acceptatiecriteria en test cases | agent `planner`, in `docs/project/backlog.md` | Sonnet, midden | Test cases per story in de backlog | Test cases kloppen |
| 6 | Stories bouwen, test-first (TDD) | `/bouw-story`, agents `test-writer` en `builder` | Sonnet, midden | branch `claude/<story>` met tests en code | Alleen bij vragen |
| 7 | Review en demo van de wijzigingen | `/review` (agent `reviewer`), `/demo` | Opus hoog, Sonnet laag | PR en `docs/project/demos/ronde-NN.md` | PR goedgekeurd |
| 8 | Feedback verwerken (loopt door alle stappen) | zie "Feedback" hieronder | n.v.t. | `docs/project/feedback.md` | Verwerking per stap |

**Demo-doel (stap 4):** de planning zegt in gewone taal wat Ilian in de eerstvolgende review gaat zien en hoe hij het kan bekijken (bijvoorbeeld "de homepage met menu op telefoon en laptop, via deze link"). De demo in stap 7 wordt aan dit doel getoetst: is het gehaald, ja of nee, en waarom.

Na stap 7 begint een nieuwe ronde: terug naar stap 4 met de volgende stories. Verandert het doel? Dan terug naar stap 1 of 2.

## Feedback (stap 8, bij elke stap)
- Elke opmerking van Ilian over een tussenresultaat gaat meteen als regel in `docs/project/feedback.md`, met de stap waarop ze slaat.
- Aan het begin van de volgende stap leest Claude de open feedback en verwerkt die: aanpassen, of bewust niet doen met reden. Zo zie je altijd wat er met je opmerking gebeurde.
- Feedback over de werkwijze zelf komt in `docs/wow/wow-changelog.md` (via `/retro`).

## Bekende randvoorwaarden (uit de opdracht Eindjury 2026, bron: Projectdocument "Expectations Eindjury")
- Website is touchpoint 1 voor Horizon 2: minstens 4 uitgewerkte pagina's op desktop en 4 op mobiel, volledig menu, belangrijkste copy ingevuld, animaties en interacties waar relevant.
- Meerwaarde voor bezoekers in tijden van LLM's en AI-scraping; vertrekt vanuit value proposition en purpose van het merk.
- Horizon 2 wordt in het Engels gepresenteerd. Besloten in het interview: de site-inhoud is Nederlands.

## Beslissingen
- Werkwijze (WoW) staat in `docs/wow/`, projectdocumenten in `docs/project/`.
- Elke chat start vanuit de repo; chatgeheugen is nooit de bron van waarheid.

## Andere TODO's
- [ ] Logo en huisstijl in `brand/` zetten (Ilian maakt het logo)
- [ ] Kleur- en lettertype-tokens in `src/css/styles.css`
