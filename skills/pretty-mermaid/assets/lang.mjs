// Keep each Korean and English string together and select the active language.
export const translate = lang => (ko, en) => lang === 'ko' ? ko : en
