# Scope Hound design file

One look for both parts of the Scope Hound site: the hound page in `hound/` and the main pages. Version 2, December 31, 2026, in the original black, bone and orange. A proposal until Luke approves it.

## The idea

A robotic hound works a construction site and finds what nobody priced. Outside it is night, the materials are real and the edges glow. Inside the ball it is a lit grey room where you read and buy.

Three rules decide most questions:

1. **Orange is the hound at work.** Its lines, its grid, its buttons. Bone is anything somebody already has. The one solid orange tag is the gap.
2. **The hound does the work.** It scans, rolls, points or opens. It never sits there as decoration.
3. **Say it like you would on site.** If a super wouldn't say it out loud, rewrite it.

## Name and mark

- **Scope Hound**, two words. "Scope Hound LLC" in footers and contracts. Not "ScopeHound".
- The moving hound ball is the main logo.
- The flat ball and the lockup are for places it can't move: browser tab, email, PDF, print. Files are in `hound/img/`.
- Use `lockup-light.svg` on dark and `lockup-color.svg` on grey. Leave clear space of half the ball's width.

## Color

| Token | Value | Job |
|---|---|---|
| `--night` | `#111010` | Outdoor ground, page background |
| `--ink` | `#171615` | Text on light, dark shell |
| `--wall` | `#C9C5C1` | Inside the ball, reading sections |
| `--bone` | `#F4F2EF` | Text on dark, paper, tags |
| `--orange` | `#EE4E10` | The hound, grid, edges, scan lines, main button, the found gap |

Contrast, calculated:

| Pair | Ratio | Use |
|---|---|---|
| Ink on wall | 10.5 | Any text |
| Bone on ink | 16.2 | Any text |
| Ink on orange | 4.9 | Any text, and every button label |
| Orange on night | 5.2 | Any text |
| Bone on orange | 3.3 | Large headings only |
| Orange on wall | 2.1 | Shapes only, never text |

Leaving the main site: amber `#F5A623` and `#FFC861`, cyan `#38BDF8`, blue `#6F96FF`, the green `#39FF88` background objects.

The safety yellow version is kept as an option on the ball site only. It is not part of the shared look.

Never let color carry the meaning alone. A gap also gets a circle and words.

## Type

| Role | Face | Size | Line height |
|---|---|---|---|
| Page heading | Hound Block Narrow | `clamp(58px, 8.3vw, 136px)` | .86 |
| Section heading | Hound Block Narrow | `clamp(42px, 5.6vw, 80px)` | .92 |
| Small heading | Hound Block Narrow | 28 to 40px | .92 |
| Lead | Special Gothic 400 | 19 to 21px | 1.45 |
| Body | Special Gothic 400 | 17px, 16px on phones | 1.45 |
| Label, table | Special Gothic 500 to 600 | 14px or more | 1.4 |

- Two faces only. Inter, Archivo, Host Grotesk and JetBrains Mono go.
- Hound Block is for short headings, six words or fewer. Never for sentences.
- 3D letters are for the hero and section names. The same words stay as real text underneath for screen readers.
- No small caps labels, no "01 //" numbering.

## Layout

- Side margin `max(5vw, 18px)`. Text column 1200px at most, reading lines about 38em.
- Corners: 13px on buttons, 18 to 20px on panels, full round on filter buttons.
- Panels are solid. No glass, no thin outlined card grids.
- One job per screen. One main button per screen.
- Phone first at 390px. No sideways scroll. Anything you tap is at least 44px high.

## The 3D world

- **Materials:** carbon fiber weave, satin plastic, gypsum board, galvanized steel, concrete, dirt. Rough and believable, never chrome.
- **Light:** one warm key light, dark surroundings, glow only on edges and lines.
- **Glow budget:** the newest thing glows most. Older lines drop to about a third.
- **Scenes:** hyper realistic illustration, painted like a film still, with the live 3D hound standing in it. Match the hound's light, shadow and wet reflection to the picture. People are made up, never a likeness.
- **Ground:** the 10 foot grid from SiteLogix, drawn as chalk lines that brighten near the hound.
- **Tags:** bone tags name who has it. An orange tag means nobody does. Since the lines are orange too, use only one solid orange tag in a scene.
- **The found moment:** scan line, light through the gap, orange circle, then the words. Always in that order.

## Hound behavior

| State | What it does |
|---|---|
| Waiting | Looks around, blinks, ears twitch |
| Searching | Rolls and sniffs, eyes on the scan line |
| Found it | Stops, turns to you, ears up |
| Opening | Doors slide, room lights come on, camera goes in |

It never barks, begs or talks in dog jokes.

## Motion

- Scrolling drives the ball. Nothing takes the scroll away from the visitor.
- Moves last .3 to .9 seconds and ease out. Building sequences can run up to 13 seconds, with a slider.
- Anything that keeps moving has a pause button.
- With reduced motion on, show still pictures and all the words.
- Stop drawing when it is off screen. Drop the resolution before dropping frames.

## Words

- First person: "I read every page."
- Short sentences, commas instead of dashes.
- Say the price and the turnaround up front.
- Made-up jobs are labelled as made up, right where they show.
- Out: governance, pillars, operational ROI, leverage, solutions, source of truth.

| Instead of | Write |
|---|---|
| Request Workflow Audit | Buy a review |
| GMP & Multi-Trade Bid Leveling | Bid reviews |
| Structured around project risk and operational ROI | What it costs |
| Mandatory human-in-the-loop sign-off | I check it before you get it |

## Where each site uses it

| Piece | Ball site | Main site |
|---|---|---|
| Leads with | The hound, and buying a review | The tower going up, with the hound on site |
| Keeps | Compartments, price calculator, story | 4D films, project numbers, drone work |
| Shared | Mark, colors, type, grid, tags, buttons, footer, words | Same |
| Meeting point | "The schedule" door opens onto the 4D work | "Buy a review" goes to the ball site |

## Construction examples

Ideas for later. None of these are on the site yet.

| Example | What it shows | Where it goes |
|---|---|---|
| The wall | A hole nobody sealed | "Who's got it?" |
| The trench | Backfill nobody priced | Sitework sample |
| The tower | The schedule as a slider | Main site hero, "The schedule" door |
| The floor plan | The site as rooms | Menu |

Get the trade right before it ships. Luke checks every scene.

## Tokens to copy

```css
:root {
  --night: #111010; --ink: #171615; --wall: #C9C5C1; --bone: #F4F2EF;
  --orange: #EE4E10; --act: var(--orange);
  --block: "Hound Block Narrow", Impact, sans-serif;
  --text: "Special Gothic", "Helvetica Neue", Arial, sans-serif;
  --side: max(5vw, 18px); --r-btn: 13px; --r-panel: 20px;
}
```

## Before anything ships

- [ ] 390px and 1280px wide, no sideways scroll
- [ ] Tried on a real phone
- [ ] Keyboard works, focus is easy to see
- [ ] Reduced motion shows everything
- [ ] No text under 14px
- [ ] Made-up jobs say so
- [ ] Prices match on every page
