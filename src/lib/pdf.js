import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatFCFA, formatDate } from './format'

/**
 * Génère et télécharge le PDF d'un ticket de caisse.
 * vente: { numero_ticket, total, remise, tva_totale, mode_paiement, created_at, ventes_lignes: [...] }
 * entreprise: { nom, nom_boutique, adresse, telephone }
 */
export function telechargerTicketPDF(vente, entreprise) {
  const doc = new jsPDF({ unit: 'mm', format: [80, 200] }) // format ticket de caisse
  let y = 10

  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text(entreprise?.nom_boutique || entreprise?.nom || 'Ticket de caisse', 40, y, { align: 'center' })
  y += 5

  doc.setFontSize(8)
  doc.setFont(undefined, 'normal')
  if (entreprise?.adresse) {
    doc.text(entreprise.adresse, 40, y, { align: 'center' })
    y += 4
  }
  if (entreprise?.telephone) {
    doc.text(entreprise.telephone, 40, y, { align: 'center' })
    y += 4
  }

  y += 2
  doc.setLineWidth(0.2)
  doc.line(5, y, 75, y)
  y += 5

  doc.text(`Ticket : ${vente.numero_ticket}`, 5, y)
  y += 4
  doc.text(formatDate(vente.created_at), 5, y)
  y += 6

  const lignes = (vente.ventes_lignes || []).map((l) => [
    l.nom_produit,
    String(l.quantite),
    formatFCFA(l.sous_total),
  ])

  autoTable(doc, {
    startY: y,
    head: [['Produit', 'Qté', 'Total']],
    body: lignes,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: 1 },
    headStyles: { fontStyle: 'bold' },
    margin: { left: 5, right: 5 },
  })

  y = doc.lastAutoTable.finalY + 4
  doc.line(5, y, 75, y)
  y += 5

  if (vente.remise > 0) {
    doc.text(`Remise : -${formatFCFA(vente.remise)}`, 5, y)
    y += 4
  }
  doc.setFont(undefined, 'bold')
  doc.text(`TOTAL : ${formatFCFA(vente.total)}`, 5, y)
  y += 5
  doc.setFont(undefined, 'normal')
  doc.text(`Paiement : ${vente.mode_paiement}`, 5, y)
  y += 6

  doc.setFontSize(7)
  doc.text('Merci de votre visite !', 40, y, { align: 'center' })

  doc.save(`ticket-${vente.numero_ticket}.pdf`)
}

/**
 * Génère un rapport PDF (tableau + total) pour une période donnée.
 */
export function telechargerRapportPDF({ titre, colonnes, lignes, total, entreprise }) {
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text(entreprise?.nom_boutique || entreprise?.nom || 'Rapport', 14, 18)
  doc.setFontSize(11)
  doc.text(titre, 14, 26)

  autoTable(doc, {
    startY: 32,
    head: [colonnes],
    body: lignes,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [34, 49, 47] },
  })

  const y = doc.lastAutoTable.finalY + 8
  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text(`Total : ${formatFCFA(total)}`, 14, y)

  doc.save(`rapport-${titre.replace(/\s+/g, '-').toLowerCase()}.pdf`)
}
