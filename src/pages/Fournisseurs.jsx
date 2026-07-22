import { useState } from 'react'
import { Plus, Pencil, Trash2, X, Truck } from 'lucide-react'
import { useFournisseurs } from '../hooks/useFournisseurs'

const VIDE = { nom: '', telephone: '', email: '', adresse: '', ville: '', pays: 'Sénégal' }

export default function Fournisseurs() {
  const { fournisseurs, loading, ajouter, modifier, supprimer } = useFournisseurs()
  const [modalOuvert, setModalOuvert] = useState(false)
  const [enEdition, setEnEdition] = useState(null)
  const [form, setForm] = useState(VIDE)

  const ouvrirAjout = () => {
    setEnEdition(null)
    setForm(VIDE)
    setModalOuvert(true)
  }
  const ouvrirEdition = (f) => {
    setEnEdition(f)
    setForm(f)
    setModalOuvert(true)
  }

  const enregistrer = async (e) => {
    e.preventDefault()
    try {
      if (enEdition) await modifier(enEdition.id, form)
      else await ajouter(form)
      setModalOuvert(false)
    } catch (err) {
      alert('Erreur : ' + err.message)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="label mb-1">Partenaires</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Fournisseurs</h1>
        </div>
        <button onClick={ouvrirAjout} className="btn-primary">
          <Plus size={17} /> <span className="hidden sm:inline">Nouveau fournisseur</span>
        </button>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink-400 text-sm">Chargement…</p>
        ) : fournisseurs.length === 0 ? (
          <div className="p-10 text-center text-ink-400">
            <Truck size={28} className="mx-auto mb-2 text-ink-300" />
            Aucun fournisseur enregistré.
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {fournisseurs.map((f) => (
              <li key={f.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{f.nom}</p>
                  <p className="text-xs text-ink-400 mt-0.5">
                    {[f.telephone, f.ville, f.pays].filter(Boolean).join(' · ') || 'Aucune info'}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => ouvrirEdition(f)} className="p-2 rounded-lg text-ink-500 hover:bg-ink-100">
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => confirm(`Supprimer "${f.nom}" ?`) && supprimer(f.id)}
                    className="p-2 rounded-lg text-ink-400 hover:bg-rouille-500/10 hover:text-rouille-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {modalOuvert && (
        <div className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
          <form onSubmit={enregistrer} className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{enEdition ? 'Modifier' : 'Nouveau fournisseur'}</h2>
              <button type="button" onClick={() => setModalOuvert(false)} className="p-1.5 rounded-lg hover:bg-ink-100">
                <X size={18} />
              </button>
            </div>
            {['nom', 'telephone', 'email', 'adresse', 'ville', 'pays'].map((cle) => (
              <label key={cle} className="block space-y-1.5">
                <span className="label capitalize">{cle}</span>
                <input
                  required={cle === 'nom'}
                  className="input"
                  value={form[cle] || ''}
                  onChange={(e) => setForm({ ...form, [cle]: e.target.value })}
                />
              </label>
            ))}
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
