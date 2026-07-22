export function formatFCFA(valeur) {
  const n = Number(valeur) || 0
  return new Intl.NumberFormat('fr-SN', {
    style: 'currency',
    currency: 'XOF',
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatDateCourte(dateStr) {
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    new Date(dateStr)
  )
}

export function formatDate(dateStr) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr))
}

export function genererNumeroTicket() {
  const d = new Date()
  const yyyymmdd = d.toISOString().slice(0, 10).replace(/-/g, '')
  const suffixe = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `T-${yyyymmdd}-${suffixe}`
}
