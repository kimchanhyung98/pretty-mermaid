import { radius } from './card.mjs'
import { mix } from './colors.mjs'
import { laneColors } from './roles.mjs'

// Apply the card font sizes, padding, and icon badges to Mermaid SVG labels.
export function cardCSS(theme) {
  const { family, bg, fg, surface, muted, border, tabInk } = theme
  const shared = `
    .mf-card {display:block;box-sizing:border-box;text-align:left;color:${fg};overflow-wrap:anywhere;word-break:keep-all;line-height:1.45}
    :where(.mf-card, .mf-shape) :is(span, p) {color:inherit}
    .nodeLabel :is(.mf-card, .mf-shape), .mf-custom :is(.mf-id, .mf-note, .mf-role) {color:inherit}
    .mf-title, .mf-note {display:block}
    .mf-card.mf-compact {min-width:112px;padding:0}
    .mf-inline {display:flex;gap:10px;align-items:center;padding:11px 15px}
    .mf-compact .mf-title, .mf-compact .mf-note:first-child, .mf-compact .mf-rows {margin-top:0}
    .mf-card.mf-compact:has(.mf-rows) {padding-bottom:6px}
    .mf-card.mf-compact .mf-badge i {color:${family === 'linework' ? 'var(--tone)' : bg}}
    .mf-fill .mf-compact {display:flex;align-items:center;justify-content:center}
    .mf-card.mf-solo {text-align:center;padding:8px 12px;color:${tabInk ?? bg};background:var(--tone);border-radius:4px;font-weight:700}
    .mf-meta + .mf-note {margin-top:10px}
    .mf-shape .mf-note {font-size:13px}
    .mf-card:has(.mf-rows) {max-width:none;padding-bottom:6px}
    .mf-rows {display:grid;margin-top:12px;font-size:14px;line-height:1.5}
    .mf-rows + .mf-rows {margin-top:0}
    .mf-columns-2 {grid-template-columns:auto 1fr}
    .mf-columns-3 {grid-template-columns:auto 1fr auto}
    .mf-columns-4 {grid-template-columns:auto 1fr auto auto}
    .mf-cell {padding:5px 9px;border-top:1px solid ${mix(border, surface, .75)}}
    .mf-first {padding-left:16px}
    .mf-last {padding-right:16px}
    .mf-type {color:${muted}}
    .mf-sign {display:inline-block;width:1.1em;color:var(--tone);font-weight:700}
    .mf-key {margin-left:3px;padding:2px 6px;border-radius:6px;font-size:12px;font-weight:700;color:${fg};background:color-mix(in srgb,var(--tone) 16%,${surface})}
    .mf-abstract {font-style:italic}
    .mf-static {text-decoration:underline}
    .mf-shape {display:inline-flex;align-items:center;gap:10px;text-align:left;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}
    .mf-shape > span {display:block}
    .mf-shape .mf-title {font-size:15px;font-weight:650;margin:0}
    .mf-shape .mf-role {display:block;font-size:12px;font-weight:650;color:var(--tone)}
    .mf-shape i, .mf-badge i {display:grid;place-items:center;box-sizing:border-box;flex-shrink:0}
    .mf-shape i svg, .mf-badge i svg {display:block}
    .node i svg * {fill:none;stroke:currentColor;stroke-width:${family === 'linework' ? 2.25 : 2}px}
    .mf-fill {overflow:visible}
    .mf-fill > div {display:flex;flex-direction:column;justify-content:center;height:100%;color:${fg};font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
    .mf-fill :is(.mf-card, .mf-tile) {flex:1;max-width:none}
    .mf-fill .mf-card {padding-bottom:0}
    .mf-fill .mf-shape {justify-content:center;padding:14px 16px 0}
    .mf-area-name {font-size:14px !important;font-weight:700 !important}
    .mf-area-note {font-size:12px !important}
    .mf-heading {font-size:20px;font-weight:700}
    .c4-name {font-size:17px;font-weight:650}
    .c4-type {font-size:19px}
    .c4-descr {font-size:15px;opacity:1}
    .mf-tile {display:flex;flex-direction:column;box-sizing:border-box;padding:14px;justify-content:space-between;color:${fg};word-break:keep-all;overflow-wrap:anywhere}
    .mf-tile > i {display:grid;place-items:center;width:36px;height:36px;border-radius:11px;color:${bg};background:var(--tone)}
    .mf-tile > i svg {display:block;width:60%;height:60%}
    .mf-tile > .mf-title {font-size:16px;line-height:1.35;margin:0}
    .mf-tile-box {fill:${surface};stroke:color-mix(in srgb,var(--tone) 45%,${border});stroke-width:1.2px;rx:15px}
    .mf-item {display:block;text-align:left;color:${fg};word-break:keep-all;overflow-wrap:anywhere}
    .mf-item .mf-title {margin:0;font-size:15px;font-weight:600;line-height:1.4;letter-spacing:0;padding:0}
    .mf-item .mf-meta {display:flex;margin-bottom:8px;padding:0;background:none}
    .mf-item .mf-key {margin:0;background:color-mix(in srgb,var(--priority) 18%,${surface})}
    .mf-item .mf-id {color:${muted}}
    .mf-owner {display:flex;align-items:center;gap:6px;margin-top:8px;font-size:13px;color:${muted}}
    .mf-owner i {display:grid;width:16px;height:16px}
    ${['error', 'warning', 'accent', 'muted'].map(name => `.mf-${name} {--priority:${theme[name]}}`).join(' ')}
    .mf-column {display:inline-flex;align-items:center;gap:8px;height:42px;font-size:15px;font-weight:700;color:var(--tone)}
    .mf-column::before {content:'';width:9px;height:9px;border-radius:50%;background:currentColor}
    .mf-column b {color:${fg};padding:1px 8px;border-radius:9px;font-size:12px;background:color-mix(in srgb,var(--tone) 18%,${bg})}
    .mf-rows {font-weight:400}
    .edgeLabel p {padding:0 6px}`
  if (family === 'explorer') return shared + `
    .mf-card {min-width:112px;max-width:250px;line-height:1.4}
    .mf-tab {display:block;background:var(--tone);border-radius:4px 4px 0 0;box-sizing:border-box;width:max-content;min-width:calc(50% + 10px);max-width:100%;height:21px;padding:2px 9px;
      font-size:12px;font-weight:700;line-height:17px;color:${tabInk}}
    .mf-face {display:block;padding:7px 14px 8px 15px}
    .mf-card:has(.mf-rows) .mf-face {padding:9px 0 0}
    .mf-card:has(.mf-rows) .mf-title {padding:0 16px}
    .mf-card:not(:has(.mf-rows)) > .mf-face:only-child {padding:10px 12px 10px 16px;text-align:center}
    .mf-title {font-size:14px;font-weight:650}
    .mf-note {font-size:12px;color:var(--tone)}
    .mf-node > .mf-stripe {fill:var(--tone);stroke:none}
    .mf-node > .label-container {fill:${surface};stroke:${border};stroke-width:1px;rx:4px;ry:4px}`
  if (family === 'linework') return shared + `
    .mf-card {min-width:172px;max-width:250px;padding-bottom:15px}
    .mf-card:has(> .mf-meta:only-child) {padding:0}
    .mf-card.mf-compact {border-left:4px solid var(--tone)}
    .mf-meta {display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 13px;border-radius:4px 4px 0 0;background:var(--tone);color:${bg}}
    .mf-badge {display:inline-flex;white-space:nowrap;align-items:center;gap:8px;font-size:14px;font-weight:700}
    .mf-badge i {width:17px;height:17px}
    .mf-badge svg, .mf-shape i svg {width:100%;height:100%}
    .mf-shape i {width:18px;height:18px;color:var(--tone)}
    .mf-tile {padding:0 0 14px;justify-content:flex-start;gap:14px}
    .mf-tile > i {width:100%;height:34px;border-radius:4px 4px 0 0}
    .mf-tile > i svg {width:20px;height:20px}
    .mf-tile > .mf-title {padding:0 12px;text-align:center}
    .mf-tile-box {rx:5px;stroke:var(--tone);stroke-width:1.5px}
    .mf-id {font:12px Menlo,Consolas,monospace}
    .mf-title {margin:12px 14px 0;font-size:17px;font-weight:700}
    .mf-note {margin:4px 14px 0;font-size:14.5px;color:${muted}}
    .mf-inline :is(.mf-title, .mf-note) {margin-inline:0}
    .mf-shape .mf-note {margin:2px 0 0;font-size:13px}
    .mf-node > .label-container {fill:${surface};stroke:var(--tone);stroke-width:1.5px;rx:5px;ry:5px}`
  return shared + `
    .mf-card {min-width:172px;max-width:250px;padding:14px 16px 15px}
    .mf-meta {display:flex;align-items:center;justify-content:space-between;gap:14px}
    .mf-badge {display:inline-flex;white-space:nowrap;align-items:center;gap:9px;font-size:13px;font-weight:600}
    .mf-badge i, .mf-shape i {width:25px;height:25px;border-radius:8px;color:${bg};background:var(--tone)}
    .mf-badge svg, .mf-shape i svg {width:63%;height:63%}
    .mf-id {font:12px ui-monospace,monospace;color:${muted}}
    .mf-card:has(.mf-rows) {padding-left:0;padding-right:0}
    .mf-card:has(.mf-rows) > :is(.mf-meta, .mf-title) {margin-left:16px;margin-right:16px}
    .mf-title {margin-top:11px;font-size:17px;font-weight:650;letter-spacing:-.3px}
    .mf-note {margin-top:4px;font-size:14px;color:${muted};letter-spacing:-.2px}
    .mf-shape .mf-note {margin-top:2px;font-size:13px}
    .mf-node > .label-container {fill:${surface};stroke:color-mix(in srgb,var(--tone) 45%,${border});stroke-width:1.2px;rx:15px;ry:15px}`
}

// Set these sizes and weights before Mermaid measures the text.
export function measureCSS() {
  return `
    .railroad-rule text, .packetLabel, .commit-label {font-weight:600}
    .radarTitle, .titleText, .chart-title text, .pieTitleText {font-size:20px;font-weight:700}
    .commit-arrows .arrow {stroke-width:4px}
    .railroad-rule-name, .branchLabel text, .ishikawa-head-label, .ishikawa-label.cause {font-weight:700}
    .cynefinItemText {font-size:14px;font-weight:550}
    .venn-circle text tspan, .venn-intersection text tspan {font-size:min(1em,18px)}
    .treemapSectionLabel {font-size:16px !important;font-weight:700}
    .treemapSectionValue {font-size:12px !important;font-style:normal}
    .treemapLabel {font-weight:700}
    .mindmap-node .nodeLabel {font-size:15px;font-weight:600}
    .mindmap-node.section-root .nodeLabel {font-size:17px;font-weight:700}`
}

// Set colors and corners after layout. Put rules that affect size in measureCSS above.
export function diagramCSS(theme) {
  const colors = laneColors(theme)
  return nodeCSS(theme) + sequenceCSS(theme) + planCSS(theme, colors) + branchCSS(theme, colors)
}

function nodeCSS(theme) {
  const { family, mode, bg, fg, surface, border, line, accent } = theme
  return `
    .node .label-container, .node .label-container path {stroke:var(--tone, ${accent});stroke-width:1.5px}
    .node.hit:not(.mf-custom) > .label-container {stroke:var(--tone);stroke-width:${family === 'linework' ? 3 : family ? 1.8 : 2.5}px;
      ${family === 'explorer' ? `fill:color-mix(in srgb,var(--tone) 17%,${bg})` : ''}}
    .node.off:not(.mf-custom) > .label-container {stroke:${theme.muted};stroke-dasharray:5 4;fill:${surface}}
    .node.mf-rounded > .label-container {rx:${family ? 12 : 21}px;ry:${family ? 12 : 21}px}
    .mf-line-label, .architecture-edges text {font-size:13px !important;font-weight:600;stroke:${bg};stroke-width:4px;stroke-linejoin:round;paint-order:stroke}
    .architecture-edges .edge {stroke:var(--tone, ${line});stroke-width:2px}
    .c4-shape:not(.mf-custom, .mf-node) > :is(path, rect) {fill:${surface};stroke:var(--tone);stroke-width:1.5px}
    .relation, .relationshipLine {stroke-width:2px}
    .architecture-edges text {fill:var(--tone, ${fg})}
    .architecture-groups text {font-size:14px;font-weight:700}
    .sections .cluster > rect {fill:var(--tone);fill-opacity:${mode === 'dark' ? .09 : .05};stroke:color-mix(in srgb,var(--tone) 45%,${border});rx:${family ? 5 : 16}px;ry:${family ? 5 : 16}px}
    .statediagram-state.mf-node > rect.label-container {rx:${radius(theme)}px;ry:${radius(theme)}px}
    .statediagram-note path {fill:color-mix(in srgb,${theme.warning} 14%,${surface});stroke:color-mix(in srgb,${theme.warning} 60%,${border})}
    .node > .mf-side {fill:var(--tone);stroke:none}
    .cluster-label .mf-column {color:var(--tone)}
    .items .node > rect.label-container {fill:${surface};stroke:${border};stroke-width:1.2px;rx:${family ? 4 : 12}px;ry:${family ? 4 : 12}px}
    .edgeTerminals .edgeLabel {font-size:13px;font-weight:650;color:${fg}}
    .edgeTerminals * {overflow:visible}
    .edgeLabel p {border-radius:6px;background-color:${bg}}
    .edgeLabel, .edgeLabel .labelBkg {background-color:transparent}
    .edgeLabel > .label {color:var(--tone, ${fg})}
    .edgeLabel > .label .edgeLabel {color:inherit}`
}

function sequenceCSS(theme) {
  const { family, mode, bg, fg, surface, border, line, warning, accent } = theme
  const dark = mode === 'dark'
  return `
    .actor-line {stroke:var(--tone);stroke-width:1.5px;stroke-dasharray:5 5;stroke-opacity:.55}
    .mf-actor {fill:${surface};stroke:${family === 'explorer' ? border : family ? 'var(--tone)' : `color-mix(in srgb,var(--tone) 45%,${border})`};stroke-width:1.2px}
    .mf-actor ~ .mf-fill .mf-card {min-width:0}
    .mf-actor ~ .mf-fill .mf-card:has(> .mf-face:only-child) {flex:none}
    .mf-actor ~ .mf-fill .mf-card:has(> .mf-meta:only-child) {padding:0}
    .mf-actor ~ .mf-fill .mf-meta:only-child {height:100%;box-sizing:border-box;justify-content:center;border-radius:4px}
    .mf-actor ~ .mf-fill .mf-solo {display:grid;place-content:center}
    .mf-actor ~ .mf-fill .mf-title:first-child {margin:0}
    .mf-actor ~ .mf-fill .mf-badge {white-space:normal;min-width:0}
    .mf-actor ~ .mf-fill .mf-tab {height:auto}
    .mf-endpoint .mf-shape {padding:0;gap:8px}
    .mf-endpoint .mf-shape .mf-title {font-size:14px;font-weight:600}
    .mf-endpoint .mf-shape i {width:16px;height:16px;background:none;color:var(--tone)}
    .mf-endpoint .mf-shape i svg {width:100%;height:100%}
    g.actor > :is(path, rect, circle, line), g.actor[data-type="queue"] path,
    g.actor-man :is(circle, line, path, rect):not(.mf-actor) {stroke:var(--tone)}
    text.actor {font-weight:650}
    .messageLine0, .messageLine1 {stroke-width:2px}
    .messageText {font-size:15px;font-weight:550}
    .messageText, .loopText, .loopText tspan, .sectionTitle {stroke:${bg};stroke-width:5px;stroke-linejoin:round;paint-order:stroke}
    .loopText, .loopText tspan, .sectionTitle {fill:${family === 'explorer' ? 'var(--tone)' : fg};font-size:14px;font-weight:600;dominant-baseline:central}
    .mf-number {fill:color-mix(in srgb,var(--tone) 18%,${bg});stroke:color-mix(in srgb,var(--tone) 50%,${bg})}
    .sequenceNumber {fill:${fg};font:700 12px system-ui,sans-serif;dominant-baseline:central}
    .mf-frame {fill:var(--tone);fill-opacity:${dark ? .06 : .04};stroke:color-mix(in srgb,var(--tone) 50%,${border});stroke-width:1.2px}
    .mf-frame-tab {fill:var(--tone)}
    .labelText, .labelText > tspan {fill:${bg};font-size:12px !important;font-weight:700 !important;dominant-baseline:central}
    .loopLine {stroke:color-mix(in srgb,var(--tone) 60%,${border});stroke-width:1.2px;stroke-dasharray:5 4}
    .note {rx:${radius(theme, 10)}px;stroke:color-mix(in srgb,${warning} 60%,${border});stroke-width:1.2px}
    [class^=activation] {fill:color-mix(in srgb,${accent} 24%,${surface});stroke:color-mix(in srgb,${accent} 60%,${border});rx:3px}
    rect.rect {rx:${radius(theme)}px}
    rect.rect[stroke] {filter:none;stroke:${border};stroke-width:1.2px}
    rect.rect[fill=transparent] {fill:${line};fill-opacity:.07}`
}

function planCSS(theme, colors) {
  const { fg, bg, surface, border, line, muted, family, tabInk, result, accent, error } = theme
  const dark = theme.mode === 'dark'
  const solid = family === 'linework' ? bg : tabInk
  const tint = tone => `color-mix(in srgb,${tone} ${dark ? 30 : 16}%,${surface})`
  return `
    .mf-panel {stroke-width:1.2px}
    .mf-surface {fill:${surface};stroke:color-mix(in srgb,var(--tone) 45%,${border})}
    .mf-panel.mf-head {fill:${family ? 'var(--tone)' : surface};stroke:color-mix(in srgb,var(--tone) 60%,${border})}
    .mf-band {fill:${family ? 'var(--tone)' : tint('var(--tone)')};stroke:none}
    .mf-shape.mf-head {padding-top:0${solid ? `;color:${solid}` : ''}}
    ${solid ? `.mf-shape.mf-head i {color:${solid}}` : ''}
    .mf-entry {display:block;padding:0 14px;font-size:14px;font-weight:550;line-height:1.3;word-break:keep-all;overflow-wrap:anywhere}
    .mf-center {text-align:center}
    .mf-band-name {text-align:center;font-weight:700;color:${solid ?? fg}}
    .em-box .mf-card {min-width:0}
    .em-swimlane rect {rx:${radius(theme, 16)}px;fill:color-mix(in srgb,${fg} 3%,${bg});stroke:${border}}
    .em-swimlane text {font-size:14px}
    .em-relation {stroke-width:2px}
    .task-line {stroke:color-mix(in srgb,var(--tone, ${line}) 60%,${border});stroke-width:1.5px}
    .face {fill:color-mix(in srgb,var(--mood) 18%,${surface});stroke:var(--mood);stroke-width:2.5px}
    .face + g circle {fill:var(--mood);stroke:var(--mood)}
    .mouth {fill:var(--mood);stroke:var(--mood)}
    ${(family ? colors : [0, 2, 3, 1, 4].map(i => colors[i])).map((color, i) => `circle.actor-${i} {fill:${color};stroke:${bg};stroke-width:2px}`).join(' ')}
    .packetBlock {fill:${surface};stroke:color-mix(in srgb,var(--tone) 70%,${border});stroke-width:1.5px;rx:${radius(theme, 11)}px}
    .packetLabel {font-size:15px;font-weight:600}
    .packetByte {font:600 12px ui-monospace,Menlo,monospace;fill:${muted};transform:translateY(-3px)}
    .sectionTitle {font-size:14px;font-weight:700}
    .task {rx:${radius(theme, 8)}px;ry:${radius(theme, 8)}px;stroke-width:1.5px}
    .taskText, .taskTextOutsideLeft, .taskTextOutsideRight {font-weight:600}
    .milestoneText {font-style:normal}
    .milestoneText.taskTextOutsideLeft {transform:translateX(-6px)}
    .milestoneText.taskTextOutsideRight {transform:translateX(6px)}
    [aria-roledescription="journey"] line[marker-end] {stroke:${line}}
    [aria-roledescription="journey"] marker path {fill:${line}}
    ${[0, 1, 2, 3].map(i => {
      const tone = colors[i % colors.length]
      return `.section${i} {fill:${tone};opacity:1;fill-opacity:${dark ? .09 : .06}}
        .sectionTitle${i} {fill:${tone}}
        .task${i} {fill:${surface};stroke:${line}}
        .done${i}, .doneCrit${i} {fill:${tint(result)};stroke:${result}}
        .active${i}, .activeCrit${i} {fill:${tint(accent)};stroke:${accent}}
        .crit${i} {fill:${tint(error)}}
        .crit${i}, .activeCrit${i}, .doneCrit${i} {stroke:${error}}`
    }).join('')}`
}

function branchCSS(theme, colors) {
  const { family, fg, bg, surface, border, line, muted, accent, result, warning, error } = theme
  const dark = theme.mode === 'dark'
  const edge = tone => `color-mix(in srgb,${tone} 45%,${border})`
  const tint = tone => `color-mix(in srgb,${tone} ${dark ? 22 : 11}%,${surface})`
  return `
    rect.treemapSection {fill:color-mix(in srgb,var(--tone, ${line}) 7%,${bg});fill-opacity:1;stroke:color-mix(in srgb,var(--tone, ${line}) 40%,${border});stroke-opacity:1;stroke-width:1.2px;rx:${radius(theme)}px}
    rect.treemapLeaf {fill:color-mix(in srgb,var(--tone) ${theme.mode === 'dark' ? 26 : 14}%,${surface});fill-opacity:1;stroke:color-mix(in srgb,var(--tone) 45%,${border});stroke-opacity:1;stroke-width:1.2px;rx:${radius(theme, 10)}px}
    .treemapSectionHeader {fill:none}
    .treemapSectionLabel {transform:translate(6px,4px);fill:var(--tone, ${fg}) !important}
    .treemapSectionValue {transform:translate(-6px,4px);fill:${muted} !important}
    .treemapValue {fill:${fg} !important}
    .mf-tree {fill:${surface};stroke:${border}}
    .treeView-node-label {fill:${fg}}
    .mf-folder {font-weight:650}
    .treeView-node-line {stroke:${line};stroke-opacity:.6;stroke-width:1.5px}
    .treeView-node-description {fill:${muted}}
    .ishikawa-spine {stroke:${line};stroke-width:3px}
    .ishikawa-branch, .ishikawa-sub-branch {stroke:var(--tone);stroke-width:2.5px}
    .ishikawa-sub-branch {stroke-width:1.6px}
    .ishikawa-label-box {fill:${surface};stroke:${family ? 'var(--tone)' : edge('var(--tone)')};stroke-width:1.5px;rx:${radius(theme, 8)}px}
    .ishikawa-label.cause {fill:${family ? fg : 'var(--tone)'}}
    .ishikawa-head {fill:${tint(error)};stroke:${error};stroke-width:1.8px}
    .mf-stages rect {fill:var(--tone);fill-opacity:${dark ? .08 : .05};stroke:${edge('var(--tone)')};stroke-opacity:.6}
    .wardley-stages line, .wardley-axes line {display:none}
    .wardley-stage-label {font-size:14px;font-weight:700}
    .wardley-link {stroke-width:2px}
    .wardley-node circle {fill:${surface};stroke:var(--tone);stroke-width:4px}
    .wardley-node-label {font-weight:650;stroke:${bg};stroke-width:5px;paint-order:stroke;stroke-linejoin:round}
    .mf-anchor {fill:${surface};stroke:var(--tone);stroke-width:1.5px}
    .wardley-node--anchor .wardley-node-label {stroke:none;font-weight:700;dominant-baseline:central}
    .railroad-line {stroke:${line};stroke-width:2px}
    .railroad-terminal rect {ry:${radius(theme, 11)}px;fill:${tint(result)};stroke:${result};stroke-width:1.5px;rx:${radius(theme, 11)}px}
    .railroad-nonterminal rect {ry:${radius(theme, 11)}px;fill:${tint(accent)};stroke:${accent};stroke-width:1.5px;rx:${radius(theme, 11)}px}
    .railroad-special rect {ry:${radius(theme, 11)}px;fill:${tint(warning)};stroke:${warning};stroke-width:1.5px;rx:${radius(theme, 11)}px}
    .railroad-start circle {fill:${accent};stroke:${accent}}
    .railroad-end circle {fill:${bg};stroke:${accent};stroke-width:3px}
    .cynefinDomain {fill:var(--tone);fill-opacity:${dark ? .1 : .06};stroke:${edge('var(--tone)')};stroke-width:1.2px}
    .cynefinBoundary {display:none}
    .cynefinCliff {stroke-width:3px}
    .cynefinConfusion {fill:${surface};fill-opacity:1;stroke:${edge('var(--tone)')};stroke-width:1.5px;stroke-dasharray:none}
    .cynefinDomainLabel {fill:var(--tone);font-size:18px;font-weight:700}
    .cynefinSubtitle {fill:${muted};font-size:13px;font-style:normal}
    .cynefinItem, .cynefinItemOverflow {fill:${surface};fill-opacity:1;stroke:${edge('var(--tone)')};stroke-width:1.2px;rx:${radius(theme, 9)}px}
    .cynefinArrowLine {stroke-width:2px;stroke-dasharray:none}
    .cynefin-arrows text {font-size:14px;font-weight:600;stroke:${bg};stroke-width:5px;paint-order:stroke}
    .quadrant rect {fill:var(--tone);fill-opacity:${dark ? .1 : .06};stroke:${edge('var(--tone)')};stroke-width:1.2px}
    .quadrant text {fill:var(--tone);font-weight:700}
    .border line {display:none}
    .data-point text {font-weight:600}
    .labels text {font-weight:650}
    .title > text {font-weight:700}
    .commit-label-bkg {fill:${surface};opacity:1}
    .commit-highlight-outer {fill:${fg};stroke:${fg}}
    .branchLabelBkg {rx:${radius(theme, 8)}px}
    .mindmap-node :is(rect, path, circle, polygon) {stroke-width:1.5px}
    .mindmap-node rect {rx:${radius(theme, 12)}px;ry:${radius(theme, 12)}px}
    .mindmap-node line {stroke:none}
    .edge[class*="section-edge-"] {stroke-width:2.5px}
    .edge.edge-depth-1 {stroke-width:4px}
    ${Array.from({ length: 12 }, (_, i) => `
      .mindmap-node.section-${i} :is(rect, path, circle, polygon) {fill:${surface};stroke:${colors[i % 5]}}
      .edge.section-edge-${i} {stroke:${colors[i % 5]}}`).join('')}
    .mindmap-node.section-root :is(rect, path, circle, polygon) {fill:${family === 'linework' ? fg : accent};stroke:none}
    .mindmap-node.section-root .nodeLabel {color:${bg};fill:${bg}}`
}
