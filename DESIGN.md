---
name: study-ai
description: A personal library of class PDFs, summarized and practised topic by topic.
colors:
  paper: "#fff"
  paper-tint: "#fbfcfc"
  paper-shade: "#e7eaf0"
  ink: "#2d3138"
  ink-soft: "#373c44"
  muted-slate: "#646b79"
  shelf-slate: "#5d6b89"
  board-slate: "#48536b"
  hairline: "#cfd5e2"
  library-blue: "#0172ad"
  library-blue-deep: "#015887"
  on-blue: "#fff"
  wrong-red: "#883935"
  right-green: "#1d6a54"
typography:
  display:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "clamp(2.074rem, 5vw, 3.4rem)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "2.074rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "1.728rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  input: "4px"
  card: "6px"
  tag: "8px"
  pill: "999px"
  spine: "3px"
  hinge: "2px"
spacing:
  3xs: "2px"
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
  3xl: "96px"
components:
  button-primary:
    backgroundColor: "{colors.library-blue}"
    textColor: "{colors.on-blue}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "0 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.library-blue-deep}"
  button-quiet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.library-blue}"
    rounded: "{rounded.input}"
    padding: "0 24px"
    height: "44px"
  pick:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.tag}"
    padding: "0 12px"
    height: "32px"
  pick-selected:
    backgroundColor: "{colors.library-blue}"
    textColor: "{colors.on-blue}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.input}"
    padding: "0 12px"
    height: "44px"
  book-spine:
    backgroundColor: "{colors.library-blue}"
    textColor: "{colors.on-blue}"
    width: "3rem"
    height: "12rem"
  modal:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "40px"
---

# Design System: study-ai

## Overview

**Creative North Star: "A Biblioteca Pessoal"**

study-ai is the student's own library. Every class is a book with a spine on a shelf. Every category is a bookcase, and every subject is a board in it. Opening a class lifts the book off the shelf, turns its cover and lands on its title page. Moving from the summary to a topic turns a page, and going back closes the book into its slot. The interface is the room around these objects: white paper, thin rules and quiet type, so the books and the text carry the identity.

The system is calm and bookish without being antique. EB Garamond gives headings the voice of a printed book. IBM Plex Sans keeps forms, labels and long reading plain and legible. One blue is the only colour that asks for action. The slates belong to the furniture: shelves, boards and rules.

It rejects three looks outright:
- the generic SaaS dashboard (shadowed cards, gradients, icons in circles, big vanity metrics);
- the gamified children's app (saturated colour, mascots, confetti, points and badges);
- the corporate learning platform (grey tables, dense menus, an academic-system feel).

**Key Characteristics:**
- Books, not cards: content that represents a class is drawn as a physical book (spine, cover, page).
- Flat paper interface; depth only for library objects.
- One action colour (library blue); slate for furniture; red and green only for verdicts.
- Serif headings, sans body, Portuguese UI copy in sentence case.
- Every appearance and disappearance is animated, and every animation has a reduced-motion fallback.

## Colors

A cool, paper-white palette: ink greys for text, slates for the furniture, and one saturated blue reserved for what the student can do.

### Primary
- **Library Blue** (#0172ad): primary buttons, links, selected picks and the focus ring. It is also one of the book colours.
- **Library Blue Deep** (#015887): hover and pressed state of anything blue, and a book colour.

### Secondary
- **Shelf Slate** (#5d6b89): list markers, the border of key points, a book colour.
- **Board Slate** (#48536b): the heavy 3px rule over a bookcase, the table of contents and the exercises, and the 12px shelf board.

### Neutral
- **Paper** (#fff): the page.
- **Paper Tint** (#fbfcfc): the upload and question desks, the inline rename field.
- **Paper Shade** (#e7eaf0): pressed states, progress tracks, page edges, the light book colour.
- **Ink** (#2d3138): headings and primary text.
- **Ink Soft** (#373c44): body text, a book colour.
- **Muted Slate** (#646b79): hints, counts, meta, input borders.
- **Hairline** (#cfd5e2): 1px rules and outlines.

### Status
- **Right Green** (#1d6a54): correct answers and success toasts.
- **Wrong Red** (#883935): wrong answers, invalid fields and error dialog titles.

### Named Rules
**The One Blue Rule.** Library blue means "you can act here". Never use it as decoration. Tints of it (6% to 32% mixed into paper) only mark selection or progress.

**The Furniture Rule.** Slates are for structure: boards, heavy rules, markers. They never colour text that asks for action.

## Typography

**Display font:** EB Garamond (fallbacks ui-serif, Georgia), weight 500 only, slightly tightened (-0.02em). It is a book face for titles, numerals and anything printed on a book.
**Body font:** IBM Plex Sans (fallbacks ui-sans-serif, system-ui), 400 and 600. It is the working face for forms, labels and reading.

### Hierarchy
- **Display** (500, clamp 2.074rem to 3.4rem, line-height 1.05): the title page of a class or topic, measure 22ch.
- **Headline** (500, 2.074rem): bookcase names, "Exercícios", chapter titles and their numerals, question numbers.
- **Title** (500, 1.728rem): shelf (subject) names, the upload desk title, dialog titles. Inside a labelled bookcase, a shelf drops to 1.44rem.
- **Lead** (400, 1.2rem, line-height 1.6, max 62ch): the overview under a title, chapter summaries, question statements.
- **Body** (400, 1rem, line-height 1.55, max 65ch): everything else.
- **Label** (600, 0.875rem): field labels. Hints, counts and meta use the same size at 400 in muted slate.

### Named Rules
**The Printed Matter Rule.** The serif is for what would be printed in a book: titles, spines, covers, chapter and question numerals, quoted source passages. Controls and labels are never set in it.

**The Sentence Case Rule.** Labels, buttons and tags are sentence case and never tracked. There are no eyebrows and no small caps.

## Layout

- **Container:** max 1200px, centred, gutters of 48px, then 24px below 60rem and 16px below 40rem.
- **Work layouts:** a desk column (minmax(0, 21rem)) sits beside the content, 64px apart. The desk is sticky on wide screens and stacks above the content below 60rem.
- **Reader layout:** the table of contents (minmax(0, 17rem), sticky) sits 96px from chapters capped at 44rem.
- **Shelves:** auto-fill columns of minmax(17rem, 1fr). A shelf row scrolls sideways when a subject outgrows it.
- **Rhythm:** spacing comes only from the scale (2px to 96px). Sections are separated by 96px. Within a block, 16px to 24px.
- **Breakpoints:** 60rem (two columns become one) and 40rem (tighter gutters).

## Elevation & Depth

The interface is flat paper separated by hairlines and heavy slate rules. Depth is reserved for objects that exist in the library: book spines, the shelf board, the cover on the title page, the 3D book that flies open, and the toast that sits over the page.

### Shadow Vocabulary
- **Shelf drop** (`0 10px 14px -12px color-mix(in oklab, ink 45%, transparent)`): under a shelf board.
- **Spine shading** (a `linear-gradient` across the spine: ink/20% at the left edge, clear from 30% to 62%, ink/24% at the right edge): the roundness of a book spine. It only darkens, so the title's ground never gets lighter than the book colour.
- **Hinge shading** (a `linear-gradient` from the hinge: ink/24% at 0, ink/8% at 4%, clear at 12%): where a cover folds into the spine (title-page cover and the 3D book).
- **Cover lift** (`0 18px 30px -22px ink/60%`): the cover on the title page.
- **Toast float** (`0 12px 24px -16px ink/50%`): a success toast.

### Named Rules
**The Weight Rule.** If it isn't a book, a shelf or something floating over the page, it has no shadow. Panels, desks, questions and dialogs are hairline-bordered paper.

**The Round Spine Rule.** A book's roundness is shaded across its whole width with a gradient, never drawn as a hard stripe down one side.

## Shapes

- Inputs and buttons have 4px corners, and desks, options and dialogs 6px. Picks have 8px corners, and progress bars are pills (999px).
- Book spines have a 3px top (spine), and covers are 2px at the spine (hinge) and 6px at the fore-edge (card), like a bound book.
- Rules come in two weights: 1px hairline for separation, and 3px board slate to open a major section (bookcase, contents, exercises, key points).
- Pending work is drawn as a 1px dashed muted outline that fills with blue as time passes.

## Logo

Two spines from the shelf on a board: one standing in ink 2 (`#373c44`), one leaning on it in library blue (`#0172ad`), on an ink (`#2d3138`) shelf. They carry the same double bands as the books on the home page. Blue is the only accent, as in the rest of the app.

| File | Use |
|---|---|
| `static/logo-lockup.svg` | The mark with the name "study-ai" in EB Garamond 500 (outlined, its baseline on the shelf). The top bar shows it 34px tall. |
| `static/logo-lockup-dark.svg` | The lockup on dark grounds. |
| `static/logo.svg` | The mark alone, on paper. |
| `static/logo-dark.svg` | On dark grounds: light spines, paper shelf, ink bands. |
| `static/logo-mono.svg` | One colour (`currentColor`), with the bands cut out as holes. |
| `static/favicon.svg` | The small-size cut for 16–32px: no bands, wider spines, a steeper lean. Switches to light colours in a dark browser theme. |
| `static/apple-touch-icon.png` | 180px home-screen icon on white. |

- Below 32px use the favicon cut, since the bands and the gap between the books close up.
- Keep clear space of at least the standing spine's width on every side.
- Never recolour the books outside the palette, add shadows or outlines, or stretch the mark.

## Components

### Buttons
Solid and quiet, nothing else.
- **Primary:** library blue with white 600 text, 44px tall, 4px corners. It fills the width of a desk and is auto width inline. Hover is the deep blue. Active moves it down 1px. Disabled sits at 55% opacity, and busy shows a progress cursor.
- **Quiet:** paper background, blue text and a blue 1px border. Hover adds a 6% blue tint. It is used for "Voltar", "Cancelar", "Abrir o PDF" and "Responder".
- **Focus:** both use a 2px library blue outline at a 2px offset.

### Picks
Soft tags with 8px corners, 32px tall, with a hairline border and soft ink text. They are quick choices under a field and the difficulty radios. Hover turns the border and text blue. Selected (aria-pressed or a checked radio) is solid blue with white text; the blue blooms from the centre (scale 0.7 to 1 with a fade, 320ms) and fades back out when it is let go.

### Inputs
Paper fields, 44px tall, with a 1px muted-slate border. Hover darkens the border to soft ink, focus adds a blue outline and border, and an invalid field after use turns the border wrong red. The file drop is a dashed panel that tints blue on hover.

**Inline rename** is the exception. The heading it replaces gives way to a field set in the heading's own serif and size. The field sits on paper tint with a 2px underline that is muted at rest and blue on focus, and it has no box outline. "Salvar" and "Cancelar" sit beside it.

### Book spine (signature)
A 3rem to 5.75rem wide, 11.25rem to 13rem tall spine, with the title set vertically in the serif and two thin bands near the top and bottom. Its colour and height follow the class id (blue, shelf slate deepened with 20% ink, paper shade, deep blue, soft ink; every spine keeps its title at 4.5:1 or better), so a book keeps its look everywhere. Each book is a 3D object: the front cover (the title-page cover in small, 0.72 of the height deep, title in the serif) hangs edge-on from the right of the spine. On hover and focus the book is drawn partway off the shelf toward the reader and turns 38° about its own centre, so the cover and its title face the reader; the spine shades as it turns from the light. A click flies on from that pose. The same object appears as the cover on the title page and as the 3D book that opens.

### Shelf and bookcase
A bookcase is a category name over a 3px board-slate rule. A shelf is the subject name over a row of spines standing on a 12px board-slate board, with a soft drop shadow.

### Dialogs and toasts
- **Error dialog:** 28rem of paper with a hairline border, and a title in wrong red with what happened and what was kept. It rises in over a 45% ink backdrop.
- **Toast:** bottom right, with a right-green message, a link to act and "Fechar". It slides in from its corner and leaves the same way.

### Navigation
A serif "study-ai" wordmark top bar. On inner pages, a quiet back button sits beside breadcrumbs (muted text, blue links). The table of contents has a sliding marker: a 7% blue wash with a 3px blue left edge.

### Questions and verdicts
Each question is numbered with a large serif numeral. The options are bordered rows with a circled serif letter that fills blue when chosen. The verdict is a paper-tinted block with a 3px left border, green when right and red when wrong. The source quote is in the serif.

## Do's and Don'ts

### Do:
- **Do** draw anything that stands for a class as a book: spine, cover or page.
- **Do** keep every colour behind a token in `static/tokens.css`, and keep library blue (#0172ad) for actions, links, selection and focus.
- **Do** open major sections with the 3px board-slate rule, and separate everything else with 1px hairlines.
- **Do** animate every appearance and disappearance, using only transform and opacity with the existing easings (ease-out in, ease-in out, 220ms to 420ms), and give each animation a reduced-motion fallback.
- **Do** keep long LLM waits visible as a dashed outline that fills (book or exercise) plus a progress bar and a time estimate.
- **Do** give every interactive element an instant 2px blue focus-visible outline, except the inline rename field, whose underline turns blue.

### Don't:
- **Don't** make it look like a generic SaaS dashboard: no shadowed cards, gradients, icons in circles or big vanity metrics.
- **Don't** make it look like a gamified children's app: no saturated palettes, mascots, confetti, points or badges.
- **Don't** make it look like a corporate learning platform: no grey data tables, dense menus or a system-admin feel.
- **Don't** put a shadow on anything that isn't a book, a shelf or a floating toast.
- **Don't** set labels or buttons in the serif, in capitals or tracked.
- **Don't** let an element pop in or vanish without motion.
