# Browser Verification Checklist — Sporting CP 2002–03

**For:** the project owner, working in a normal web browser.
**Why:** Claude's fetch tool is blocked from these sites (see `02-source-access-spike.md`). A person in a browser usually is not.
**Rules:**
- Record only what each page actually shows.
- If a page doesn't show something, write **"not shown"**. Don't fill the gap from memory or from another site.
- The four matches (L1–L4) remain **leads**. Nothing here creates a dataset record.

---

## 0. Before you start (one-time setup)

1. **Create an evidence folder outside the repository**, for example `Desktop\Goat-evidence\`. Captured pages are copyrighted material, so they must not go into git.
2. **Pick a capture method.** Use either one:
   - **Print to PDF:** browser menu → Print → "Save as PDF". Make sure the page URL and date appear in the header or footer.
   - **Full-page screenshot:** in Chrome, open DevTools → `Ctrl+Shift+P` → "Capture full size screenshot".
3. **Name each file** `<site>_<lead-or-topic>_<YYYYMMDD>.pdf`, for example `zerozero_ronaldo-2002-03-log_20261115.pdf`.
4. **Record a SHA-256 hash for each file:**
   ```powershell
   Get-FileHash "Desktop\Goat-evidence\<file>" -Algorithm SHA256
   ```
5. **Note when you captured it** (date and time). Under V8.1, a capture is only valid evidence if it was made while the source was still accessible.

> **Capture verification (V8.1 §2.3):** you agreed to verify captures yourself. If Claude prepares a capture, you verify it. If you make a capture, a second person should verify it if possible. Otherwise, record that you both captured and verified it, and the copy will **not** count as a valid `project_evidence_copy` until someone else verifies it. Wayback snapshots (`third_party_archive`) don't need this, because the archive is independent of us.

---

## 1. What to record for every page

Copy this block for each page you open:

```
Source page:
  URL (exact, from the address bar):
  Site / publisher:
  Page title:
  Opened on (date/time):
  Loaded?  yes / no / blocked / login required / paywall
  Capture file name + SHA-256:
  Does the site say where its data comes from?  (quote it, or "not stated")
    - Scope of that statement: site-wide / this season / this match
    - Sources it names (e.g. a newspaper title + date, an official match sheet):
    - Exact page/location of the statement (URL + section):
    (Needed for spec amendment A-002 "documented compilation": only a specific,
     checkable statement naming contemporary or official sources qualifies.)
  Does the page present itself as COMPLETE?  (quote e.g. "all matches", or "no claim")
  Does it mark penalties consistently?  (how: "pen", "(g.p.)", icon... or "no markers seen")
  Does it mark own goals?  (how, or "no markers seen")
```

---

## 2. Per-lead checks (repeat for L1, L2, L3, L4 on every site)

| Lead | Match (as the leads currently state it) |
|---|---|
| L1 | 7 Oct 2002 · Sporting – Moreirense · League |
| L2 | 26 Oct 2002 · Boavista – Sporting · League |
| L3 | 24 Nov 2002 · Sporting – Estarreja · Taça de Portugal |
| L4 | 18 Dec 2002 · Sporting – Oliveira do Hospital · Taça de Portugal |

For each lead, write down exactly what the page shows:

```
Lead:
  Date shown:
  Competition + round shown:
  Home team / away team shown:
  Final score shown:
  Extra time / penalties shown?  (yes/no/not shown)
  ALL goals in the match (both teams), in order, as written:
      minute | scorer | team | marker (pen / og / none)
  Ronaldo listed as scorer?  minute(s) exactly as written:
  Ronaldo goal marked as penalty?  yes / no / no marker system
  Ronaldo goal described (header, free kick, etc.)?  quote or "not shown"
  Ronaldo in line-up / substitute / minute on or off?  quote or "not shown"
  Anything that disagrees with the lead (date, score, minute, scorer)?
```

**Known conflict to look at closely:** L1, the minute of the second goal. RSSSF says "92", Wikipedia says "90+5'". Record exactly what each site shows. Don't try to settle it.

---

## 3. Discovery check (completeness)

On each site that has a **match-by-match log** for Ronaldo's 2002–03 Sporting season:

1. List **every** match in which the log shows Ronaldo scoring, not only L1–L4.
2. Record any match **not** in L1–L4. It becomes a new candidate.
3. Record any of L1–L4 that the log **leaves out**.
4. Record the season totals shown, per competition if available:
   - appearances
   - goals
   - whether the totals include the Supertaça, the UEFA competitions, or the national team

> A five-goal total that matches the leads does **not** prove the lead list is complete. Completeness can only be shown by the audit (V8.1 §4).

---

## 4. Site-specific instructions

### 4.1 zerozero.pt
1. Use the site's own search for "Cristiano Ronaldo". Open his player profile.
2. Find the season **2002/03**, club **Sporting**. Open the season's match list ("jogos").
3. Capture the season list, and capture each match page for L1–L4 (click through from the list).
4. On the match pages, look for the line-up, the substitutions and the goal list ("golos").
5. Look for any "fontes" or "sobre" (about) page that explains where zerozero gets its historical data. Record the quote.

### 4.2 ForaDeJogo.net
1. Use the site search for "Cristiano Ronaldo". Open the player page.
2. Find 2002/03 Sporting. Look for the match-by-match list.
3. Capture the season list and the match pages for L1–L4.
4. Wikipedia cites two ForaDeJogo pages for its tables:
   - `https://www.foradejogo.net/team.php?team=3&ano=2003&escalao=0&mode=M`
   - `https://www.foradejogo.net/championship.php?championship=3`

   Capture these too, and note whether they show scorers.
5. Record any statement of data sources.

### 4.3 BDFutbol
1. Wikipedia cites `https://www.bdfutbol.com/en/t/t2002-035001.html?t=lista` (Sporting 2002–03 squad statistics). Capture it, and record Ronaldo's row exactly. Also note which competitions are columns.
2. Search the site for the Cristiano Ronaldo player page. Capture any 2002–03 Sporting season line and match log.
3. Wikipedia also cites one match page: `https://www.bdfutbol.com/en/p/p.php?id=683580` (Sporting 2–0 Nacional, 22 Dec 2002). Open it only to see what a BDFutbol match page contains: scorers, minutes, markers, line-ups. It isn't one of the leads.

### 4.4 Wayback Machine (web.archive.org)

The aim is **contemporary 2002 press** (`contemporary_report`, primary evidence).

1. **List what the archive holds for each newspaper.** Open each of these in the browser. They return plain text lists of archived pages:
   - `http://web.archive.org/cdx/search/cdx?url=record.pt/*&from=20021001&to=20021231&filter=statuscode:200&collapse=urlkey&limit=500`
   - the same URL with `abola.pt`, `ojogo.pt`, `publico.pt` and `sporting.pt` in place of `record.pt`
2. **Save each list as a text file** in the evidence folder. Claude can then filter them for article pages.
3. **Look for snapshots dated close to each lead:** 7–9 Oct, 26–28 Oct, 24–26 Nov and 18–20 Dec 2002. Open any that look like match reports or news articles.
4. **For any contemporary article you find, record which publication it is** (Record, A Bola, O Jogo, Público) and the issue date. Under spec amendment A-002 ("publisher archive"), this is what lets that publication's later retrospectives count as a separate lineage group.
5. **For every useful snapshot, record the full snapshot URL.** It looks like `http://web.archive.org/web/2002MMDDhhmmss/<original>`. That URL **is** the capture (`third_party_archive`). Also save a PDF as a backup.
6. **Optional:** the old UEFA line-up page for Sporting vs Inter (14 Aug 2002) has a 2019 snapshot:
   `http://web.archive.org/web/20191019023615/https://www.uefa.com/uefachampionsleague/season=2002/matches/round=1635/match=70011/postmatch/lineups/index.html`

   Check whether it shows line-ups and substitution minutes. This page only matters for **appearances**, not goals.

---

## 5. What to send back to Claude

- The filled-in blocks from §1–§3. Plain text is fine.
- The capture file names and SHA-256 hashes. **Not the files themselves**, unless we agree on a private way to share them.
- The CDX text lists from §4.4 step 2.
- Anything surprising: pages that disagree with each other, extra matches, missing matches.

Claude will then register each page as a Source (class, lineage, capture, availability) and record the claims. **No dataset records are created until you review the first three modelled matches.**
