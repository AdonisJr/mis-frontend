const NAME_COMMA = ','
const WHITESPACE_PATTERN = /\s+/

function isBlankName(fullName) {
  return typeof fullName !== 'string' || fullName.trim() === ''
}

function splitWords(nameText) {
  return nameText.trim().split(WHITESPACE_PATTERN).filter(Boolean)
}

function reorderCommaName(fullName) {
  if (isBlankName(fullName)) return ''
  const trimmedName = fullName.trim()
  if (!trimmedName.includes(NAME_COMMA)) return trimmedName
  const commaIndex = trimmedName.indexOf(NAME_COMMA)
  const lastNamePart = trimmedName.slice(0, commaIndex).trim()
  const firstNamePart = trimmedName.slice(commaIndex + 1).trim()
  return `${firstNamePart} ${lastNamePart}`.trim()
}

export function extractFirstName(fullName) {
  if (isBlankName(fullName)) return ''
  const trimmedName = fullName.trim()
  if (!trimmedName.includes(NAME_COMMA)) return splitWords(trimmedName)[0]
  const commaIndex = trimmedName.indexOf(NAME_COMMA)
  const afterComma = trimmedName.slice(commaIndex + 1).trim()
  if (afterComma === '') return trimmedName.slice(0, commaIndex).trim()
  return splitWords(afterComma)[0]
}

export function buildUserInitials(fullName) {
  if (isBlankName(fullName)) return ''
  const nameWords = splitWords(reorderCommaName(fullName))
  if (nameWords.length === 0) return ''
  const firstWord = nameWords[0]
  const lastWord = nameWords[nameWords.length - 1]
  const lastInitial = nameWords.length > 1 ? lastWord[0] : ''
  return `${firstWord[0]}${lastInitial}`.toUpperCase()
}
