# Markdown CV generator

This project turns a structured Markdown file into a self-contained HTML CV and a ready-to-share A4 PDF. Its layout reproduces the supplied Figma frame.

## Generate the CV

```bash
npm install
npm run generate -- content/cv.md
```

The command creates both outputs:

- `dist/cv.html`: the standalone browser version;
- `dist/cv.pdf`: the A4 PDF generated from that exact HTML rendering.

The HTML contains its CSS, fonts and portrait, so it can be moved or shared on its own. PDF generation requires Google Chrome, Chromium, or Microsoft Edge. If the browser is installed in a custom location, set `CV_CHROME_PATH` to its executable.

To generate only the HTML:

```bash
npm run generate:html -- content/cv.md
```

## Preview while editing

```bash
npm run dev -- content/cv.md
```

Open the URL displayed in the terminal. Restart the command after changing the Markdown file; Vite watches application and style changes, while the selected Markdown is loaded when the server starts.

## Markdown format

The YAML front matter contains the identity block:

```yaml
---
name: Ryan Scordino
headline:
  - Fullstack Engineering
  - Software + Design
contacts:
  - label: hi@example.com
    href: mailto:hi@example.com
portrait: /portrait.png
---
```

Every level-one heading is a CV section. The generator requires `Profile`, `Educations`, `Skills`, and `Experiences` (French aliases are accepted). Every level-two heading is an entry within that section:

```markdown
# Experiences

## Software Engineer

Company | 2025 - Now

A short description.

- First responsibility
- Second responsibility
```

Standard Markdown is supported inside entries, including links, bold text, lists and hard line breaks.

## Use another Markdown file

The input can be anywhere on disk:

```bash
npm run generate -- /absolute/path/to/another-cv.md
```

For the portrait to be embedded in the standalone HTML, place it in `public/` and reference it with an absolute web path such as `/portrait.png`.
