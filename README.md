# Budgetmanager

Et enkelt, responsivt budgetværktøj bygget med HTML, CSS og almindelig JavaScript.

## Sådan åbnes projektet

Åbn `index.html` i en browser, eller brug Live Server-udvidelsen i Visual Studio Code.

## Funktioner fra opgavebeskrivelsen

- Registrér faktiske og planlagte indtægter og udgifter.
- Opret gentagne indtægter og udgifter, som gentages hver måned.
- Vælg mellem indbyggede kategorier.
- Opret egne indtægts- og udgiftskategorier.
- Se månedens indtægter, udgifter og forventede saldo.
- Se en sammenligning af indtægter og udgifter.
- Se udgifter fordelt på kategori.
- Få en advarsel, hvis planlagte udgifter overstiger forventede indtægter.

## Valuta og sprog

Grænsefladen er på dansk, og beløb vises i danske kroner (DKK).

## Datalagring

Projektet bruger browserens `localStorage`. Data gemmes i den samme browser på den samme enhed. Data deles ikke mellem brugere eller enheder og gemmes ikke på en server.

Den danske DKK-version bruger en separat lagringsnøgle, så eventuelle testbeløb fra den tidligere EUR-version ikke automatisk vises som danske kroner.

## Projektfiler

- `index.html` – sidens struktur og formularer.
- `style.css` – layout, farver og responsivt design.
- `app.js` – datahåndtering, beregninger, visning og hændelser.

Projektet bruger almindelig JavaScript og ingen eksterne biblioteker.
