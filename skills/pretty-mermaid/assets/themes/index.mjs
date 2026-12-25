import { c4Colors, eventColors, mix, packetColors } from './colors.mjs'
import { cardCSS, measureCSS } from './styles.mjs'
import { flowchartCSS } from './flowchart.mjs'
import { themes as defaults, defaultConfig } from './default/theme.mjs'
import { themes as explorer, explorerConfig } from './explorer/theme.mjs'
import { themes as linework, lineworkConfig } from './linework/theme.mjs'

export { zenSvg } from './zen.mjs'
export const themes = { ...defaults, ...explorer, ...linework }

const configs = { default: defaultConfig, explorer: explorerConfig, linework: lineworkConfig }

// Sankey diagrams hard-code D3's Tableau palette, so replace each color individually.
const tableau = ['#4e79a7', '#f28e2c', '#e15759', '#76b7b2', '#59a14f', '#edc949', '#af7aa1', '#ff9da7', '#9c755f', '#bab0ab']

// Use the same grid defaults for HTML and static images.
export function gridFor(theme, override) {
  return override ?? theme.family === 'explorer'
}

export function mermaidConfig(theme) {
  const { mode, bg, fg, surface, line, accent, result, warning, error, violet } = theme
  const dark = mode === 'dark'
  const {
    series = [accent, result, warning, error, violet],
    variables = {}, themeCSS = '', ...options
  } = configs[theme.family ?? 'default'](theme)
  // Replace only the default values Mermaid sets on SVG attributes.
  const c4CSS = dark ? `
    :is([aria-roledescription='c4'] text[fill='#444444']) { fill: ${theme.muted} }
    :is([aria-roledescription='c4'] [stroke='#444444']) { stroke: ${line} }
  ` : ''
  const colors = {}
  let seriesCSS = ''
  for (let i = 0; i < 12; i++) {
    const a = series[i % 5], b = series[(i + 1) % 5]
    const color = i < 5 ? a : mix(a, b, i < 10 ? .5 : .75)
    colors['pie' + (i + 1)] = color
    if (i < 8) {
      colors['venn' + (i + 1)] = color
      colors['git' + i] = a
      // Use the next palette color because the inverted accent is too close to the background.
      colors['gitInv' + i] = b
    }
    colors['cScale' + i] = mix(color, surface, .19)
    colors['cScaleLabel' + i] = fg
    colors['cScaleInv' + i] = color
    colors['cScalePeer' + i] = mix(color, surface, .29)
    // Use full series colors for radar curves, legends, and mind map branches.
    const ink = variables['cScaleInv' + i] ?? color
    seriesCSS += `
      .edge.section-edge-${i - 1} { stroke: ${ink} }
      .radarCurve-${i} { fill: ${ink}; fill-opacity: .1; stroke: ${ink}; stroke-width: 2px }
      .radarLegendBox-${i} { fill: ${ink}; fill-opacity: 1; stroke: none }`
  }
  return {
    startOnLoad: false, securityLevel: 'strict', theme: 'base',
    gantt: { useWidth: 980, barHeight: 32, barGap: 9, fontSize: 14, sectionFontSize: 14, leftPadding: 84 },
    journey: { diagramMarginX: 18, leftMargin: 120, taskMargin: 18, height: 54 },
    timeline: { leftMargin: 40 },
    flowchart: { subGraphTitleMargin: { top: 0, bottom: 18 } }, ...options,
    // Class and requirement diagrams share state spacing. Leave room for edge labels and cardinalities.
    state: { rankSpacing: 72 }, er: { rankSpacing: 150 },
    kanban: { sectionWidth: 250 },
    packet: { rowHeight: 46, paddingY: 12, bitWidth: 25 },
    treeView: { rowIndent: 6, paddingX: 18, paddingY: 4 },
    cynefin: { width: 700, height: 540, padding: 16 },
    sankey: { linkColor: 'source' },
    radar: { width: 540, height: 540, marginTop: 72 },
    'wardley-beta': { width: 860, height: 600, nodeRadius: 9, nodeLabelOffset: 13, labelFontSize: 14, axisFontSize: 13 },
    quadrantChart: { chartWidth: 640, chartHeight: 580, titleFontSize: 20, quadrantPadding: 6, quadrantLabelFontSize: 17,
      quadrantTextTopPadding: 16, pointRadius: 8, pointTextPadding: 12, pointLabelFontSize: 14 },
    c4: { ...c4Colors(theme), width: 250, c4ShapePadding: 29, c4ShapeMargin: 64, personFontSize: 17 },
    themeCSS: `
      .marker.er circle { fill: ${bg} }
      .grid .tick line { stroke: ${line}; stroke-opacity: .85 }
      .grid .tick text { font-size: 12px }
      .em-relation { stroke-width: 1.6 }
      .em-swimlane text { fill: ${theme.muted} }
      .pieCircle { stroke-width: 2px }
      .face + g circle { fill: ${fg}; stroke: ${fg} }
      .face, .mouth { stroke: ${fg} }
      .plot > [class^=line-plot] path { stroke-width: 3px; stroke-linejoin: round; filter: drop-shadow(0 1.5px ${bg}) drop-shadow(0 -1.5px ${bg}) }
      .radarGraticule { fill: none; stroke: ${line}; stroke-opacity: .8 }
      .radarAxisLine { stroke: ${line}; stroke-opacity: .9 }` + c4CSS + seriesCSS + tableau.map((hex, i) => `
      .nodes .node > rect[fill='${hex}'] { fill: ${series[i % 5]} } .links path[stroke='${hex}'] { stroke: ${series[i % 5]} }`).join('') + flowchartCSS + themeCSS + cardCSS(theme) + measureCSS(),
    ...(dark && { railroad: { terminalFill: mix(result, surface, .16), commentFill: mix(violet, surface, .16) } }),
    fontFamily: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
    themeVariables: {
      darkMode: dark, background: bg, textColor: fg, titleColor: fg,
      // Mermaid 11.17's default theme miscalculates HSL lightness for quadrant chart points.
      quadrantPointFill: fg, archGroupBorderColor: line, branchLabelColor: dark ? bg : surface,
      radar: { axisLabelFontSize: 15, legendFontSize: 14 },
      packet: packetColors(theme), ...eventColors(theme), faceColor: surface,
      excludeBkgColor: mix(fg, bg, .06), vertLineColor: warning,
      cynefin: {
        ...(dark && {
          complexBg: mix(result, surface, .23), complicatedBg: mix(accent, surface, .23),
          chaoticBg: mix(error, surface, .23), clearBg: mix(warning, surface, .23),
          confusionBg: mix(violet, surface, .23), textColor: fg, labelColor: fg,
          boundaryColor: line, arrowColor: line,
        }),
        cliffColor: error,
      },
      primaryColor: surface, secondaryColor: mix(result, surface, .13), tertiaryColor: mix(violet, surface, .13),
      sectionBkgColor: mix(fg, bg, .05), altSectionBkgColor: bg, sectionBkgColor2: mix(fg, bg, .03),
      primaryTextColor: fg, secondaryTextColor: fg, tertiaryTextColor: fg,
      primaryBorderColor: accent, secondaryBorderColor: result, tertiaryBorderColor: violet,
      mainBkg: surface, nodeBorder: accent, nodeTextColor: fg, lineColor: line, edgeLabelBackground: surface,
      clusterBkg: surface, clusterBorder: line, actorBorder: accent, actorBkg: surface,
      actorTextColor: fg, actorLineColor: line, signalColor: accent, signalTextColor: fg, sequenceNumberColor: bg,
      noteBkgColor: mix(warning, surface, .15), noteBorderColor: warning, noteTextColor: fg,
      labelBoxBkgColor: surface, labelBoxBorderColor: line, labelTextColor: fg, loopTextColor: fg,
      xyChart: {
        plotColorPalette: series.join(','), backgroundColor: bg, titleColor: fg, dataLabelColor: fg, legendTextColor: fg,
        xAxisTitleColor: fg, xAxisLabelColor: fg, xAxisTickColor: line, xAxisLineColor: line,
        yAxisTitleColor: fg, yAxisLabelColor: fg, yAxisTickColor: line, yAxisLineColor: line,
      },
      taskBkgColor: surface, taskTextColor: fg, taskBorderColor: line, gridColor: line,
      taskTextDarkColor: fg, taskTextLightColor: fg, taskTextOutsideColor: fg,
      doneTaskBkgColor: mix(result, surface, .22), doneTaskBorderColor: result,
      activeTaskBkgColor: mix(accent, surface, .28), activeTaskBorderColor: accent,
      critBkgColor: mix(error, surface, .22), critBorderColor: error,
      commitLabelFontSize: '12px', pieTitleTextSize: '20px',
      pieSectionTextColor: bg, pieTitleTextColor: fg, pieLegendTextColor: fg,
      pieStrokeColor: bg, pieOuterStrokeColor: bg, pieOpacity: '1', ...colors, ...variables,
    },
  }
}
