import { mix } from '../colors.mjs'

export const themes = {
  'explorer-light': {
    name: '탐색기 라이트', nameEn: 'Explorer Light', mode: 'light',
    bg: '#f5f7fa', fg: '#202734', surface: '#ffffff', muted: '#607084',
    border: '#d8dfe8', line: '#738396', accent: '#2967b6', violet: '#7453ba',
    result: '#247951', warning: '#925700', error: '#b03239',
    family: 'explorer', tabInk: '#ffffff',
  },
  'explorer-dark': {
    name: '탐색기 다크', nameEn: 'Explorer Dark', mode: 'dark',
    bg: '#191919', fg: '#f1f1f1', surface: '#333333', muted: '#a5a5a5',
    border: '#4a4a4a', line: '#969696', accent: '#7fb2ff', violet: '#a99bee',
    result: '#6fc48e', warning: '#e2ab48', error: '#e27575',
    family: 'explorer', tabInk: '#17151f',
  },
}

export function explorerConfig({ bg, fg, border, line, accent, warning, violet, result, error, tabInk }) {
  return {
    series: [accent, warning, violet, result, error],
    architecture: { iconSize: 96, padding: 56 },
    sequence: { mirrorActors: false, width: 132, height: 65, actorMargin: 100 },
    variables: {
      vennTitleTextColor: fg, vennSetTextColor: fg,
      archEdgeWidth: 1.8, archEdgeColor: line, archEdgeArrowColor: line,
      archGroupBorderWidth: 1.2,
      actorBorder: border, signalColor: line, labelBoxBkgColor: warning, labelBoxBorderColor: warning,
      labelTextColor: tabInk, loopTextColor: warning,
    },
    themeCSS: `
      .edgeLabel .label, .edgeLabel span { color: ${fg} }
      .loopLine { stroke: ${mix(line, bg, .65)}; stroke-width: 1px; stroke-dasharray: 4 4 }`,
  }
}
