# UBLDA website visual review

Reviewed the local redesign at http://localhost:5173/ against https://traced.life/ in Chrome. UBLDA adopts the reference's hierarchy, scroll timing and page layouts with its own identity, photography and club activities. The review covers a branded adaptation. Store accounts, discounts, shopping and checkout are outside the club experience.

## Side-by-side evidence

The review directory is /Users/sambodine/Documents/Codex/2026-12-19/marketing-plugin-marketing-plugin-openai-curated. Open outputs/UBLDA-comparison.html for 13 pairs at each viewport. Desktop captures measure 1440 × 900 and mobile captures measure 390 × 844 at 1× device scale. The viewer scales both sides equally. Open the local site to review motion.

The work/study/compare1440.jpg and work/study/compare390.jpg sheets place the reference on the left of each pair. In work/study, traceWIDTH-Y.jpg and clubWIDTH-Y.jpg show the scroll samples, with startWIDTH.jpg for the club's initial view. Desktop samples use 0, 1680, 3010, 5460 and 6950 CSS pixels. Mobile samples use 0, 1050, 1680, 3480 and 5460. The pinned opening covers 4050 and 2532 pixels respectively. Later sections differ in height with the club content.

| Reference | UBLDA |
| --- | --- |
| Our story | About |
| Science | Consulting |
| What we test | Speakers |
| Report | Partnerships |
| FAQs | Team |
| Product | Join |
| Journal | Events |
| Contact | Consulting contact |

## Findings and fixes

- Matched the desktop opening alignment, pinned scroll distances, staged headline exit, progressive reading reveal and moving navigation. Checked half-speed playback during reading, scrolling back, pause and resume. The phone layout leaves additional space above the headline to show the mark.
- The 18-second film uses the actual UBLDA mark, moving swallows, a river crossing and architectural glass. These are original illustrated scenes. Both video sizes use 30 frames per second and matching stills. The shared navigation features eight custom SVGs across six Explore links and club chapters. See work/press/menu390.jpg and outputs/UBLDA-icons.png.
- Reviewed all seven speakers in four color treatments. Removed the teal overlay and crosshatching on faces, preserved natural color, adjusted headroom for Page and Parker and used a narrower portrait layout for Lloyd Lewis. Removed the soft group images. The panel photograph remains in Join. See outputs/UBLDA-speakers.jpg and work/study/profile390.jpg.
- The consulting cover uses a photo of the Ross courtyard with a fluted glass shader at the edges. Confirmed the desktop and phone shader canvases were active with motion enabled and removed with reduced motion. See work/press/cover1440.jpg and work/press/cover390.jpg. The updated viewer uses work/press/enrollWIDTH.jpg and work/press/coverWIDTH.jpg for Join and Consulting.
- Removed visible film boundaries on tablets, adjusted short-screen placement, and corrected source changes on rotation.
- Rechecked the mobile shortcut, menu, joining paths, photo viewer, team details, speaker deck, Andrew Parker profile and consulting routes. The public club pages use the shared header, with consulting presented as a program.

## Verification

Production build, all 28 repository tests, targeted ESLint and tracked diff checks passed. Tested browser widths of 320, 390, 1024 and 1440 pixels, with additional aspect ratio checks including 568 × 320 and 820 × 390. Checked reduced motion and the membership link without submitting a form. Phone tests used Chrome emulation. Physical devices and assistive technologies remain unverified. Confirm photo permissions before launch. The production site was unchanged.

final result: passed
