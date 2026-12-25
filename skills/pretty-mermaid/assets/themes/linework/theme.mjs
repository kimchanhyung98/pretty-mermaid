import { mix } from '../colors.mjs'

export const themes = {
  'linework-light': {
    name: '라인워크 라이트', nameEn: 'Linework Light', mode: 'light',
    bg: '#f5f5f7', fg: '#17181b', surface: '#ffffff', muted: '#50525a',
    border: '#b9bbc3', line: '#5c5f68', accent: '#2459c8', violet: '#6b42bd',
    result: '#1a7a45', warning: '#a85400', error: '#c02637',
    family: 'linework', series: '#2f64cf,#b4520d,#7b4fc4,#7f6900,#b0397a',
  },
  'linework-dark': {
    name: '라인워크 다크', nameEn: 'Linework Dark', mode: 'dark',
    bg: '#131315', fg: '#f3f3f5', surface: '#2a2a2e', muted: '#bcbdc4',
    border: '#54555e', line: '#a0a2ac', accent: '#7fa9ff', violet: '#b79cff',
    result: '#62cf92', warning: '#f2a950', error: '#ff8a8a',
    family: 'linework', series: '#5a8ef0,#d9793a,#9b80ea,#ab8f1e,#d8649a',
  },
}

// The page stylesheet cannot reach a native diagram rendered as an image.
// Embed styles directly in each SVG.
// Keep backgrounds and lines neutral and use color for roles, groups, and states.
export function lineworkConfig(theme) {
  const { mode, bg, fg, surface, muted, border, line, accent, result, error, violet, series } = theme
  const colors = series.split(','), dark = mode === 'dark'
  const tone = weight => mix(fg, surface, weight)
  const tint = (color, weight = dark ? .34 : .17) => mix(color, surface, weight)
  const quiet = mix(fg, bg, .03)
  const each = (count, rule) => Array.from({ length: count }, (_, i) => rule(i, colors[i % colors.length])).join('\n')
  const variables = {
    actorBkg: tint(accent), clusterBkg: quiet, clusterBorder: border,
    edgeLabelBackground: bg, tertiaryColor: bg, rowOdd: surface, rowEven: tone(.03), signalColor: line,
    activationBkgColor: tone(.2), activationBorderColor: line,
    sectionBkgColor: quiet, altSectionBkgColor: bg, sectionBkgColor2: quiet, gridColor: border, todayLineColor: error,
    doneTaskBkgColor: tint(result), doneTaskBorderColor: result, activeTaskBkgColor: tint(accent, dark ? .5 : .42), activeTaskBorderColor: accent,
    critBkgColor: tint(error), critBorderColor: error,
    quadrant1Fill: tint(colors[2], .16), quadrant2Fill: tint(colors[0], .16), quadrant3Fill: surface, quadrant4Fill: tint(colors[1], .14),
    quadrantInternalBorderStrokeFill: border, quadrantExternalBorderStrokeFill: line,
    archEdgeColor: line, archEdgeArrowColor: line, archEdgeWidth: '1.5', archGroupBorderWidth: '1px',
    faceColor: surface, vennTitleTextColor: fg, vennSetTextColor: fg,
  }
  for (let i = 0; i < 12; i++) Object.assign(variables, { ['cScale' + i]: tint(colors[i % 5]), ['cScalePeer' + i]: colors[i % 5], ['cScaleInv' + i]: colors[i % 5] })
  for (let i = 0; i < 8; i++) Object.assign(variables, { ['fillType' + i]: tint(colors[i % 5]), ['venn' + (i + 1)]: colors[i % 5] })
  return {
    series: colors, variables,
    flowchart: { curve: 'rounded', nodeSpacing: 44, rankSpacing: 56, subGraphTitleMargin: { top: 0, bottom: 18 } },
    architecture: { iconSize: 116, padding: 44 },
    xyChart: {
      width: 760, height: 400, titleFontSize: 20, titlePadding: 14, plotReservedSpacePercent: 60,
      xAxis: { showTick: false, axisLineWidth: 1, labelPadding: 8 },
      yAxis: { showTick: false, showAxisLine: false, labelPadding: 8 },
    },
    themeCSS: `
      .node .label-container, .node rect:not(.text), .node path, .node polygon { stroke-width: 1.5px }
      .node rect.label-container { rx: 3px; ry: 3px }
      .node > .label:not(.name, [class*=attribute]) .nodeLabel { font-weight: 600 }
      .cluster rect { rx: 3px; ry: 3px; fill: ${quiet}; stroke: ${border} }
      .cluster-label .nodeLabel { font-size: 15px; font-weight: 650; color: ${fg} }
      .edgeLabels .edgeLabel, .edgeLabels .edgeLabel p, .edgeLabels .labelBkg { background-color: ${bg} }
      .edgeLabels .edgeLabel p { padding: 0 5px; font-size: 14.5px; font-weight: 550; color: ${fg} }
      .edgeTerminals * { overflow: visible }
      .loopLine { stroke-width: 1.25px; stroke: ${violet} }
      .labelBox { fill: ${violet}; stroke: ${violet} }
      .labelText, .labelText > tspan { fill: ${bg}; font-weight: 650 }
      .plot rect { rx: 2px; ry: 2px }
      .left-axis .label text, .bottom-axis .label text, .top-axis .label text, .legend text { fill: ${muted} }
      .mindmap-node line { stroke: none }
      ${each(12, (i, color) => `.mindmap-node.section-${i - 1} :is(rect, path, circle, polygon) { stroke: ${color} }`)}
      .edge[class*="section-edge-"] { stroke-width: 2.5px }
      .commit-merge { fill: ${bg}; stroke: ${bg} }
      .links .link { mix-blend-mode: normal !important; stroke-opacity: .38 }
      .face, .mouth { stroke: ${line} }
      rect.treemapSection, rect.treemapLeaf { stroke-width: 1px; stroke-opacity: 1 }
      rect.treemapSection { fill-opacity: .4 }
      rect.treemapLeaf { fill-opacity: 1 }
    `,
  }
}
