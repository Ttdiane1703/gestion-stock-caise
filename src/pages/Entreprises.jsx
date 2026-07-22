import { useEffect, useState } from 'react'
import { Ban, Power, Trash2, Building2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Entreprises() {
  const [entreprises, setEntreprises] = useState([])
  const [profils, setProfils] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = async () => {
    setLoading(true)
    const [{ data: ent }, { data: prof }] = await Promise.all([
      supabase.from('entreprises').select('*').order('created_at', { ascending: false }),
      supabase.from('profils').select('entreprise_id'),
    ])
    setEntreprises(ent ?? [])
    setProfils(prof ?? [])
    setLoading(false)
  }

  useEffect(() => {
    charger()
  }, [])

  const nbEmployes = (entrepriseId) => profils.filter((p) => p.entreprise_id === entrepriseId).length

  const suspendre = async (e) => {
    await supabase.from('entreprises').update({ statut: 'suspendu' }).eq('id', e.id)
    charger()
  }
  const reactiver = async (e) => {
    await supabase.from('entreprises').update({ statut: 'actif' }).eq('id', e.id)
    charger()
  }
  const supprimer = async (e) => {
    if (!confirm(`Supprimer définitivement "${e.nom}" et toutes ses données (produits, ventes, employés) ? Action irréversible.`)) return
    await supabase.from('entreprises').delete().eq('id', e.id)
    charger()
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="label mb-1">Administration plateforme</p>
        <h1 className="text-2xl md:text-3xl font-semibold">Entreprises</h1>
        <p className="text-sm text-ink-400 mt-1">{entreprises.length} entreprise(s) inscrite(s).</p>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-ink-400">Chargement…</p>
        ) : entreprises.length === 0 ? (
          <p className="p-8 text-center text-ink-400 text-sm">Aucune entreprise inscrite pour l'instant.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {entreprises.map((e) => (
              <li key={e.id} className="px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  {e.logo_url ? (
                    <img src={e.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-sable-100 flex items-center justify-center">
                      <Building2 size={18} className="text-sable-500" />
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-sm">{e.nom}</p>
                    <p className="text-xs text-ink-400 mt-0.5">
                      {e.secteur || 'Secteur non renseigné'} · Inscrite le {new Date(e.created_at).toLocaleDateString('fr-FR')} ·{' '}
                      {nbEmployes(e.id)} employé(s) · abonnement {e.abonnement}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded-lg ${
                      e.statut === 'actif' ? 'bg-sauge-500/10 text-sauge-600' : 'bg-rouille-500/10 text-rouille-600'
                    }`}
                  >
                    {e.statut}
                  </span>
                  {e.statut === 'actif' ? (
                    <button onClick={() => suspendre(e)} className="btn text-xs px-2.5 py-1.5 bg-rouille-500/10 text-rouille-600 hover:bg-rouille-500/20">
                      <Ban size={13} /> Suspendre
                    </button>
                  ) : (
                    <button onClick={() => reactiver(e)} className="btn text-xs px-2.5 py-1.5 bg-sauge-500/10 text-sauge-600 hover:bg-sauge-500/20">
                      <Power size={13} /> Réactiver
                    </button>
                  )}
                  <button onClick={() => supprimer(e)} className="p-2 rounded-lg text-ink-400 hover:bg-rouille-500/10 hover:text-rouille-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
