# Local rendering

- Use Node.js 22.20.0 or later, npm, and Chrome or Chromium.
  Set `CHROME_PATH` to the executable path if Chrome is outside its default location.
- Run `node "$SKILL_DIR/scripts/render.mjs" --help` for command options.
  Help and the theme list default to English.
  For Korean, use `--help --lang ko` or `--list-themes --lang ko`.
- On first use, the renderer installs dependencies from the [lockfile](../scripts/package-lock.json) into `.temp/pretty-mermaid/` in the working directory.
  Subsequent runs reuse that cache.
  The renderer creates a `.gitignore` in the cache only if one is missing, to exclude the entire cache.
  Existing ignore rules and tracked files stay intact.
  Parsing and capture run offline in a local browser.
  The bundled renderer works without a separate Mermaid CLI or remote API key.

## Render diagrams for Markdown

```sh
node "$SKILL_DIR/scripts/render.mjs" --lang en --format png --out docs/diagrams docs/diagrams/login.mmd docs/diagrams/logout.mmd
```

- The agent saves the editable `.mmd` files and inserts the images in the target document.
  The renderer reads the inputs and writes one PNG per diagram by default.
  It can also read Mermaid blocks from Markdown, but it leaves the input document unchanged.
  Use the [Markdown example](../SKILL.md#create-and-deliver-the-diagram) to link each image to its source.
- Pass the files for the same settings and directory in one command.
  Use `--lang en` or `--lang ko` for automatic labels.
  The renderer preserves the wording in the source.
  Without an explicit language, each diagram uses Korean if its source contains Hangul and English otherwise.
  Language is excluded from project preferences and `--last`.
- Use `--format svg` for SVG or `--format png,svg` for both image formats when requested.
  Existing files in other formats stay intact.
- Use `--jobs 1` through `--jobs 4` to set the number of capture tabs.
  The default is two tabs, or one on systems with at most two CPUs or less than 8 GiB of memory.
- Check that the output belongs to the diagram being edited before using `--replace`.
  With this flag, the renderer skips files whose inputs, settings, renderer, and content still match.
  Gantt charts with a visible today marker and HTML demos that include them are rendered again to show the current time.
  Use `todayMarker off` to hide the marker and reuse cached output.
- Concurrent renders to the same directory publish files and update the cache one job at a time.
  Without `--replace`, the first job to publish a filename keeps it and the next reports a conflict.
  With `--replace`, only regular files can be replaced.
  If publishing fails, the renderer rolls back files it added or replaced.
  If another job changes the output and the current job needs a file it did not prepare, the renderer preserves the existing result and reports an error.
  Wait for the other job to finish, then retry with the full input set.
- If a forced shutdown or failed recovery leaves `.pretty-mermaid-publish/` in the output directory, first check for a running renderer.
  Once the job has stopped, inspect the `.old` backups and output files, recover any needed files, remove the transaction directory, and retry.

## Interactive demo

- For an explicit demo request, use `--format html` with all inputs in one invocation.
  Each `index.html` includes the source of every diagram, so group only materials that share an audience.
  To update a demo, pass all inputs again with `--replace`.
- The sidebar controls language and theme.
  Open `00 Design guide` for design examples or select `Compare` to see Mermaid's original rendering.
  A multilingual demo opens in the first diagram's language.
  Use a URL such as `index.html?lang=ko&theme=explorer-dark&grid=on#review` to share a specific view.
  These controls affect only the demo.
  To apply a different theme to a document image, rerender the PNG with `--theme` and `--replace`.

## Themes and grid

- Set the theme with a flag such as `--theme light`.
  The default is `dark`.
  Run `node "$SKILL_DIR/scripts/render.mjs" --list-themes` to list the names.
- For a file explorer layout, use `explorer-light` or `explorer-dark`.
  In architecture diagrams, `service api(server)[Gateway]` adds a `Gateway` tab above the icon, while `service api(server)` omits it.
  Timelines have a color strip to the left of events, and Kanban boards have a strip above each column.
  Venn diagrams and treemaps retain their native shapes.
- For cards with color-coded role headers and group titles, use `linework-light` or `linework-dark`.
  The background is neutral, and cards without an explicit role omit the header.
  Red indicates issues, green indicates results, and orange indicates caution.
  Groups and participants receive distinct colors in order.
- Explicit source colors and internal ZenUML colors may stay fixed across themes.
- Use `--grid` to show a grid and `--no-grid` to hide it.
  By default, only Explorer themes show a grid.
  With the grid off, the `light` and `dark` themes use a dotted background for HTML and card diagrams.
  ZenUML has an opaque background, so the grid appears only in the outer margins.

## Icons

- The renderer embeds only the free icons used by the flowchart, such as `fa:fa-car`, `far:fa-user`, and `fab:fa-github`.
  It warns and skips unsupported icons such as `fal:` and `fak:`.
  When distributing a PNG with these icons, credit Dave Gandy for [Font Awesome Free 7](https://github.com/FortAwesome/Font-Awesome) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## External images

- A node such as `A@{ img: "https://example.com/image.png" }` refers to a remote image.
  The renderer does not fetch remote images or read local references such as `./logo.png` and `file://` automatically.
  If an image node or a label's `<img>` contains an external reference, the renderer skips that diagram, renders the rest, and exits with status 1.
  Check the filename and diagram ID in the warning and tell the user what was skipped and why.
  Older files for skipped diagrams can still exist, so deliver only files listed in the current output.
- If the user wants an external image, check its source and access permissions first.
  Download it only with the user's consent for that URL.
  Prefer a file the user supplied directly.
- Verify the file's actual format, size, and contents.
  Avoid embedding SVGs that contain scripts or external references.
  In a working copy of the source, replace `img` with a data URL such as `data:image/png;base64,…` that matches the verified format.
  Render again and check the image offline.

## Check and deliver the output

- Check the image at its intended size in the document.
  Verify line breaks, Korean text, arrow direction, and the link to the matching source.
  A plain Mermaid code block uses the host's renderer and can lose the card design and icons.
- If Mermaid returns a warning diagram for its 50,000-character limit, the renderer skips it and exits with status 1.
  Split the source or shrink embedded images.
  Longer inputs that render successfully as cards are supported.
- The exported SVG uses the browser's `foreignObject` support.
  Provide a PNG for viewers that lack it.
- If cards overlap or long labels obscure lines in a PNG, simplify the wording or flow and render again.

## Modify themes

- Register themes and set grid behavior and Mermaid defaults in the [theme registry](../assets/themes/index.mjs).
  Each family keeps light and dark colors together in its own `theme.mjs` file for [Default](../assets/themes/default/theme.mjs), [Explorer](../assets/themes/explorer/theme.mjs), or [Linework](../assets/themes/linework/theme.mjs).
- The [viewer](../assets/viewer/app.jsx) loads each family's `style.css` after the [shared styles](../assets/viewer/style.css).
  When adding a family, check uses of `theme.family` and `familyClass` in `assets/viewer`.
  `app.jsx` and `context.mjs` handle family changes and CSS classes.
  `canvas.jsx` and `cards.jsx` control backgrounds and card shapes.
  Adjust card spacing and connections in `flowchart.jsx` and `sequence.jsx`.
- All types share [roles and colors](../assets/themes/roles.mjs), [icons](../assets/themes/icons.mjs), [card text](../assets/themes/card.mjs), and [card and shape styles](../assets/themes/styles.mjs).
  Check both cards and Mermaid SVG after changing these files.
- The [node module](../scripts/diagram/nodes.mjs) turns labels into card text before Mermaid lays out the diagram.
  Mermaid measures the cards during layout, so put font sizes and padding in `cardCSS` and `measureCSS` in `styles.mjs`.
  Put colors and corners that do not affect layout in `diagramCSS`.
- The `stylers` in the [diagram module](../scripts/diagram/index.mjs) style SVGs after layout.
  Separate modules handle [groups and swimlanes](../assets/themes/flowchart.mjs), [sequences](../assets/themes/sequence.mjs), [C4, architecture, blocks, and Kanban](../assets/themes/system.mjs), [events, timelines, journeys, and packets](../assets/themes/plan.mjs), and [trees, causes, and maps](../assets/themes/branch.mjs).
- After changes, render the same examples in each theme and compare HTML theme switching with the PNG and SVG outputs.
