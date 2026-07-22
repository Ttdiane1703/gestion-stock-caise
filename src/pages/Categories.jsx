import { useState } from 'react'
import { Plus, Pencil, Trash2, X, Tags } from 'lucide-react'
import { useCategories } from '../hooks/useCategories'
import { formatFCFA } from '../lib/format'

export default function Categories() {
  const { categories, loading, ajouter, modifier, supprimer } = useCategories()
  const [modalOuvert, setModalOuvert] = useState(false)
  const [enEdition, setEnEdition] = useState(null)
  const [nom, setNom] = useState('')
  const [description, setDescription] = useState('')

  const ouvrirAjout = () => {
    setEnEdition(null)
    setNom('')
    setDescription('')
    setModalOuvert(true)
  }

  const ouvrirEdition = (cat) => {
    setEnEdition(cat)
    setNom(cat.nom)
    setDescription(cat.description || '')
    setModalOuvert(true)
  }

  const enregistrer = async (e) => {
    e.preventDefault()
    try {
      if (enEdition) await modifier(enEdition.id, { nom, description })
      else await ajouter(nom, description)
      setModalOuvert(false)
    } catch (err) {
      alert('Erreur : ' + err.message)
    }
  }

  const gererSuppression = async (cat) => {
    if (cat.produits?.length > 0) {
      alert(`Impossible de supprimer : ${cat.produits.length} produit(s) utilisent cette catégorie.`)
      return
    }
    if (confirm(`Supprimer la catégorie "${cat.nom}" ?`)) await supprimer(cat.id)
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="label mb-1">Inventaire</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Catégories</h1>
        </div>
        <button onClick={ouvrirAjout} className="btn-primary">
          <Plus size={17} /> <span className="hidden sm:inline">Nouvelle catégorie</span>
        </button>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink-400 text-sm">Chargement…</p>
        ) : categories.length === 0 ? (
          <div className="p-10 text-center text-ink-400">
            <Tags size={28} className="mx-auto mb-2 text-ink-300" />
            Aucune catégorie pour l'instant.
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {categories.map((cat) => {
              const nbProduits = cat.produits?.length || 0
              const valeurStock = (cat.produits || []).reduce((acc, p) => acc + p.quantite * p.prix_achat, 0)
              return (
                <li key={cat.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm">{cat.nom}</p>
                    <p className="text-xs text-ink-400 mt-0.5">
                      {nbProduits} produit(s) · {formatFCFA(valeurStock)} de stock
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => ouvrirEdition(cat)} className="p-2 rounded-lg text-ink-500 hover:bg-ink-100">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => gererSuppression(cat)} className="p-2 rounded-lg text-ink-400 hover:bg-rouille-500/10 hover:text-rouille-600">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {modalOuvert && (
        <div className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
          <form onSubmit={enregistrer} className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{enEdition ? 'Modifier' : 'Nouvelle catégorie'}</h2>
              <button type="button" onClick={() => setModalOuvert(false)} className="p-1.5 rounded-lg hover:bg-ink-100">
                <X size={18} />
              </button>
            </div>
            <label className="block space-y-1.5">
              <span className="label">Nom</span>
              <input required className="input" value={nom} onChange={(e) => setNom(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className="label">Description (optionnel)</span>
              <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setModalOuvert(false)} className="btn-ghost flex-1">Annuler</button>
              <button type="submit" className="btn-primary flex-1">Enregistrer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
