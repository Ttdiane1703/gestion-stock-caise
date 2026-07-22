import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, ChevronRight, Clock, Copy } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

const LABEL_ROLE = { employeur: 'Employeur', caissier: 'Caissier', gestionnaire_stock: 'Gestionnaire de stock', admin_plateforme: 'Admin plateforme' }

export default function Equipe() {
  const { profil: monProfil, entreprise } = useAuth()
  const [profils, setProfils] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = async () => {
    setLoading(true)
    const { data } = await supabase.from('profils').select('*').order('created_at', { ascending: false })
    setProfils(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    charger()
  }, [])

  const copierCode = () => {
    navigator.clipboard.writeText(entreprise?.code_invitation || '')
    alert(`Code copié : ${entreprise?.code_invitation}`)
  }

  const enAttente = profils.filter((p) => p.statut === 'en_attente')
  const actifs = profils.filter((p) => p.statut === 'actif')

  return (
    <div className="space-y-6">
      <header>
        <p className="label mb-1">Accès</p>
        <h1 className="text-2xl md:text-3xl font-semibold">Équipe</h1>
        <p className="text-sm text-ink-400 mt-1">Valide les nouveaux comptes, gère les rôles, et consulte l'activité de chaque employé.</p>
      </header>

      {entreprise && (
        <div className="card p-4 flex items-center justify-between gap-3">
          <div>
            <p className="label mb-1">Code d'invitation employé</p>
            <p className="font-mono text-lg font-semibold">{entreprise.code_invitation}</p>
          </div>
          <button onClick={copierCode} className="btn-ghost text-sm"><Copy size={15} /> Copier</button>
        </div>
      )}

      {loading ? (
        <p className="text-ink-400 text-sm">Chargement…</p>
      ) : (
        <>
          {enAttente.length > 0 && (
            <div className="card overflow-hidden border-sable-400/40">
              <div className="px-4 py-3 border-b border-ink-100 flex items-center gap-2">
                <Clock size={16} className="text-sable-600" />
                <h2 className="text-sm font-semibold">En attente de validation ({enAttente.length})</h2>
              </div>
              <ul className="divide-y divide-ink-100">
                {enAttente.map((p) => (
                  <li key={p.id}>
                    <Link to={`/equipe/${p.id}`} className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-sable-50/60">
                      <div>
                        <p className="font-medium text-sm">{p.nom} {p.prenom || ''}</p>
                        <p className="text-xs text-ink-400 mt-0.5">Inscrit le {new Date(p.created_at).toLocaleDateString('fr-FR')}</p>
                      </div>
                      <ChevronRight size={16} className="text-ink-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-ink-100">
              <h2 className="text-sm font-semibold">Comptes actifs ({actifs.length})</h2>
            </div>
            {actifs.length === 0 ? (
              <p className="p-6 text-sm text-ink-400">Aucun compte actif pour l'instant.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {actifs.map((p) => (
                  <li key={p.id}>
                    <Link to={`/equipe/${p.id}`} className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-sable-50/60">
                      <div className="flex items-center gap-3">
                        {p.photo_url && <img src={p.photo_url} alt="" className="w-8 h-8 rounded-full object-cover" />}
                        <div>
                          <p className="font-medium text-sm flex items-center gap-2">
                            {p.nom} {p.prenom || ''}
                            {p.id === monProfil?.id && <span className="text-xs text-ink-400">(toi)</span>}
                          </p>
                          <p className="text-xs text-ink-400 mt-0.5">{LABEL_ROLE[p.role] || p.role}</p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-ink-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      <div className="card p-4 flex items-start gap-3 bg-sable-50/60">
        <ShieldCheck size={18} className="text-sable-600 mt-0.5 shrink-0" />
        <p className="text-xs text-ink-500">
          Pour créer un compte employé sans email de confirmation : va dans ton projet Supabase →{' '}
          <strong>Authentication &gt; Users &gt; Add user</strong>, coche <strong>"Auto Confirm User"</strong>. Le
          compte apparaîtra ci-dessus en "en attente" — clique dessus pour compléter sa fiche et l'activer. Un employé
          qui s'inscrit lui-même avec le code d'invitation reçoit un email de confirmation puis apparaît aussi ici.
        </p>
      </div>
    </div>
  )
}
