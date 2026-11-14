# Research note: contemporary 2002 sources found in Arquivo.pt

**Date:** 2026-11-14. **Workstream:** M1 (research notes only).
**Status:** claims recorded **as printed**. **Nothing is resolved, and no dataset records exist.** L1–L4 remain leads.
**Owner action needed:** verify each capture (§1) by opening its replay URL. Under V8.1 §2.3, a `third_party_archive` capture counts only once a reviewer confirms that the snapshot contains the cited content.

Conventions:
- **Replay URL** = `https://arquivo.pt/wayback/<timestamp>/<original URL>`. It shows the archived page with the Arquivo.pt banner.
- **SHA-256** = the hash of the archived bytes, fetched via the raw mode (`<timestamp>id_`). Use it to check that the archive returns the same bytes later.
- Quotes are short excerpts in the original Portuguese. Full captured copies are **not** stored in the repository.

---

## 1. Source register (proposed classification, pending owner verification)

**Lineage proposal.** Each publication's own contemporary reporting is `original` lineage, grouped per publication: `publication:ojogo`, `publication:abola`, `club:sporting-cp`. **Three groups**, all primary classes, if confirmed.

**"Contemporary" test (V8.1).** `publishedAt` must be no later than 30 days after the match. Where the page prints no publication date, the capture timestamp is only an **upper bound**.

| ID | Publisher · page | Original URL | Capture (timestamp) | Publication date | Proposed class | SHA-256 |
|---|---|---|---|---|---|---|
| S-OJ-229a | O Jogo, *"Um doce regresso"* (match report, by Carlos Alberto Fernandes) | `http://www.ojogo.pt/18-229/artigo214557.htm` | 20021008080609 | Printed: "Nº 229 / 18 Ter, 8 Out 2002" | `contemporary_report` | `70f279aa784d5b186d0bc11b35937aa614697fdb43051dabdc839231792cadb7` |
| S-OJ-229b | O Jogo, "Lances-chave" | `http://www.ojogo.pt/18-229/artigo214560.htm` | 20021008081334 | Printed edition date, 8 Out 2002 | `contemporary_report` | `b1cb47ca2c69141c4b804a91d5f4c620122f6bdf9051c59df5c722ba97bdb675` |
| S-OJ-248a | O Jogo, *"Garotos cruéis..."* (report) | `http://www.ojogo.pt/18-248/artigo219122.htm` | 20021027080622 | Printed: "Nº 248 / 18 Dom, 27 Out 2002" | `contemporary_report` | `eff6547b79d07a900913e10978f2ddf3bf55af14193d2910e85d4f0ca95ef3d5` |
| S-OJ-248b | O Jogo, "Momento" (88') | `http://www.ojogo.pt/18-248/artigo219124.htm` | 20021027081230 | 27 Out 2002 | `contemporary_report` | `c0510a43d3547cfc296175ae687390661a640e6adcfb3e62e6260e6534cc1b23` |
| S-OJ-248c | O Jogo, "Lances-chave" | `http://www.ojogo.pt/18-248/artigo219125.htm` | 20021027081224 | 27 Out 2002 | `contemporary_report` | `bded2eb31e700625a08b997e9ceb2b0425645b06f57869b4918e466c3dbc4c8e` |
| S-OJ-277a | O Jogo, "Lances-chave" | `http://www.ojogo.pt/18-277/artigo225922.htm` | 20021125081554 | Printed: "Nº 277 / 18 Seg, 25 Nov 2002" | `contemporary_report` | `b0ed1f7dd5aa8466e9f0ee80cceff945d566b1be01b215ab4637b22ed3b813d1` |
| S-OJ-277b | O Jogo, "Sporting um a um" (player ratings) | `http://www.ojogo.pt/18-277/artigo225924.htm` | 20021125081451 | 25 Nov 2002 | `contemporary_report` | `007fd825e6206efc97fd94a740ed21e5d7924ae54ca64756ad44b3c918195af3` |
| S-OJ-301 | O Jogo, *"Feitos num oito"* (report + match sheet) | `http://www.ojogo.pt/18-301/artigo231745.htm` | 20021219080553 | Printed: "Nº 301", "Qui, 19 Dez 2002" | `contemporary_report` | `f42957ee2c14d203e74f16c3febaa35e5abbcf01b0c98ad042d01ceeacbe5411` |
| S-AB-J06-FJ | A Bola, match sheet, round 6 game 01 | `http://www.abola.pt/ArqEpocas/20022003/1LJornadas/1volta/Jornada06/FichaJogo/FJ01.htm` | 20021217140558 | **Not printed.** Captured 71 days after the match. | **Pending.** Contemporary not established. | `9d23852025beb218d0391ea6f99a1ece4476936492fbc50726106ca8b5b5fb39` |
| S-AB-J06-G | A Bola, "Golos", round 6 game 01 | `…/Jornada06/OsGolos/Golos01.htm` | 20021217135838 | Not printed (71 days) | **Pending** | `f889f093767202d415e3ceee5634449579b45b603e875ee7751e8853c59609c1` |
| S-AB-J08-FJ | A Bola, match sheet, round 8 game 01 | `…/Jornada08/FichaJogo/FJ02.htm` | 20021030103816 | Not printed. Captured **4 days** after the match, so published ≤ 4 days after. | `contemporary_report` | `f4ad8ff1a0b325527a513c0d80b9aee6fbaf455f6a1c0ea74b18b2a14122d8ce` |
| S-AB-J08-G | A Bola, "Golos", round 8 | `…/Jornada08/OsGolos/Golos02.htm` | 20021217153259 | Not printed (52 days) | **Pending** | `fd0cb9f18074480ade0f36a31baabc239d7bb42e6bd9b236ff6bb3604cd348db` |
| S-AB-T4-FJ | A Bola, Taça 4th round, Sporting–Estarreja, match sheet | `http://www.abola.pt/ArqEpocas/20022003/ArqTaca/4eliminatoria/sporting-estarreja/wtpFJ.htm` | 20030216222719 | Not printed (84 days) | **Pending** | `d502d21f99835ac7b7a2a373da908dab63e653fbf061aea759171a1d1d9c952c` |
| S-AB-T4-G | A Bola, Taça 4th round, "golos" | `…/4eliminatoria/sporting-estarreja/wtpgolos.htm` | 20021228230516 | Not printed (34 days) | **Pending** | `e0410d577c3f3f1e98ca4ab71d69fa43c183a09f062efeeb38f3746e17bae583` |
| S-AB-T5-FJ | A Bola, Taça 5th round, Sporting–O. Hospital, match sheet | `…/5eliminatoria/sporting-olhospital/wtpFJ.htm` | 20021228020926 | Not printed. Captured 10 days after, so published ≤ 10 days after. | `contemporary_report` | `94bc9d697f65b4f4c274f47d15081bff7e950556694e84686b390e360eb97b9f` |
| S-AB-T5-G | A Bola, Taça 5th round, "golos" | `…/5eliminatoria/sporting-olhospital/wtpgolos.htm` | 20021228022538 | ≤ 10 days | `contemporary_report` | `c2e3ac7c68bc8ab97dced72d85612870f06673f0f2a08443eb545d56a4d6df05` |
| S-SCP-V1 | Sporting CP, videos page "Sporting – Moreirense" | `http://www.sporting.pt/NoticiasFutebol_FutVideosSCPMoreirense071002_3333.asp` | 20030114035324 | Printed on page: "07-10-2002" | `club_official` | `19189364d6df68169b45ca2a5878b8121c465c6e95de9f69dd4aa84539c9359e` |
| S-SCP-V2 | Sporting CP, videos page "Boavista – Sporting" | `http://www.sporting.pt/NoticiasFutebol_VideosFutBoavistaSporting261002_3738.asp` | 20030114035825 | Printed: "27-10-2002" | `club_official` | `74f4f1de6971b8bcb07791921a2479ae8e20a07c73325acf461628c1aa252403` |
| S-SCP-C4 | Sporting CP, crónica *"O jogo dos golos bonitos"* (+ Filme de Jogo + Ficha de Jogo) | `http://www.sporting.pt/NoticiasFutebol_FutCroSCPOHospital_181202_4940.asp` | 20021221092912 | Printed: "18-12-2002" | `club_official` | `0228d5adb00b1d26e29ef5c07d70b610b40222275c84e1297610ddcc07288b7a` |
| S-SCP-P1 | Sporting CP, player page "Cristiano Ronaldo" | `http://www.sporting.pt/fichajogador_Cristiano_Ronaldo_25927.asp` | 20021201122453 | Not printed | `club_official` | `d30e062791ccd695d7778254a09afed7d3a2762fc79ebceb34b764c63e9a3929` |
| S-SCP-P2 | The same page, later capture | (same) | 20030405202345 | Not printed | `club_official` | `a23c10b0b6bf0ed3134fb1d17db823e58e3127c5effd215695799706ad5b2368` |

**Copyright notice.** The club pages print: "Nenhuma parte deste site pode ser reproduzida sem a permissão prévia do Sporting Clube de Portugal". This supports the existing policy: record facts and short quotes with citations only, and never reproduce the pages. It goes on the public-launch legal checklist.

---

## 2. Claims by lead (as printed)

### L1. Sporting – Moreirense (league, round 6)

| Fact | O Jogo | A Bola | Sporting CP | Earlier secondary (spike) |
|---|---|---|---|---|
| Date | Edition of Tue 8 Oct 2002 reports the match | FJ: "DATA: 7 de Outubro de 2002 · INÍCIO: 19 horas" | Page date "07-10-2002"; "Sexta jornada da Super Liga 2002/2003" | RSSSF "[Oct 7]"; Wikipedia 7 Oct |
| Venue | — | "Estádio José Alvalade, em Lisboa" | — | — |
| Result | "Sporting 3 - Moreirense 0" | "SPORTING 3 …" (FJ), half-time "2-0" | "vitória do Sporting por claros 3-0" | 3–0 |
| Goal 1 | "29'' 1-0 … Kutuzov" | "1-0 por Kutuzov (30 m)" (FJ); the Golos page prints "30 m **1-1** por Kutuzov" | "1-0 por Kutuzov, aos 29' da 1ª parte" | RSSSF 30; Wikipedia 30' |
| **Ronaldo goal A** | "33'' 2-0. Ronaldo combina com Toñito e rompe em direcção à baliza, atirando fora do alcance de João" | "2-0 por Cristiano Ronaldo (34 m)"; Golos: "Um slalom gigante do jovem leão que, depois de passar por dois ou três adversários, atirou sem qualquer hipótese para João" | "2-0 por C. Ronaldo, aos 33' da 1ª parte" | RSSSF 34; Wikipedia 34' |
| **Ronaldo goal B** | "94'' 3-0. \"Canto\" mais curto de Rui Jorge e cabeceamento de vitorioso de Ronaldo" | "3-0 por Cristiano Ronaldo (90 m)"; Golos: "Livre de Rui Jorge e, no meio dos centrais, Cristiano Ronaldo salta mais alto para desviar" | "3-0 por C. Ronaldo, aos 49' da 2ª parte" | RSSSF 92; Wikipedia 90+5' |
| Report detail | "O terceiro golo … só apareceu nos derradeiros instantes da partida" | Substitutions listed; Ronaldo not substituted | — | — |

### L2. Boavista – Sporting (league, round 8)

| Fact | O Jogo | A Bola | Sporting CP | Earlier secondary |
|---|---|---|---|---|
| Date | Edition of Sun 27 Oct 2002 | "DATA: 26 de Outubro de 2002 · INÍCIO: 21 horas" | Page date "27-10-2002" | 26 Oct |
| Venue | — | "Estádio do Bessa, no Porto" | — | — |
| Result | "Boavista 1 - Sporting 2" | "BOAVISTA 1 …", half-time "0-1" | — | 1–2 |
| Goal 1 | "44'' … Pénalti convertido por Jardel" | "0-1, Jardel (g.p.) (44 m)" | "0-1 por Jardel, aos 45' da 1ª parte" | RSSSF 44pen; Wikipedia 44' (pen.) |
| Goal 2 | "71'' … Martelinho isolado … Estava feito o empate" | "1-1, Martelinho (70 m)" | (not listed) | RSSSF 70; Wikipedia 70' |
| **Ronaldo goal** | "88'' … Carlos Martins dá toque curto a desmarcar Ronaldo, que fixa o resultado"; Momento: "isolando Ronaldo que rematou rasteiro" | "1-2, Cristiano Ronaldo (88 m)"; Golos: "recebe com o pé esquerdo e atira com o direito" | "1-2 por C. Ronaldo, aos 88' da 2ª parte"; "após excelente passe de Carlos Martins" | 88 / 88' |
| Ronaldo's appearance | Report: "Boloni chamou Ronaldo" (came on) | "Quaresma por Cristiano Ronaldo (82 m)" | — | — |

### L3. Sporting – Estarreja (Taça de Portugal, 4th round)

| Fact | O Jogo | A Bola | Earlier secondary |
|---|---|---|---|
| Date | Edition of Mon 25 Nov 2002; "O domingo era de festa" | "DATA: 24 de Novembro de 2002 · INÍCIO: 16 horas" | Wikipedia 24 Nov; RSSSF "[Nov 23] [Nov 24]" header |
| Result | "Sporting 4 - Estarreja 1" | Half-time "2-1" | 4–1 |
| Goal at 2' | "2'' 1-0 … Carlos Martins … remata de pronto. A bola ainda bate num jogador adversário antes de entrar" | "1-0 por Carlos Martins (2 m)", "num remate enrolado de longe" | Wikipedia "Martins 2'" |
| **Ronaldo goal** | "68'' 3-1 … no meio da confusão de pernas, **terá sido** Ronaldo o último a tocar na bola"; ratings: "assumindo a autoria do terceiro tento sportinguista, numa jogada muito confusa" | "3-1 por Cristiano Ronaldo (69 m)"; Golos: "um golo que é apontado **a meias com Niculae**" | Wikipedia 67'; RSSSF: no scorer line |
| Ronaldo's appearance | — | "Carlos Martins por Cristiano Ronaldo (61 m)" | — |

### L4. Sporting – Oliveira do Hospital (Taça de Portugal, 5th round)

| Fact | O Jogo | A Bola | Sporting CP | Earlier secondary |
|---|---|---|---|---|
| Date | Edition "Qui, 19 Dez 2002" (the page also shows "Qua, 18 Dez 2002") | "DATA: 18-12-2002" | Page date "18-12-2002"; body text: "em jogo disputado **quinta-feira** à noite" | 18 Dec |
| Result | "Sporting 8 - Oliveira do Hospital 1" | Half-time "3-0" | "Sporting, 8 - Oliveira do Hospital, 1" | 8–1 |
| **Ronaldo goal** | Goal list: "Ronaldo (Sporting) 14''"; ratings: "Marcou um dos golos mais bonitos da partida" | "3-0, por Cristiano Ronaldo (13 m)"; Golos: "num remate de fora da área" | Filme: "14m - Golo do Sporting. Cristiano Ronaldo remata em arco, de fora da área" | Wikipedia 13' |
| Ronaldo substituted | "Ronaldo (53)" | "Cristiano Ronaldo por Sá Pinto (52 m)" | "Cristiano Ronaldo (Sá Pinto, 53m)" | — |
| Visitors' goal | "Alex … 75''" | "5-1, por Alex (75 m)" | "76m - Golo do Oliveira do Hospital … Alex" | Wikipedia "Alex 41'" |
| Last goal | "Pedro Barbosa … 90''" | "8-1 … Barbosa (90 m)" | "90+4m - Golo do Sporting. Pedro Barbosa" | Wikipedia 90' |

### Sporting CP player page (season figures, scope not stated)

| Capture | "Jogos Realizados" | "Jogos a Titular" | "Tempo Jogado Total" | "Golos Marcados" |
|---|---|---|---|---|
| 1 Dec 2002 | 7 | 5 | 474 | 3 |
| 5 Apr 2003 | 18 | 8 | 832 | 3 |

The page doesn't state which competitions these figures cover, or as of which date. **No conclusion is drawn about scope.**

---

## 3. Observations for the evidence review gate (not resolved)

These are the places where real evidence pushes on the model. **Each one needs your decision at the gate**, and none has been decided here.

1. **Hedged attribution (L3).** Both contemporary newspapers credit Ronaldo with the 68'/69' goal, but with doubt: O Jogo writes "terá sido" (apparently), and A Bola writes "a meias com Niculae" (half-credited to Niculae). Both still list him as the scorer. V8.1 has no notion of a "hedged" claim, so the question is how such a claim counts in CRR.
2. **Minute conventions.** The club video pages write "49' da 2ª parte" (L1) and "88' da 2ª parte" (L2). These can't both be on the same clock, so the minutes are recorded as printed, with no conversion. Across sources, L1's last goal is printed as 90, 92, 94, 90+5 and "49' da 2ª parte". Under CRR, that minute is unresolved.
3. **Publication date unknown.** Several A Bola pages print the match date but not the publication date, and their earliest capture is more than 30 days after the match. Under V8.1 their contemporary class can't be established. Their class stays pending: possibly `reference_secondary`, or `publisher_archive` under A-002.
4. **Errors inside a single source.**
   - A Bola's L1 "Golos" page prints "1-1 por Kutuzov" for a goal its own match sheet records as 1-0.
   - The club's L4 crónica says "quinta-feira" (Thursday), while its own page date and the other sources give 18 Dec. 18 Dec 2002 was a Wednesday; O Jogo's page also shows "Qua, 18 Dez 2002".
   - The club's L1 page says "autores dos dois golos" (scorers of the two goals) and then lists three goals.
5. **Set-piece description conflict (L1, goal B).** O Jogo says a short corner ("\"Canto\" mais curto"); A Bola says a free kick ("Livre de Rui Jorge"). Both describe a header from a Rui Jorge set piece, so this affects the technique and assist claims only, not who scored.
6. **Earlier secondary minutes disagree with all three contemporary sources for L4's visitors' goal.** Wikipedia has Alex at 41'; O Jogo, A Bola and the club have 75' or 76'.
7. **Lineage independence.** O Jogo, A Bola and the club are separate publishers reporting the match at the time. That's a likely basis for three `original` lineage groups, pending your confirmation.

## 4. Not yet done

- **Owner verification** of each capture (§1). Required before any of these count as evidence.
- **The completeness search:** contemporary reports of *every* 2002/03 Sporting official match, to find any Ronaldo goal outside L1–L4. Not started.
- **Record and Público:** their Arquivo.pt listings timed out.
- **The Supertaça 2002 crónica** (`Noticias%20Futebol_FutCroSupertaca_140802_2501.asp`): for appearances only. Not opened.
