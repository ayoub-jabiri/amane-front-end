# Translation review: Darija (`ary`) and Amazigh (`zgh`)

The Darija and Standard Moroccan Amazigh translations were written without native-speaker review. **They must be checked before release** by a Darija speaker and by an IRCAM-trained Tamazight reviewer. This file is not shown in the app.

| Status | Darija (`ary`) | Amazigh (`zgh`) |
| --- | --- | --- |
| Reviewed by | — | — |
| Date | — | — |

## Files and sections to review

| File | What | Notes |
| --- | --- | --- |
| `src/messages/ary.ts`, `src/messages/zgh.ts` | Whole UI | Priority: `common.quickExit*`, `chat` (empty state, errors, `languageNotice`, emergency box, `voice`: microphone labels, privacy line and recording errors), `privacy`, `mapReport` (consent, anonymity), `harassmentMap.states` (map connection, rate-limit and partial-update messages), `harassmentMap.detail.flagRateLimited`/`flagUnavailable`, `mapReport` `invalid`/`unavailable` (report errors), `rights` |
| `src/messages/*.ts` (all locales; `zgh` priority) | Map threshold copy (2026-12-04) | Reports now appear immediately and areas show from 1 report, so the "at least 3 reports" and "after verification" wording was replaced: `map.description`, `privacyPoints`, `harassmentMap.legend` (`bands["1-2"]`, `hidden`), `harassmentMap.states` empty body, `mapReport` (`points`, `checkbox`, `confirmation.body`) and the privacy policy map paragraph. The `zgh` sentences were rebuilt from existing vocabulary and need a native check |
| `src/messages/*.ts` (`ary`, `zgh` priority) | Community space (2026-12-04) | `community` block (anonymity and safety rules, emergency line, reactions `heart`/`strength`/`hug` = Support/Courage/Solidarity, composer, flag dialog, errors, home card) and the `/community` nav label in `src/data/navigation.ts`. Safety-critical: `community.guidelines`, `community.emergency` (19 / 177) and `community.composer.reminder` / `errors.contact`. The `zgh` text was built from existing vocabulary: "ⵜⴰⵎⵓⵏⵜ" (community/group) and "ⴰⵙⵎⵎⴰⵍ" (story/report) in particular need a native check |
| `src/messages/*.ts` (`ary`, `zgh` priority) | Digital evidence declaration (2026-12-07) | `evidence` block (privacy points and safety checklist, upload form and errors, receipt card: reference code, SHA-256 fingerprint, advice for the Police / Gendarmerie / Parquet, `reportStep` in `/map/report`) and the `/evidence` nav label in `src/data/navigation.ts`. Safety-critical: `evidence.safety` and `evidence.receipt.advice` (legal wording: complaint, Parquet, original file kept). The `zgh` text was built from existing vocabulary and partly guessed: "ⴰⵙⵙⵉⵎⵍ ⴰⵏⵓⵎⵔⵉⵙ" (digital declaration), "ⵜⵉⴷⵏⴰ ⵜⴰⵏⵓⵎⵔⵉⵙⵜ" (digital fingerprint), "ⵜⵓⴼⵔⴰ" (safety/secrecy) and the advice sentences need a native check |
| `src/data/violence.ts` | Forms of violence guides | Signs, examples, legal references |
| `src/data/rights.ts` | Law 103.13 summaries | Legal accuracy first: official terms kept next to the translation |
| `src/data/international-framework.ts` | International framework on women's rights (12 instruments, `/rights` and `/sources`) | `ary` and `zgh` need native review. `zgh` uses the official French instrument names and, apart from one Tifinagh sentence in the note, French sentences (no established Tifinagh wording). Check the facts against the official source (dates, "30 articles", "shared third part" of the Covenants) |
| `src/data/pathway.ts` | Support pathway steps | |
| `src/data/pathway.ts` | Rewritten on 2026-12-04 to the 6-step official pathway ("Parcours de prise en charge", Projet Aïcha) | The `zgh` and `ary` text needs native review; `zgh` keeps French for institution names and for terms without a reliable Tifinagh form (médical, social, judiciaire, réhabilitation, réintégration, formation, insertion). Also `pathway.lead` in `src/messages/*.ts` |
| `src/data/services.ts` | Service descriptions, regions | Official names kept as is (French form in `zgh`) |
| `src/data/harassment.ts` | Map categories, periods, cities, landmarks | City names in Tifinagh |
| `src/data/navigation.ts`, `stats.ts`, `chat.ts` | Navigation labels, stats, local test answer and sample voice transcript | Navigation labels must stay short |
| `src/lib/server/mappers.ts` | `CENTER_TYPES` labels for backend centers | |

Never change phone numbers, legal references, URLs or institution names while reviewing. `npm run test` checks that keys match `ar.ts`, that `zgh` contains no Arabic script, and that every data record has all five languages.

## Darija: points to check

- Overall register: spoken Moroccan Arabic, feminine address, warm and never blaming.
- Highlighted title words that shaped the sentences: `violence` ("بلاصتو"), `chat` ("واضحة"), `pathway` ("الخطوة الجاية ديالك").
- Technical loanwords: صيفطي (send), ورّكي (press), جري (drag), البوطونة, الكونيكسيون, سيرفور, الفليشات.
- Safety-critical label: `common.quickExit` "خروج دغيا".
- Screen-reader labels: `breadcrumb`, `mainNav`, `footer.navLabel`.
- "بلا ما يتعرف شكون نتي" for "anonymous"; "التحرش ماشي غير نتي اللي دازت منو" (must not sound like blame).
- Formal terms kept: شكاية، المحكمة، النيابة العامة، القانون الجنائي، ظهير شريف، ملف تعريف الارتباط.
- Short labels identical to Arabic on purpose (الرئيسية، الخدمات، official names).

## Amazigh: points to check

- Terminology (glossary below): there was no IRCAM dictionary at hand, so several terms are neologisms or Darija loanwords written in Tifinagh. Replace a term everywhere it appears.
- Institution names: Ministry of Justice, Official Bulletin, Adala portal, Sûreté nationale, Public Prosecutor; the French name is given in brackets where no Tifinagh form is established.
- Brand ⴰⵎⴰⵏ is treated as masculine (Arabic treats أمان as feminine).
- Map wording: approximate/exact location, "about 150 m", consent text.
- City names (ⵕⵕⴱⴰⵟ, ⴰⵏⴼⴰ, ⵡⵊⴷⴰ, ⵍⵄⵢⵓⵏ…), month names, `readingTime` word order.
- `chat.languageNotice`, shown only in Amazigh, says answers may be less accurate and suggests Arabic, Darija or French for legal questions.
- `chat.location` (opt-in "share my location to find the nearest center" switch, privacy line, errors). The Tifinagh text reuses the wording of `services.locate` and `mapReport`; "nearest center" is rendered as "nearest service" and the verb forms need checking.
- Typography: Noto Sans Tifinagh exists in regular weight only, so bold text is synthesized; check headings look acceptable.

### Glossary in use

Applied consistently across `src/messages/zgh.ts` and every `zgh` value in `src/data`. Changing a term means changing it everywhere (mind the annexed state, e.g. ⴰⵙⵓⵔⵙ → ⵓⵙⵓⵔⵙ).

| Concept | French | Tifinagh |
| --- | --- | --- |
| violence | violence | ⴰⵙⵓⵔⵙ / ⵓⵙⵓⵔⵙ |
| harassment | harcèlement | ⴰⵙⵙⵓⵇⵙ / ⵓⵙⵙⵓⵇⵙ |
| complaint | plainte | ⵜⴰⵛⴽⴰⵢⵜ / ⵜⵛⴽⴰⵢⵜ |
| report | signalement | ⴰⵙⵎⵎⴰⵍ / ⵓⵙⵎⵎⴰⵍ |
| anonymous | anonyme | ⴰⵔⵉⵙⵎ / ⵜⴰⵔⵉⵙⵎⵜ |
| law / right(s) | loi / droit(s) | ⴰⵣⵔⴼ (ⵓⵣⵔⴼ 103.13) / ⵉⵣⵔⴼⴰⵏ |
| article | article | ⴰⴼⵚⵍ |
| Penal Code | Code pénal | ⴰⵙⵎⴰⴳ ⴰⵏⵥⵕⴰⴼ |
| Ministry of Justice | Ministère de la Justice | ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵜⵏⵣⵣⴰⵔⴼⵓⵜ |
| police | police | ⴱⵓⵍⵉⵙ |
| Royal Gendarmerie | Gendarmerie royale | ⵜⴰⵊⴰⵏⴷⴰⵔⵎⵉⵜ ⵜⴰⴳⵍⴷⴰⵏⵜ |
| public prosecutor | ministère public | ⵜⴰⵏⴰⵢⴱⵜ ⵜⴰⵎⴰⵜⴰⵢⵜ |
| court | tribunal | ⴰⵙⵓⴳⵓⵔ / ⵉⵙⵓⴳⵓⵔⵏ |
| help / support | aide / soutien | ⵜⴰⵡⵉⵙⵉ / ⵜⵡⵉⵙⵉ |
| support (accompaniment) | accompagnement | ⴰⵎⵓⵏ |
| listening centre | centre d'écoute | ⴰⵏⴰⵎⵎⴰⵙ ⵏ ⵓⵙⴼⵍⴷ |
| service | service | ⵜⴰⵏⴰⴼⵓⵜ / ⵜⵉⵏⴰⴼⵓⵜⵉⵏ |
| map | carte | ⵜⴰⴽⴰⵔⴹⴰ |
| woman / victim | femme / victime | ⵜⴰⵎⵖⴰⵔⵜ / ⵜⴰⵎⵙⵙⵓⵍⵜ |
| danger / safety / privacy | danger / sécurité / vie privée | ⵍⵅⴰⵟⵕ / ⵜⴰⵏⴼⵍⵉⵜ / ⵜⵓⴼⵔⴰ |
| psychological / sexual / economic | psychologique / sexuelle / économique | ⴰⵏⴼⵙⴰⵏ / ⴰⵙⵓⵔⴰⴳ / ⴰⴷⴰⵎⵙⴰⵏ |
| digital / physical | numérique / physique | ⴰⵏⵓⵎⵉⵔⵉ / ⵏ ⵜⴼⵉⴽⵜ |
| definition | définition | ⴰⵙⵙⵏⵜⵍ (coined) |

Least certain: violence, harassment, Penal Code, definition, and the Darija loanwords ⵍⵅⴰⵟⵕ and ⵜⴰⵛⴽⴰⵢⵜ.