import React from 'react'
import { translate } from '../lang.mjs'
import { themes } from '../themes/index.mjs'

export const snapshot = document.documentElement.hasAttribute('data-snapshot')
export const { theme: initialTheme, grid: initialGrid } = document.documentElement.dataset
export const Theme = React.createContext(themes[initialTheme])
export const Lang = React.createContext('en')
export const useText = () => translate(React.useContext(Lang))
export const themeName = ({ family, name, nameEn }, t) => t(family ? name : '기본 ' + name, family ? nameEn : 'Default ' + nameEn)
export const Comparing = React.createContext(false)
export const Grid = React.createContext(false)
export const familyClass = (name, theme) => theme.family === 'linework' ? name + ' linework' : name
