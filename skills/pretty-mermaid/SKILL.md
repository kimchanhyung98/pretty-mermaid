---
name: pretty-mermaid
description: >-
  Create, edit, and explain Mermaid diagrams for workflows, code execution, system architecture, and relationships.
  Use for flowcharts, sequence diagrams, charts, and follow-ups such as “draw it like before”, “머메이드”, or “머메이드로 설명해 줘”.
  Embed themed PNGs in Markdown documents and keep editable Mermaid source files alongside them.
  Answer syntax questions and requests for prose without rendering a diagram.
---

# Pretty Mermaid

- When the user says only “Mermaid” or “머메이드”, diagram the subject of the preceding discussion.
- For a source-only request, return the Mermaid source and skip rendering.
- For document requests, edit the target document in place.
  For a standalone diagram, return the PNG and its editable `.mmd` file without changing a document.
  Reserve HTML for an explicitly requested interactive demo.

## Language

- Use English by default.
  For a Korean request, reply in Korean and write all new content in Korean, including explanations, diagram titles, roles, nodes, edge labels, notes, descriptions, and comments.
  Treat Korean sentences with English technical terms as Korean.
  Use the user's own words to identify the request language, even when the supplied code or diagram uses another language.
- Honor explicit language choices for the parts they apply to.
  For example, for “API 인증 과정을 영어로 그려 줘”, explain the result in Korean and write the diagram in English.
  Keep code identifiers, API names, and literal values intact.
- For each render, pass `--lang en` for an English diagram or `--lang ko` for a Korean diagram.
  This controls automatic labels.
  Write new Mermaid text in the chosen language yourself.
  When rendering existing source, preserve its wording unless the user asks for translation.
- Choose the language again for each request, including when using `--last`.

## Interpret the request

- Set `SKILL_DIR` to the directory containing this file.
  Run `node "$SKILL_DIR/scripts/render.mjs" --show-settings` from the project root before writing a new diagram.
- Apply the current request first.
  Include `--last` in both the settings check and the render command only for requests such as “like before” or “이전처럼”.
  Otherwise use project preferences, then the [defaults](assets/defaults.json).
- Follow the [settings guide](references/settings.md) to save preferences only when the user explicitly asks.
  Use command options for one-time changes.
- Use `--theme dark` for the default theme, `--direction TD` for top to bottom, `--direction LR` for left to right, and `--no-grid` to hide the grid.

## Create and deliver the diagram

- Use the requested diagram type.
  With `auto`, choose a flowchart for branches or a sequence diagram for calls in order.
  Keep an existing diagram's direction and type unless the user asks to change them.
- A card's role, title, and body are independently optional.
  Preserve omitted role headers.
  Use the [authoring guide](references/authoring.md) for English and Korean role names, optional fields, and branches.
  Read just the examples you need from the [English flowchart](assets/example.mmd), [Korean flowchart](assets/example.ko.mmd), [mixed diagrams](assets/examples.md), or [Explorer examples](assets/explorer.md).
- Save each diagram as a separate `.mmd` file in the document's existing asset directory or a `diagrams/` folder beside the document.
  Match the filename stem to the [diagram ID](references/authoring.md#write-a-flowchart) so the image and source share a name.
  When converting a Mermaid block, preserve its source in that file before replacing the block.
- Render into the same directory.
  Pass `--format png` for Markdown even when reusing previous settings, unless the user requests another format.
  Batch diagrams that share the same settings and output directory.
  For example, for `docs/access.md`, run the following command from the project root.

```sh
node "$SKILL_DIR/scripts/render.mjs" --lang en --format png --out docs/diagrams docs/diagrams/login.mmd
```

- Check the rendered image for language, clipping, and arrow direction before editing the document.
  If a card hides a return arrow, rerender the flowchart with `--native --replace` and check the path again.
  Insert it in the relevant section with localized alt text and paths relative to the document.
  Link the image to its editable source.

```md
[![Login flow](diagrams/login.png)](diagrams/login.mmd)
```

- For follow-up edits, update the same source and rerender its image with `--replace`.
  Reuse the existing Markdown link and preserve unrelated content.
- If rendering fails, report the error and keep the source.
  Do not insert broken links, link to stale images, or substitute an HTML page.
- See [local rendering](references/rendering.md) for themes, multiple formats, updates, and error handling.
- For external images, follow the [download and inspection steps](references/rendering.md#external-images) first.
  The renderer never fetches remote images automatically.
- Verify both paths from the document and report any skipped diagrams in the user's language.
