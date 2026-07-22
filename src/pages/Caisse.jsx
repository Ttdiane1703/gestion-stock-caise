import { useMemo, useState } from 'react'
import { Plus, Minus, Trash2, Search, CheckCircle2, Download, Wallet, ChevronDown, ChevronUp } from 'lucide-react'
import { useProduits } from '../hooks/useProduits'
import { useVentes } from '../hooks/useVentes'
import { useClients } from '../hooks/useClients'
import { useCaisse } from '../hooks/useCaisse'
import { useAuth } from '../lib/AuthContext'
import { formatFCFA } from '../lib/format'
import { telechargerTicketPDF } from '../lib/pdf'

const MODES_PAIEMENT = [
  { id: 'especes', label: 'Espèces' },
  { id: 'wave', label: 'Wave' },
  { id: 'orange_money', label: 'Orange Money' },
  { id: 'free_money', label: 'Free Money' },
  { id: 'carte', label: 'Carte' },
  { id: 'mixte', label: 'Mixte' },
]

export default function Caisse() {
  const { entreprise } = useAuth()
  const { produits, loading } = useProduits()
  const { enregistrerVente } = useVentes()
  const { clients } = useClients()
  const { mouvements, enregistrerMouvement, sessionOuverte, soldeEstime } = useCaisse()

  const [panier, setPanier] = useState([])
  const [recherche, setRecherche] = useState('')
  const [modePaiement, setModePaiement] = useState('especes')
  const [montantRecu, setMontantRecu] = useState('')
  const [remise, setRemise] = useState('')
  const [clientId, setClientId] = useState('')
  const [enTraitement, setEnTraitement] = useState(false)
  const [dernierTicket, setDernierTicket] = useState(null)
  const [panneauCaisseOuvert, setPanneauCaisseOuvert] = useState(false)

  const produitsFiltres = produits.filter((p) => p.actif !== false && p.nom.toLowerCase().includes(recherche.toLowerCase()))

  const sousTotal = useMemo(() => panier.reduce((acc, l) => acc + l.prix_vente * l.quantite, 0), [panier])
  const total = Math.max(sousTotal - (Number(remise) || 0), 0)

  const ajouterAuPanier = (produit) => {
    setPanier((prev) => {
      const existant = prev.find((l) => l.produit_id === produit.id)
      if (existant) {
        if (existant.quantite >= produit.quantite) return prev
        return prev.map((l) => (l.produit_id === produit.id ? { ...l, quantite: l.quantite + 1 } : l))
      }
      if (produit.quantite <= 0) return prev
      return [...prev, { produit_id: produit.id, nom: produit.nom, prix_vente: produit.prix_vente, quantite: 1, stockDispo: produit.quantite }]
    })
  }

  const changerQuantite = (produitId, delta) => {
    setPanier((prev) =>
      prev.map((l) => (l.produit_id === produitId ? { ...l, quantite: Math.max(0, Math.min(l.quantite + delta, l.stockDispo)) } : l)).filter((l) => l.quantite > 0)
    )
  }

  const retirerLigne = (produitId) => setPanier((prev) => prev.filter((l) => l.produit_id !== produitId))

  const viderPanier = () => {
    setPanier([])
    setMontantRecu('')
    setRemise('')
    setClientId('')
    setDernierTicket(null)
  }

  const finaliserVente = async () => {
    if (panier.length === 0) return
    setEnTraitement(true)
    try {
      const vente = await enregistrerVente(panier, {
        modePaiement,
        montantRecu: montantRecu ? Number(montantRecu) : total,
        remise: Number(remise) || 0,
        clientId: clientId || null,
      })
      setDernierTicket(vente)
      setPanier([])
      setMontantRecu('')
      setRemise('')
    } catch (err) {
      alert('Erreur lors de la vente : ' + err.message)
    } finally {
      setEnTraitement(false)
    }
  }

  const monnaie = montantRecu ? Math.max(Number(montantRecu) - total, 0) : 0

  const ouvertureCaisse = async () => {
    const montant = prompt('Montant en caisse à l\'ouverture (FCFA) :', '0')
    if (montant === null) return
    await enregistrerMouvement('ouverture', montant, 'Ouverture de caisse')
  }
  const fermetureCaisse = async () => {
    const montant = prompt('Montant compté en caisse à la fermeture (FCFA) :', String(soldeEstime))
    if (montant === null) return
    await enregistrerMouvement('fermeture', montant, 'Fermeture de caisse')
  }
  const depotRetrait = async (type) => {
    const montant = prompt(`Montant du ${type === 'depot' ? 'dépôt' : 'retrait'} (FCFA) :`)
    if (montant === null || !montant) return
    const notes = prompt('Motif (optionnel) :') || ''
    await enregistrerMouvement(type, montant, notes)
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="label mb-1">Point de vente</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Caisse</h1>
        </div>
        <button onClick={() => setPanneauCaisseOuvert(!panneauCaisseOuvert)} className="btn-ghost text-sm">
          <Wallet size={16} /> État de caisse {panneauCaisseOuvert ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </header>

      {panneauCaisseOuvert && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm">
              Solde estimé du jour : <strong className="font-mono">{formatFCFA(soldeEstime)}</strong>
            </p>
            <span className={`text-xs px-2 py-1 rounded-lg font-semibold ${sessionOuverte ? 'bg-sauge-500/10 text-sauge-600' : 'bg-ink-100 text-ink-500'}`}>
              {sessionOuverte ? 'Caisse ouverte' : 'Caisse fermée'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={ouvertureCaisse} className="btn-ghost text-xs px-3 py-1.5">Ouvrir la caisse</button>
            <button onClick={() => depotRetrait('depot')} className="btn-ghost text-xs px-3 py-1.5">Dépôt</button>
            <button onClick={() => depotRetrait('retrait')} className="btn-ghost text-xs px-3 py-1.5">Retrait</button>
            <button onClick={fermetureCaisse} className="btn-ghost text-xs px-3 py-1.5">Fermer la caisse</button>
          </div>
          {mouvements.length > 0 && (
            <ul className="text-xs text-ink-400 space-y-1 pt-2 border-t border-ink-100">
              {mouvements.map((m) => (
                <li key={m.id} className="flex justify-between">
                  <span className="capitalize">{m.type} {m.notes ? `— ${m.notes}` : ''}</span>
                  <span className="font-mono">{formatFCFA(m.montant)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
            <input className="input pl-10" placeholder="Chercher un produit à vendre…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
          </div>

          {loading ? (
            <p className="text-ink-400 text-sm">Chargement des produits…</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {produitsFiltres.map((p) => {
                const epuise = p.quantite <= 0
                return (
                  <button key={p.id} disabled={epuise} onClick={() => ajouterAuPanier(p)} className="card p-4 text-left hover:border-sable-400 hover:shadow-md transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                    <p className="font-medium text-sm text-ink-800 leading-snug mb-1">{p.nom}</p>
                    <p className="font-mono text-sable-600 font-semibold text-sm">{formatFCFA(p.prix_vente)}</p>
                    <p className="text-xs text-ink-400 mt-1">{epuise ? 'Épuisé' : `${p.quantite} ${p.unite} dispo`}</p>
                  </button>
                )
              })}
              {produitsFiltres.length === 0 && <p className="col-span-full text-ink-400 text-sm py-6 text-center">Aucun produit trouvé.</p>}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="card p-5 space-y-4 sticky top-6">
            <h2 className="font-semibold">Ticket en cours</h2>

            {dernierTicket ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 size={40} className="text-sauge-500 mx-auto" />
                <p className="font-semibold">Vente enregistrée</p>
                <p className="text-sm text-ink-400 font-mono">{dernierTicket.numero_ticket}</p>
                <p className="text-2xl font-display font-semibold">{formatFCFA(dernierTicket.total)}</p>
                <button onClick={() => telechargerTicketPDF(dernierTicket, entreprise)} className="btn-ghost w-full">
                  <Download size={16} /> Télécharger le PDF
                </button>
                <button onClick={viderPanier} className="btn-primary w-full">Nouvelle vente</button>
              </div>
            ) : (
              <>
                {panier.length === 0 ? (
                  <p className="text-sm text-ink-400 py-6 text-center">Le panier est vide. Sélectionne des produits à gauche.</p>
                ) : (
                  <ul className="space-y-3 max-h-56 overflow-y-auto pr-1">
                    {panier.map((l) => (
                      <li key={l.produit_id} className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{l.nom}</p>
                          <p className="text-xs text-ink-400 font-mono">{formatFCFA(l.prix_vente)} / unité</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => changerQuantite(l.produit_id, -1)} className="p-1.5 rounded-lg hover:bg-ink-100"><Minus size={14} /></button>
                          <span className="w-6 text-center text-sm font-mono">{l.quantite}</span>
                          <button onClick={() => changerQuantite(l.produit_id, 1)} className="p-1.5 rounded-lg hover:bg-ink-100"><Plus size={14} /></button>
                        </div>
                        <p className="w-20 text-right text-sm font-mono">{formatFCFA(l.prix_vente * l.quantite)}</p>
                        <button onClick={() => retirerLigne(l.produit_id)} className="p-1.5 rounded-lg text-ink-300 hover:text-rouille-600 hover:bg-rouille-500/10"><Trash2 size={14} /></button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="border-t border-ink-100 pt-4 space-y-3">
                  <label className="block space-y-1.5">
                    <span className="label">Client (optionnel)</span>
                    <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                      <option value="">Client de passage</option>
                      {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                    </select>
                  </label>

                  <div className="flex items-center justify-between text-sm text-ink-500">
                    <span>Sous-total</span>
                    <span className="font-mono">{formatFCFA(sousTotal)}</span>
                  </div>
                  <label className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-ink-500">Remise</span>
                    <input type="number" min="0" className="input w-28 text-right" value={remise} onChange={(e) => setRemise(e.target.value)} placeholder="0" />
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-ink-500">Total</span>
                    <span className="text-2xl font-display font-semibold">{formatFCFA(total)}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {MODES_PAIEMENT.map((m) => (
                      <button key={m.id} onClick={() => setModePaiement(m.id)} className={`text-xs font-semibold rounded-lg py-2 border transition-colors ${modePaiement === m.id ? 'bg-ink-700 text-sable-50 border-ink-700' : 'border-ink-200 text-ink-500 hover:border-ink-400'}`}>
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {modePaiement === 'especes' && (
                    <div>
                      <span className="label">Montant reçu</span>
                      <input type="number" className="input mt-1" placeholder={String(total)} value={montantRecu} onChange={(e) => setMontantRecu(e.target.value)} />
                      {montantRecu !== '' && (
                        <p className="text-xs text-ink-400 mt-1">Monnaie à rendre : <strong className="text-ink-600">{formatFCFA(monnaie)}</strong></p>
                      )}
                    </div>
                  )}

                  <button onClick={finaliserVente} disabled={panier.length === 0 || enTraitement} className="btn-accent w-full">
                    {enTraitement ? 'Enregistrement…' : `Encaisser ${formatFCFA(total)}`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
