import { useState } from 'react'
import { Plus, Pencil, Trash2, X, Contact } from 'lucide-react'
import { useClients } from '../hooks/useClients'

const VIDE = { nom: '', telephone: '', email: '', adresse: '', points_fidelite: 0 }

export default function Clients() {
  const { clients, loading, ajouter, modifier, supprimer } = useClients()
  const [modalOuvert, setModalOuvert] = useState(false)
  const [enEdition, setEnEdition] = useState(null)
  const [form, setForm] = useState(VIDE)

  const ouvrirAjout = () => {
    setEnEdition(null)
    setForm(VIDE)
    setModalOuvert(true)
  }
  const ouvrirEdition = (c) => {
    setEnEdition(c)
    setForm(c)
    setModalOuvert(true)
  }

  const enregistrer = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...form, points_fidelite: Number(form.points_fidelite) || 0 }
      if (enEdition) await modifier(enEdition.id, payload)
      else await ajouter(payload)
      setModalOuvert(false)
    } catch (err) {
      alert('Erreur : ' + err.message)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="label mb-1">Clientèle</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Clients</h1>
        </div>
        <button onClick={ouvrirAjout} className="btn-primary">
          <Plus size={17} /> <span className="hidden sm:inline">Nouveau client</span>
        </button>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink-400 text-sm">Chargement…</p>
        ) : clients.length === 0 ? (
          <div className="p-10 text-center text-ink-400">
            <Contact size={28} className="mx-auto mb-2 text-ink-300" />
            Aucun client enregistré.
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {clients.map((c) => (
              <li key={c.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{c.nom}</p>
                  <p className="text-xs text-ink-400 mt-0.5">
                    {c.telephone || '—'} · {c.points_fidelite} pt(s) fidélité
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => ouvrirEdition(c)} className="p-2 rounded-lg text-ink-500 hover:bg-ink-100">
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => confirm(`Supprimer "${c.nom}" ?`) && supprimer(c.id)}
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
              <h2 className="text-lg font-semibold">{enEdition ? 'Modifier' : 'Nouveau client'}</h2>
              <button type="button" onClick={() => setModalOuvert(false)} className="p-1.5 rounded-lg hover:bg-ink-100">
                <X size={18} />
              </button>
            </div>
            <label className="block space-y-1.5">
              <span className="label">Nom</span>
              <input required className="input" value={form.nom || ''} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            </label>
            <label className="block space-y-1.5">
              <span className="label">Téléphone</span>
              <input className="input" value={form.telephone || ''} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            </label>
            <label className="block space-y-1.5">
              <span className="label">Email</span>
              <input className="input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="block space-y-1.5">
              <span className="label">Adresse</span>
              <input className="input" value={form.adresse || ''} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
            </label>
            <label className="block space-y-1.5">
              <span className="label">Points de fidélité</span>
              <input type="number" className="input" value={form.points_fidelite || 0} onChange={(e) => setForm({ ...form, points_fidelite: e.target.value })} />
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
