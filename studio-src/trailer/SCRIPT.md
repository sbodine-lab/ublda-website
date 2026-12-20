# "The same case": 30 second trailer

Cut by `studio-src/trailer.py` from real footage only. No AI imagery, no AI voice.
Structure follows the quiet product-film style of recent Anthropic and OpenAI
spots: one human moment per shot, serif type on picture, piano bed, the
argument in five short lines, a clean end card.

| Time | Picture | Sound | On screen | Voiceover (for a human read) |
|---|---|---|---|---|
| 0:00 to 0:02 | Black | Typewriter | July 26, 1990 | (none) |
| 0:02 to 0:09.6 | President Bush at the podium, ADA signing (NARA 647290169) | Bush, live: "Let the shameful wall of exclusion finally come tumbling down." | The quote, credited | (none: let the archive speak) |
| 0:09.6 to 0:12 | The signing at the desk | Applause | The ADA becomes law. | (none) |
| 0:12 to 0:15 | Typeset headlines: NYT Oct 25 2022, Axios Oct 13 2022 | Typewriter, page turn | Headline, outlet, date | "Three decades later, the headlines caught up." |
| 0:15 to 0:18 | Woman in a wheelchair crossing an office (Pexels) | Piano rises | One in six people on earth lives with a significant disability. (WHO 2022) | "One in six of us." |
| 0:18 to 0:21 | Whiteboard session, man in a wheelchair (Pexels) | Piano | Leaders on disability inclusion earned 28% more revenue. (Accenture 2018) | "The companies that include them outperform." |
| 0:21 to 0:24 | Two people signing (Pexels) | Riser begins | Teams that think differently can outperform teams of the best individuals. (Hong and Page 2004) | "Because different minds solve more problems." |
| 0:24 to 0:27 | UBLDA's own December panel group photo, slow push | Riser | The business case and the moral case are the same case. | "The business case and the moral case are the same case." |
| 0:27 to 0:30 | Cream end card, UBLDA logo | Swoosh, music out | Build for everyone. Join UBLDA, ublda.org | "UBLDA. Build for everyone." |

## Recording the voiceover
Record the five lines in the last column dry (no music), 48 kHz WAV, about 3 s
each with a breath of room. Drop it in and rerun:

    python3 studio-src/trailer.py STOCK_DIR OUT_DIR --vo vo.wav

The VO file should already be timed to the cut (first line at 0:12).

## Sources and rights
- ADA signing film: White House Communications Agency, National Archives
  record 647290169, public domain (federal work), catalog marks it unrestricted.
- Stock clips: Pexels License (free use, no attribution required), uploads from
  2020 to 2022. People shown may be actors.
- Music and effects: Pixabay Content License. The music is registered with
  Content ID, so uploads to YouTube or Instagram may get a claim to dispute.
- Headlines are retyped with outlet and date (quotation for commentary), not
  screenshots or news footage.
- Facts: WHO 2022 global report; Accenture Getting to Equal 2018; Hong and
  Page, PNAS 2004; Bush remarks per the National Archives transcript.
- To verify by ear: the Bush line sits at 24.4 to 32.0 s of the speech clip
  (picked from the waveform; nobody has listened to confirm the exact words).
