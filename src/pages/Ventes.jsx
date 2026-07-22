import { useState } from 'react'
import { ChevronDown, Receipt, Download } from 'lucide-react'
import { useVentes } from '../hooks/useVentes'
import { useAuth } from '../lib/AuthContext'
import { formatFCFA, formatDate } from '../lib/format'
import { telechargerTicketPDF } from '../lib/pdf'

const LABEL_PAIEMENT = { especes: 'Espèces', wave: 'Wave', orange_money: 'Orange Money', free_money: 'Free Money', carte: 'Carte', mixte: 'Mixte' }

export default function Ventes() {
  const { entreprise } = useAuth()
  const { ventes, loading } = useVentes()
  const [ouvert, setOuvert] = useState(null)

  return (
    <div className="space-y-6">
      <header>
        <p className="label mb-1">Historique</p>
        <h1 className="text-2xl md:text-3xl font-semibold">Ventes</h1>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink-400 text-sm">Chargement…</p>
        ) : ventes.length === 0 ? (
          <div className="p-10 text-center text-ink-400">
            <Receipt size={28} className="mx-auto mb-2 text-ink-300" />
            Aucune vente enregistrée pour l'instant.
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {ventes.map((v) => {
              const estOuvert = ouvert === v.id
              return (
                <li key={v.id}>
                  <button onClick={() => setOuvert(estOuvert ? null : v.id)} className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-sable-50/60">
                    <div>
                      <p className="text-sm font-medium font-mono">{v.numero_ticket}</p>
                      <p className="text-xs text-ink-400">
                        {formatDate(v.created_at)} · {LABEL_PAIEMENT[v.mode_paiement] || v.mode_paiement}
                        {v.profils?.nom ? ` · ${v.profils.nom} ${v.profils.prenom || ''}` : ''}
                        {v.clients?.nom ? ` · Client: ${v.clients.nom}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold">{formatFCFA(v.total)}</span>
                      <ChevronDown size={16} className={`text-ink-400 transition-transform ${estOuvert ? 'rotate-180' : ''}`} />
                    </div>
                  </button>
                  {estOuvert && (
                    <div className="px-4 pb-4 space-y-3">
                      <ul className="bg-sable-50 rounded-xl p-3 space-y-1.5">
                        {v.ventes_lignes?.map((l) => (
                          <li key={l.id} className="flex justify-between text-sm">
                            <span>{l.quantite} × {l.nom_produit}</span>
                            <span className="font-mono text-ink-500">{formatFCFA(l.sous_total)}</span>
                          </li>
                        ))}
                        {v.remise > 0 && (
                          <li className="flex justify-between text-sm text-rouille-600 pt-1 border-t border-ink-100">
                            <span>Remise</span>
                            <span className="font-mono">-{formatFCFA(v.remise)}</span>
                          </li>
                        )}
                      </ul>
                      <button onClick={() => telechargerTicketPDF(v, entreprise)} className="btn-ghost text-xs">
                        <Download size={14} /> Télécharger le ticket PDF
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
