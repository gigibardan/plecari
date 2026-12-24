# Imaginile de pe plecari.com

Cum funcționează, cum se verifică, ce faci când se strică ceva.

---

## Pe scurt

| | |
|---|---|
| Fotografii unice | **432** |
| Apariții în articole | **1.158**, în 364 de articole |
| Plus | 7 fundaluri scrise direct în cod (homepage, widget croaziere) |
| De unde se servesc | CDN-ul Unsplash (`images.unsplash.com`) |
| Cost | 0 € |
| Copie locală | `image-archive/photos/` — nu intră în git |

Site-ul **nu** folosește copiile locale. Ele sunt plasa de siguranță.

---

## De ce există arhiva

Licența Unsplash e **irevocabilă**: ce ai descărcat rămâne al tău, inclusiv
pentru folosire comercială, fără permisiune și fără obligația de a atribui.

Dar un fotograf își poate șterge poza de pe Unsplash oricând. Când se
întâmplă, URL-ul moare și imaginea din articol se rupe — iar tu afli de la
vizitator, nu dinainte.

**Arhiva e singura parte din toată treaba asta care expiră.** O poză ștearsă
azi nu mai poate fi descărcată mâine. Migrarea pe R2 se poate face oricând;
descărcarea, nu.

---

## Cele trei comenzi

```bash
npm run images:manifest   # reface inventarul (rapid, fără rețea)
npm run images:archive    # descarcă pozele lipsă din arhivă
npm run images:check      # verifică dacă toate mai sunt vii
```

### `images:manifest`

Scanează `content/**/*.mdx` și `src/**/*.tsx` și scrie
`image-archive/manifest.json`: pentru fiecare fotografie — ID-ul, fotograful,
textele alternative și **în ce articole apare**.

Ultima informație e cea care contează când ceva se strică: știi imediat ce ai
de reparat, fără să cauți prin 366 de articole.

Rulează automat ca parte din celelalte două. Îl rulezi separat doar dacă vrei
inventarul actualizat după ce ai adăugat articole.

### `images:archive`

Descarcă fiecare fotografie la **max 2400px, calitate 85** (afișăm la cel
mult 1440px, deci e cu mult peste nevoie) în `image-archive/photos/`.

- ~360 MB pentru toate cele 432
- **reluabil** — ce există deja se sare, deci îl poți opri și reporni
- 6 descărcări simultane, cu 3 reîncercări fiecare

**De rulat din nou după fiecare lot de articole noi.** Pozele adăugate azi
sunt cele mai expuse: o poză nouă are mai multe șanse să fie încă acolo
decât una pe care o cauți peste doi ani.

### `images:check`

Verifică fiecare fotografie la **exact URL-ul pe care îl servește site-ul** —
aceleași dimensiuni și parametri ca în `src/lib/images.ts`.

Asta contează: o poză poate exista pe Unsplash dar să nu se mai servească la
dimensiunea cerută. Un audit de linkuri obișnuit n-ar prinde-o.

Iese cu codul `0` dacă totul e bine, `1` dacă s-a stricat ceva — deci merge
pus într-o rulare automată.

**Cadență recomandată: o dată pe lună.** Durează sub un minut.

---

## Când `images:check` găsește ceva stricat

Îți scrie, pentru fiecare fotografie:

```
  photo-1693517343607-e7dced201648
     motiv     : HTTP 404
     apare în  : san-siro-ghid.ro.mdx, san-siro-guide.en.mdx
     copie local: DA → image-archive/photos/photo-1693517343607-e7dced201648.jpg
     descriere : Stadionul San Siro văzut de pe peluză
```

Ai două variante.

**Dacă ai copia locală** (ai rulat `images:archive` la timp) — o urci pe R2 și
schimbi URL-ul în articolele listate. Poza rămâne exact cea aleasă.

**Dacă nu ai copia** — cauți alta pe Unsplash și o înlocuiești. Vezi mai jos
cum se aleg.

În ambele cazuri, caută ID-ul în articolele listate și schimbă-l acolo:

```bash
grep -rn "photo-1693517343607" content/articles/
```

---

## Cum se aleg fotografii noi

Metoda care a funcționat pentru cele 432, inclusiv capcanele:

1. Caută pe `unsplash.com/s/photos/<două cuvinte>?license=free&orientation=landscape`

   **Două cuvinte, nu trei.** `greek food` dă ~1.500 de rezultate;
   `greek food mezze` dă unul singur.

2. **Alege uitându-te la poze**, nu după textul alternativ. Textele de pe
   Unsplash sunt generate automat și spun lucruri ca „a view of a body of
   water" — inutile.

3. Folosește doar URL-uri care conțin `/photo-`. Cele cu `premium_photo-`
   sau `@gettyimages` **nu** sunt gratuite.

4. **Atenție la orașe care seamănă.** Căutarea „Sicily italy" întoarce în
   mare parte Cinque Terre; „Tirana albania" întoarce Berat și Sarandë.
   Verifică vizual că e chiar locul despre care scrii.

5. Verifică că se încarcă la 1200×675 înainte s-o pui în articol.

6. **Legenda descrie ce se vede în poză, nu ce ți-ai dori să se vadă.** Dacă
   Unsplash n-are monumentul exact, scrie o legendă generică. Mai bine
   generic decât fals — la auditul din decembrie 2026 am găsit ~25 de poze
   vechi care se încărcau perfect dar arătau altceva decât spunea legenda:
   lămâi pentru Sarajevo, Podul Carol pentru „plaja Brela", o minge pe iarbă
   pentru San Siro.

### Câte imagini pe articol

| Lungime articol | Imagini |
|---|---|
| sub 1.500 cuvinte | 1–2 |
| 1.500–2.500 | 3 |
| 2.500–4.000 | 4 |
| peste 4.000 | 5–6 |

Distribuite prin articol — una la intro, restul după titlurile importante.
Niciodată îngrămădite.

---

## Cum se scriu în articol

```markdown
![Descriere a ce se vede în poză](https://images.unsplash.com/photo-XXXX?w=1200&q=80)

*Legendă vizibilă sub imagine — Foto: Nume Fotograf / Unsplash*
```

Paragraful italic de dedesubt devine automat `<figcaption>`, iar partea de
după `— Foto:` se separă vizual ca și credit.

Restul se întâmplă singur în `src/lib/images.ts`: `<figure>`, `srcset` la
600/900/1200/1440px, `width`/`height` fixe (ca să nu sară pagina la
încărcare), `loading="eager"` pe prima imagine și `lazy` pe restul.

**Nu scrie tu `<figure>` sau `<img>` în MDX.** Scrie markdown simplu.

---

## Dacă vreodată mutăm pe R2

Nu e nevoie acum — Unsplash servește rapid, gratuit, cu AVIF/WebP automat
după browser. Dar dacă `images:check` începe să găsească poze moarte des,
sau vrei pur și simplu control:

La scara actuală ar fi **gratuit**: R2 dă 10 GB stocare și 10 milioane de
citiri pe lună (arhiva are ~0,36 GB), iar transformările Cloudflare Images
sunt gratuite până la 5.000 unice pe lună (432 poze × 4 dimensiuni ≈ 1.700).
Binding-ul `env.IMAGES` e deja activ pe Worker.

Și e o migrare mică: toate URL-urile de imagine trec printr-o singură
funcție, `unsplashUrl()` din `src/lib/images.ts`. Se schimbă gazda acolo plus
o rescriere a URL-urilor din MDX. Structura HTML rămâne identică, deci se
poate verifica prin comparație pagină cu pagină, exact ca la celelalte
schimbări.

---

## Note

- **11 fotografii nu au credit de fotograf** — sunt cele fără paragraf italic
  sub ele. Licența Unsplash nu obligă la atribuire, dar celelalte 420 o au,
  deci e o inconsecvență de curățat cândva.
- `<link rel="preconnect">` către `images.unsplash.com` e în `layout.tsx`.
  Dacă vreodată muți pozele, scoate-l.
- Fotografiile cu persoane celebre nu se folosesc comercial — Unsplash
  avertizează asupra drepturilor de imagine. Toate cele de acum sunt
  peisaje, clădiri și mâncare.
