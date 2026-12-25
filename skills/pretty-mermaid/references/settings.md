# Requests and settings

- Set `SKILL_DIR` to the directory containing `SKILL.md`.
  Run all commands from the project root where settings and output belong.
- Before writing a new diagram, check `node "$SKILL_DIR/scripts/render.mjs" --show-settings`.
  For each setting, use the current request first, then the last successful render if requested, then project preferences, then the [defaults](../assets/defaults.json).
  This check runs without a browser or dependency installation.
- Requests such as “Explain this in Mermaid” or “머메이드로 작성해” refer to the current discussion.
  Reply and write new text in Korean for Korean requests, including requests with English technical terms.
  Use English by default and follow explicit language instructions for the requested output.
  Pass `--lang en` or `--lang ko` when rendering, even with `--last`.
  Language is specific to each request.
- When `diagram` is `auto`, choose the type that fits the subject.
  Use the requested syntax for a specific type.
  Preserve the type and direction of existing source unless the user asks for a change.
- For “default theme, top to bottom”, use `--theme dark --direction TD`.
  Use `TD` for top to bottom, `LR` for left to right, `BT` for bottom to top, and `RL` for right to left.
  The direction option affects only the top-level flowchart declaration in the rendered copy.
  It leaves the input file and other diagram types such as sequences intact.
- For “like before” or “이전처럼”, include `--last` in both the settings check and render command.
  A previous direction applies only to flowcharts without one.
  Only an explicit `--direction` overrides a direction in the source.
  For “like before, left to right, without the grid”, use `--last --direction LR --no-grid`.
  If there is no history, use project preferences and defaults.

## Change preferences

- Treat ordinary render requests and one-time changes as temporary.
  Use `--save-settings` only for explicitly requested preferences such as “from now on”, “always”, or “save as default”.
  If the user requests both saving and rendering, save first and run the render separately.
  Use `--reset-settings` only when the user asks to clear all project preferences.

```sh
node "$SKILL_DIR/scripts/render.mjs" --show-settings --last --no-grid
node "$SKILL_DIR/scripts/render.mjs" --save-settings --theme explorer-light --direction LR --no-grid
node "$SKILL_DIR/scripts/render.mjs" --save-settings --diagram sequenceDiagram --format svg
```

## Storage

- Store only chosen preferences in `.pretty-mermaid.json` at the project root.
  For example, `{"theme":"explorer-dark","grid":false}` sets two preferences.
  Use `true` or `false` for `grid`, or use `null` or `--auto-grid` to follow the theme.
  Set `diagram` to `auto` or a Mermaid declaration such as `flowchart` or `sequenceDiagram`.
  The default `format` is `png`.
  The renderer also accepts `svg`, `html` for interactive demos, or a comma-separated combination.
  For Markdown, pass `--format png` to override a saved demo format.
- After a fully successful render, `.temp/pretty-mermaid/last.json` records just the five settings.
  A batch with multiple diagram types records `auto` as the type.
  The record excludes source text and file paths, and the renderer leaves the installed skill files intact.
  Changing the theme or grid in a demo leaves document images and saved settings unchanged.
