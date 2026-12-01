---
name: Fishing_gears Reel Lab
description: An interactive 3D teardown of real fishing gear, lit like an instrument panel at sea.
colors:
  tide-teal: "#2ef2df"
  tide-teal-bright: "#5cf8e9"
  tide-teal-ink: "#032220"
  tide-teal-day: "#00857a"
  tide-teal-day-bright: "#00b3a4"
  egi-orange: "#ff7a45"
  egi-orange-bright: "#ff8e5c"
  egi-orange-day: "#d94312"
  egi-orange-day-bright: "#ff5a26"
  night-sea-deep: "#040b10"
  night-sea-shallow: "#0f323d"
  night-surface: "#0a1921"
  night-ink: "#edf8f8"
  night-muted: "#98b8bf"
  day-sea-shallow: "#f3fbfb"
  day-sea-deep: "#cbe4e6"
  day-surface: "#ffffff"
  day-ink: "#0a1e24"
  day-muted: "#3d5a63"
  status-warn: "#ffb020"
  status-danger: "#ff5b52"
  viz-pull: "#4a9aff"
  fight-red: "#ff2a3e"
typography:
  display:
    fontFamily: "Syne, Saira Condensed, sans-serif"
    fontSize: "clamp(28px, 3.6vw, 48px)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Saira Condensed, Arial Narrow, Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.01em"
  title:
    fontFamily: "Saira Condensed, Arial Narrow, Arial, sans-serif"
    fontSize: "12.5px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.06em"
  body:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Saira Condensed, Arial Narrow, Arial, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.16em"
  data:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "15.5px"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
rounded:
  hair: "2px"
  xs: "6px"
  sm: "9px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  hair: "4px"
  sm: "8px"
  md: "14px"
  gutter: "18px"
  gutter-phone: "12px"
  panel: "356px"
components:
  button:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "8.5px 8px"
  button-active:
    backgroundColor: "{colors.tide-teal}"
    textColor: "{colors.tide-teal-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "8.5px 8px"
  dock-button:
    textColor: "{colors.night-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    height: "34px"
    padding: "0 11px"
  dock-button-active:
    backgroundColor: "{colors.tide-teal}"
    textColor: "{colors.tide-teal-ink}"
    rounded: "{rounded.pill}"
    height: "34px"
  panel:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.lg}"
    width: "{spacing.panel}"
  tech-pill:
    textColor: "{colors.tide-teal}"
    rounded: "{rounded.pill}"
    padding: "3px 8px"
---

# Design System: Fishing_gears Reel Lab

## Overview

**Creative North Star: "The Night Tide Lab"**

A lit instrument panel at sea. The 3D reel floats in deep water over a faint depth chart (contour lines, sounding numbers, a compass rose), and every control around it reads like a fish finder or chartplotter: condensed uppercase labels, monospaced readouts, glowing teal state. Egi orange is the lure in the water: it flashes where something happens, never as wallpaper.

Night Sea is the signature theme and the reference for new work. Day Chart is an equal, complete theme for daylight and outdoor use on a phone at the water's edge, not a reduced fallback: every decision ships in both, and each theme has its own values from the same roles rather than an automatic inversion.

Controls are tactile and sporty. Buttons lift on hover, press down with a spring and glow teal when on, closer to a game HUD than a settings page, but always in the service of the reel. The 3D model is the content; panels are frosted glass that keep the sea visible behind them.

**Key Characteristics:**
- Deep-water backdrop with a depth-chart overlay, in both themes.
- One teal for state and focus, one orange for action and spectacle.
- Condensed uppercase display type for controls and labels; mono for every number.
- Frosted, blurred floating panels with soft shadows and a teal-to-orange top edge.
- Springy, physical interaction feedback.

## Colors

Two accents on a deep, cool sea: Tide Teal carries state, Egi Orange carries action.

### Primary
- **Tide Teal** (night `{colors.tide-teal}`, day `{colors.tide-teal-day}`): pressed and selected states, focus rings, kickers, links, the active dock view, the drag setting line in charts. The brighter step (`tide-teal-bright` / `tide-teal-day-bright`) is for glows and gradients only. Text on a teal fill uses `tide-teal-ink` at night and white by day.

### Secondary
- **Egi Orange** (night `{colors.egi-orange}`, day `{colors.egi-orange-day}`): the egi lure colour. The brand eyebrow dot, the Drag demo button's border, spool-slip readings in charts, fight action. It shares the hero word and the panel's top edge with teal as a gradient.

### Neutral
- **Night Sea Deep / Shallow** (`{colors.night-sea-deep}` → `{colors.night-sea-shallow}`): the backdrop gradient, lit by a faint teal aurora and a hint of coral.
- **Night Surface** (`{colors.night-surface}`): solid fills inside the panel (buttons, cards). The panel itself is the same colour at 82% opacity with an 18px blur.
- **Night Ink / Muted** (`{colors.night-ink}`, `{colors.night-muted}`): primary text and secondary text, captions and spec labels.
- **Day Sea Shallow / Deep, Day Surface, Day Ink / Muted**: the Day Chart equivalents of each role.
- Hairlines are ink at 13–14% (`line`) and 24–26% (`line-strong`) opacity.

### Status and data
- **Warn** (`{colors.status-warn}`) and **Danger** (`{colors.status-danger}`) are reserved for fight and failure states and always ship with a label.
- **Viz Pull** (`{colors.viz-pull}`) is the fish-pull line in charts; the drag line is teal and the slip wash is orange.
- **Fight Red** (`{colors.fight-red}`) is the fight overlay's danger vignette and failure banner only, always as one hue at varying alpha (the `--fight-red` channel token).

### Named Rules
**The Two Accents Rule.** Teal means "on, selected, here". Orange means "act, it's happening". No third accent; status colours are not decoration.
**The Own Values Rule.** Day Chart and Night Sea each define every token. Never derive one theme by inverting the other.

## Typography

**Display Font:** Syne 800 (with Saira Condensed)
**Body Font:** Plus Jakarta Sans (with the system UI stack)
**Label/Control Font:** Saira Condensed 600–800
**Data Font:** JetBrains Mono 500–600, tabular numerals

**Character:** a wide, chunky display face for the reel's name against a narrow, engineered condensed face for every control: a product badge on an instrument.

### Hierarchy
- **Display** (800, clamp(28px, 3.6vw, 48px), 0.92): the reel's name only, uppercase, the last word filled with the teal-to-orange gradient.
- **Headline** (800, 24px, 1.05): panel card titles, uppercase.
- **Title** (700, 12.5px, 1.1, 0.06em): button and dock labels, uppercase.
- **Body** (400, 14.5px, 1.5): explanations in the panel; 13.5px muted for secondary paragraphs.
- **Label** (700, 11–11.5px, 0.05–0.16em, uppercase): kickers, spec captions, slider labels. 11px is the floor for any text.
- **Data** (600, 15.5px, tabular): specs, readouts, line length, chart values.

### Named Rules
**The Numbers Are Mono Rule.** Every measured or simulated value (kg, m, turns, ratios) is set in the data face with tabular numerals.
**The Uppercase Controls Rule.** Controls and labels are condensed uppercase with positive tracking; sentences in the panel stay in sentence case.

## Layout

The 3D stage fills the viewport. Chrome floats over it on the gutters (18px, 12px on phones, honouring safe-area insets):

- **Title block** top left: eyebrow, display name, subtitle, spec row.
- **Utility bar** top centre-right: progress, language and theme pills.
- **Panel** right (356px wide, full height): card on top, part list, controls grid in two columns, sliders.
- **Dock** bottom centre of the stage: camera views with keyboard numbers.
- **Line chip and scale bar** bottom left.

Breakpoints: 1240px and 1180px tighten the desktop layout; at 760px the panel becomes a bottom sheet (up to about half the height), the part list scrolls sideways and controls go to three columns; 520px compacts further. The panel scrolls internally; the page itself never scrolls.

## Elevation & Depth

Layered and lit. Panels and chips are frosted glass (translucent surface, 12–18px backdrop blur) with soft, cool shadows; active controls add a teal glow. At night the shadows deepen and the large one gains a faint teal edge.

### Shadow Vocabulary
- **Small** (`0 4px 14px rgba(8,36,44,.08)` day / `0 6px 18px rgba(0,0,0,.34)` night): chips and pills.
- **Medium** (`0 12px 30px …` / `0 14px 36px …`): dock and utility bar.
- **Large** (`0 20px 48px …` / `0 24px 56px …, 0 0 0 1px teal 10%`): the panel.
- **Glow** (`0 4px 14px` accent glow): pressed and hovered controls.

### Named Rules
**The Sea Shows Through Rule.** Floating chrome is translucent and blurred so the water and chart stay visible; nothing over the stage is fully opaque except text and controls.

## Shapes

Rounded but technical, on one radius scale (`--r-hair` 2px, `--r-xs` 6px, `--r-sm` 9px, `--r-md` 12px, `--r-lg` 16px, `--r-pill`). Controls use `--r-sm`, the panel `--r-lg`, smaller insets `--r-xs` to `--r-md`. Anything that floats alone on the stage (dock, pills, chips, the line chip) is a full pill (999px). Part numbers and markers are circles. The panel carries a 3.5px teal-to-orange stripe across its top edge.

## Components

### Buttons
Tactile and confident.
- **Shape:** gently rounded (9px), 1px `line-strong` stroke on a solid surface.
- **Label:** title type, uppercase.
- **Hover / Focus:** lifts 1.5px, border turns teal, soft teal shadow; focus shows a 2.5px teal outline offset 2px.
- **Active (press):** drops back and scales to 0.97 on a spring (`cubic-bezier(.22,1.28,.36,1)`).
- **On (aria-pressed):** teal fill, teal-ink text, teal glow.
- **Action variant:** the Drag demo button keeps an orange-tinted border and glows orange on hover.
- **Disabled:** 42% opacity, not-allowed cursor.

### Dock
A pill-shaped tray of camera views, each a 34px pill with its key number in a small mono badge; the active view is filled teal.

### Pills and chips
Utility pills (progress, language, theme) and the line chip are frosted pills with a hairline. The tech pill beside the eyebrow is teal text on soft teal with a 40% teal border, in mono.

### Panel
Frosted glass, 16px corners, large shadow, gradient top stripe. Card content uses a teal uppercase kicker, an uppercase headline and body text; the part list uses numbered circles that fill teal when selected.

### Sliders
Native range inputs tinted with the accent, labelled in uppercase label type with a mono readout.

### Charts
Canvas charts on the panel surface: hairline grid, 2px lines, pull in Viz Pull blue, drag setting in teal, slipping shaded in orange, text in ink tokens and every value in mono.

### Part pins
Numbered circular markers on the model, dark on light by day and light on dark at night, with a hover label.

## Do's and Don'ts

### Do:
- **Do** design every new screen for Night Sea first and ship its Day Chart values in the same change.
- **Do** use Tide Teal for state and focus and Egi Orange for action and spectacle, nothing else.
- **Do** set every number in JetBrains Mono with tabular numerals.
- **Do** keep floating chrome translucent and blurred over the stage, with pill shapes for anything that floats alone.
- **Do** give controls physical feedback: lift on hover, spring on press, glow when on.
- **Do** leave room for French: labels run longer than in English.

### Don't:
- **Don't** add a third accent colour or use status colours decoratively.
- **Don't** make the panel or dock opaque over the 3D stage.
- **Don't** set controls in the body font or in sentence case.
- **Don't** use Daiwa logos or trademark styling as decoration; product names identify the gear only.
