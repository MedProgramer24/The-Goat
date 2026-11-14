# Research note: completeness search (PAUSED by owner, 2026-11-14)

**Status:** partial, and paused at the owner's request so the view can be built first. **Research notes only.** No match records exist and nothing is resolved. L1–L4 remain leads, and the five-goal total proves nothing about completeness.

## 1. Done: pass A (A Bola + UEFA + Sporting CP)

| Competition | Matches covered | Source | Ronaldo named as scorer |
|---|---|---|---|
| SuperLiga, rounds 1–34 | **34/34** Sporting matches | A Bola match sheets `ArqEpocas/20022003/1LJornadas/{1volta,2volta}/JornadaNN/FichaJogo/FJnn.htm`, from Arquivo.pt | **Only round 6** (2 goals: "34 m", "90 m") **and round 8** ("88 m") |
| Taça de Portugal | 4/4 (4th round, 5th round, last 16, quarter-final) | A Bola `ArqTaca/...` sheets and goals pages | **4th round** (Estarreja, "69 m") **and 5th round** (O. Hospital, "13 m"). Last 16: E. Amadora 0–1, "Jardel (48 m)". QF: Sporting 0–1 Naval, "Costé (58 m)". |
| Supertaça 2002 | 1/1 | Sporting CP crónica `Noticias%20Futebol_FutCroSupertaca_140802_2501.asp` @20021209061944: "18-08-2002 SPORTING, 5 - LEIXÕES, 1 … marcaram Ricardo Fernandes (32 e 82 minutos), Niculae (47), Kutuzov (55) e Carlos Martins (86)" | No |
| UEFA (CL qualifying ×2, UEFA Cup ×2) | 4/4 | **UEFA official** `match.uefa.com/v5/matches?matchId=70011/70012/70163/70164` | No. Sporting goals: Hugo (own goal) 11', Toñito 25'; Toñito 13', Kutuzov 55', Contreras 82'. 70011 was 0–0, and Inter scored both in 70012. |

**Limitations of pass A:**
- **Rounds 15 and 24:** every capture before 2004 is an empty page template, so their content comes only from **2004 captures**. Contemporary status isn't established.
- **Rounds 11 and 26:** the sheets lack the scorer block. Their scorers come from A Bola's "Os Golos" pages instead: round 11 @20021217142941 ("Contreras … Niculae"); round 26 @20031022055146 ("Luís Coentrão").
- **Sheet publication dates aren't printed.** For many sheets, the capture came more than 30 days after the match.
- **This is a single publisher (A Bola) for domestic matches,** so it's one lineage group. The pass doesn't establish completeness on its own.
- Raw captures were kept in temporary folders only. Every page can be re-fetched from the URL and timestamp patterns above.

## 2. Partial: pass B (O Jogo, independent check)

- **Edition numbering verified:** `18-184` = Sat 24 Aug 2002, through `18-365` (21 Feb 2003); then volume `19-N` = 22 Feb 2003 + N days (`19-16` = 10 Mar 2003).
- **Coverage gap:** volume 18 has **no captures after edition 365**. Volume 19 is captured at least for 10–17 Mar and 5–15 Jun 2003, and the rest is unchecked.
- **Checked before the pause:** league rounds 1–9, using each next-day edition.
  - Ronaldo appears in goal context **only in round 6 and round 8**.
  - Round 5 hit "marcou a estreia de Cristiano Ronaldo" (a debut, not a goal).
  - The Supertaça wasn't found in editions for 19–20 Aug 2002.
- **Not done:** rounds 10–34, the four Taça rounds, and a re-scan using text windows. The line-based filter can miss hard-wrapped sentences. The re-scan script was prepared but not run.

## 3. Record and Público

- **Record:** article pages (`record.pt/noticia.asp?id=…`) are **not archived**. A sample article had no capture, and a direct replay returned 404. Only homepages exist.
- **Público:** articles are on **`ultimahora.publico.pt/shownews.asp?id=…`**, which **is** archived. Captures by lead window: L1 0, L2 239, L3 117, L4 90. **The pages were not fetched** (paused).

## 4. To resume later

1. Finish pass B: O Jogo rounds 10–34 and the Taça rounds, then the text-window re-scan.
2. Fetch the Público "Última Hora" pages in the lead windows, and check publication dates and claims.
3. Bring the evidence review pack (L1–L3) to the owner. That is still the gate before any match records or schema freeze.
