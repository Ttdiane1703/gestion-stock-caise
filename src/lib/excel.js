import * as XLSX from 'xlsx'

/**
 * Exporte un tableau d'objets JS en fichier .xlsx téléchargeable.
 * lignes: [{ colonne1: valeur, colonne2: valeur, ... }]
 */
export function exporterExcel(lignes, nomFichier = 'export.xlsx', nomFeuille = 'Feuille1') {
  const feuille = XLSX.utils.json_to_sheet(lignes)
  const classeur = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(classeur, feuille, nomFeuille)
  XLSX.writeFile(classeur, nomFichier)
}
