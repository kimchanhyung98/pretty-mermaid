import { mix } from '../colors.mjs'

export const themes = {
  dark: {
    name: '다크', nameEn: 'Dark', mode: 'dark',
    bg: '#101012', fg: '#f5f5f6', surface: '#1b1b1e', muted: '#b0b0b8',
    border: '#414146', line: '#858599', accent: '#929aff', violet: '#bf93ff',
    result: '#37d4a6', warning: '#ffbf58', error: '#ff7388',
  },
  light: {
    name: '라이트', nameEn: 'Light', mode: 'light',
    bg: '#fafbfc', fg: '#1c2331', surface: '#ffffff', muted: '#565f70',
    border: '#b8c1cf', line: '#626f82', accent: '#3152be', violet: '#7141c2',
    result: '#00734d', warning: '#8e5300', error: '#b62944',
  },
}

export function defaultConfig({ muted, surface, border, line, accent, result, warning, violet }) {
  return {
    architecture: { iconSize: 116, padding: 44 },
    variables: {
      quadrant1Fill: mix(result, surface, .12), quadrant2Fill: mix(accent, surface, .12),
      quadrant3Fill: mix(violet, surface, .1), quadrant4Fill: mix(warning, surface, .1),
      quadrantInternalBorderStrokeFill: border, quadrantExternalBorderStrokeFill: line,
      archEdgeColor: line, archEdgeArrowColor: line, archEdgeWidth: '1.8',
    },
    themeCSS: `
      .plot rect { rx: 5px; ry: 5px }
      .grid .tick text { font-weight: 600 }
      .eventWrapper { filter: none }
      .lineWrapper line { stroke: ${muted} }
    `,
  }
}
