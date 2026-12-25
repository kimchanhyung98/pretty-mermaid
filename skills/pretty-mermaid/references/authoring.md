# Writing Mermaid source

## Choose a diagram type

- Use flowcharts for decisions and branches, and sequence diagrams for calls in order.
  For data structures, state changes, schedules, and statistics, choose the Mermaid type that expresses the subject.
- Combine types in one document as in the [mixed examples](../assets/examples.md).
  Use `accTitle` and `accDescr` for a title and summary where the syntax supports them.
- Simple flowcharts and sequences use movable cards.
  The renderer uses Mermaid SVG for the whole diagram when it needs groups, custom styles, bidirectional arrows, or sequence features such as `loop`, `par`, `Note`, and `autonumber`.
  The SVG uses the same role icons, titles, descriptions, and connector colors as the cards.
- To use the local ELK layout engine, select `flowchart-elk` or set `layout: elk` under `config` in the YAML frontmatter.
  The renderer warns and uses the default layout for `layout: tidy-tree` because the extension is unavailable.
- Other diagram types use Mermaid's SVG layout with the same card styles, colors, and font sizes.
  Classes, entities, and requirements include tables, while C4 and architecture cards use component icons.
  Pie, bar, and radar charts retain their shapes and use the theme's colors and typography.
  ZenUML uses a local plugin.
  If the legacy state renderer raises a `getRootDoc` error, the renderer warns and retries with `stateDiagram-v2` while preserving the source.
- Use `--native` to render the entire input with Mermaid when the original shapes matter or a card layout would change the meaning.
  This keeps the theme's styling and disables individual card movement.
- Explicit colors in `themeVariables` take precedence over card styling.
  Colors set with `classDef` or `style` apply only to the specified elements.
  Diagrams with `look: handDrawn` or `htmlLabels: false` also keep Mermaid's original shapes.
  For syntax errors, identify the file and diagram ID before correcting the source.

## Write a flowchart

- For existing source, check node IDs, arrow directions, branch conditions, evidence, and exceptions first.
- For a new diagram, use the [English](../assets/example.mmd) or [Korean](../assets/example.ko.mmd) example.
  Answer one question per diagram and split long horizontal flows at decision points.
- Use the resolved direction for new flowcharts.
  The default is `flowchart TD`, which reads from top to bottom.
  A unique ID such as `%% id: review` sets the PNG filename to `review.png`.
  Save the corresponding source as `review.mmd`.
  Use letters, numbers, underscores, and hyphens in explicit IDs.
  Without an explicit ID, the renderer uses the filename without its final extension and replaces each run of unsupported characters with a hyphen.
  For example, two diagrams in `Release plan.en.md` get the IDs `Release-plan-en-1` and `Release-plan-en-2`.
  The renderer normalizes IDs from filenames and comments to NFC and checks for duplicates without regard to case.
  Keep IDs unique across all input files in the same render.
- Use the fields `Role | Title | Body` for cards, nodes in grouped flowcharts, ELK and swimlanes, state names, and sequence participants.
  Leave any field empty.
  Use `#124;` for a literal vertical bar in a flowchart.
  Shapes such as diamonds and cylinders retain their outlines.

| Fields | Example node |
| --- | --- |
| Role, title, body | `A["Task \| Authenticate \| Check the token"]` |
| Role, title | `A["Task \| Authenticate"]` |
| Title, body | `A[" \| Authenticate \| Check the token"]` |
| Role, body | `A["Task \| \| Check the token"]` |
| Title | `A["Authenticate"]` |
| Role | `A["Task \|"]` |
| Body | `A[" \| \| Check the token"]` |
| All empty, show the node ID | `A[" \| \| "]` |

- The [Explorer themes](../assets/explorer.md) show an upper-left tab only for an explicit role.
  `A["Extract evidence"]` has a color strip, and `A["Task | Extract evidence"]` also has a `Task` tab.
  A role entered alone appears once.
- Add a body only if it helps, typically three or four lines.
  Longer text adjusts the card height and layout automatically.
  Text wraps to the card width, and `<br>` inserts a line break.

## Role names

Choose the role in the diagram's language to get the same color and icon in both languages.
For example, use `Plan` for `기획` and `Goal` for `목표`.
Unrecognized names use a neutral style.

| English | Korean |
| --- | --- |
| Start | 시작점 |
| Source | 원본 |
| Plan | 기획 |
| Task | 작업 |
| Decision | 조건 |
| Goal | 목표 |
| Fact | 사실 |
| Issue | 문제 |
| Result | 결과 |
| Screen | 화면 |

- Use `:::hit` for emphasis and `:::off` for an inactive state.
- Use `-->` for direction, `---` for an association, `==>` for emphasis, and `-.->` for a dotted line.
  Write a branch condition directly on the edge, as in `A -->|"Allow"| B`.
  Only explicit labels appear on edges.
  Formulas, character codes, icons, and sequence titles use Mermaid SVG to preserve their meaning.

## Write a sequence diagram

- Under `sequenceDiagram`, declare each `actor` and `participant` in reading order.
  Use a plain name or include all three fields, as in `participant S as Search | Search engine | Reviewed notes only`.
  Other paired roles include `Question` (질문), `Answer` (답변), `Search` (자료 조회), `Response` (응답 처리), `Lookup` (후보 조회), and `Notes` (노트 검색).
- Use `A->>B` for a request, `B-->>A` for a response, and `B->>B` for internal work.
  In card view, all themes number messages from top to bottom at the sender.
  Use `autonumber` if you need numbering in SVG sequences with `loop`, `par`, or `Note`.
  Default themes color lines and arrowheads by recipient, while Explorer and Linework use neutral colors.
  Explorer shows a color strip for a plain participant name and adds a tab when you specify a role.
  The `alt` label and background color mark a branch region, and dotted lines separate paths.
  Use `alt` and `else` for alternatives and `rect` for a section with a colored background.
