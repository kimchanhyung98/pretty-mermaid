# Maintaining the Pretty Mermaid guide

**English** | [한국어](README.ko.md)

## Build locally

You need Node.js 22.20.0 or later, npm, and Chrome.
If Chrome is in a custom location, set `CHROME_PATH` to the path of the executable.
On Linux, install Korean fonts too.
Run these commands from the repository root.

```sh
node --test tests/*.test.mjs
node guide/build.mjs
```

- Open `_site/index.html` in a browser to check the themes and examples.
- Check the English README previews in `_site/images/` and the Korean previews in `_site/images/ko/`.
- The guide opens in English by default, regardless of the browser language.
  Add `?lang=en` or `?lang=ko` to the URL to open the guide in a specific language.
  Switching languages in the sidebar updates the URL and keeps the current example open.
- The build leaves your saved theme and recent settings unchanged.
- Git ignores `_site/` and `.temp/`.

## Edit examples

- Edit the English examples in [samples.md](samples.md) and the Korean examples in [samples.ko.md](samples.ko.md).
  The build stops if the example IDs, order, or diagram types differ between the two files.
- Use a level 2 heading for each category.
- For each example, use a level 3 heading with `[Type · Description]` as the link text and the example page as the destination.
  Put one Mermaid code block below the heading.
  Before `#` in the URL, add `?lang=en` for English or `?lang=ko` for Korean.
  The part of the URL after `#` is the unique example ID.
  Keep the ID when you rename an example so existing links still work.
- [catalog.mjs](catalog.mjs) reads the headings and source code.
  [render.mjs](render.mjs) builds the guide with the same renderer as the skill.
  Edit the examples for **00 Design guide** in [guide-data.mjs](../skills/pretty-mermaid/assets/viewer/guide-data.mjs).
  In that file and the viewer, write both translations together as `t('한국어', 'English')`.
- Longer English labels on C4 relationships can overlap cards.
  Adjust `$offsetX` in `UpdateRelStyle` separately for each language.
- [verify.mjs](verify.mjs) opens each diagram in offline Chrome for every language and theme.
  It also checks the English view for Korean text.
  Inspect the diagrams for clipped text and misplaced connectors.
- When you change the previews, update the examples and themes in [screenshots.mjs](screenshots.mjs) and the links in the [English README](../README.md) and [Korean README](../README.ko.md).

## GitHub Pages

- Before the first deployment, go to Settings → Pages → Build and deployment → Source in the repository and select GitHub Actions.
- For pull requests targeting `main`, the [workflow](../.github/workflows/pages.yml) runs the tests and build without deploying.
  It runs the full test suite on Node.js 22.20.0 and 24.
  On 22.20.0, it checks that only `pretty-mermaid` installs in an empty directory and that the installed files match the skill directory in the repository.
  On 24, it builds the guide and verifies all six themes.
  After a push to `main` or a manual run on `main`, the workflow deploys `_site/` if all checks pass.
- Both READMEs use image URLs from the published guide.
  Local preview changes appear on GitHub after deployment.
