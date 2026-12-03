const brazilianAreaCodes = new Set([
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '21',
  '22',
  '24',
  '27',
  '28',
  '31',
  '32',
  '33',
  '34',
  '35',
  '37',
  '38',
  '41',
  '42',
  '43',
  '44',
  '45',
  '46',
  '47',
  '48',
  '49',
  '51',
  '53',
  '54',
  '55',
  '61',
  '62',
  '63',
  '64',
  '65',
  '66',
  '67',
  '68',
  '69',
  '71',
  '73',
  '74',
  '75',
  '77',
  '79',
  '81',
  '82',
  '83',
  '84',
  '85',
  '86',
  '87',
  '88',
  '89',
  '91',
  '92',
  '93',
  '94',
  '95',
  '96',
  '97',
  '98',
  '99',
])

export function normalizeWhatsApp(input?: string): string | undefined {
  const raw = input?.trim()
  if (!raw || !/^\+?[\d\s().-]+$/.test(raw)) return undefined

  const digits = raw.replace(/\D/g, '')
  const explicitCountry = raw.startsWith('+') || digits.startsWith('00')
  const international =
    !raw.startsWith('+') && digits.startsWith('00') ? digits.slice(2) : digits
  const localLength = international.length === 10 || international.length === 11
  const normalized =
    !explicitCountry && localLength ? '55' + international : international
  if (!/^[1-9]\d{7,14}$/.test(normalized)) return undefined
  if (!explicitCountry && !localLength && normalized.length < 12)
    return undefined

  if (normalized.startsWith('55')) {
    const local = normalized.slice(2)
    if (
      !brazilianAreaCodes.has(local.slice(0, 2)) ||
      !/^(?:[2-5]\d{7}|9\d{8})$/.test(local.slice(2))
    )
      return undefined
  }
  return normalized
}

export function whatsAppLink(
  input?: string,
  message?: string,
): string | undefined {
  const number = normalizeWhatsApp(input)
  if (
    !number ||
    (message !== undefined &&
      (!message.trim() || /\{\{[^{}]*\}\}/.test(message)))
  )
    return undefined
  if (message === undefined) return 'https://wa.me/' + number
  try {
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message)
  } catch {
    return undefined
  }
}
