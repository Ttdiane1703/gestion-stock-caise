import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Pencil, Save, X, UserCheck, UserX, Ban, Power } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { useVentesParVendeur } from '../hooks/useVentes'
import { formatFCFA, formatDate } from '../lib/format'
import { televerserPhoto } from '../lib/storage'

const CHAMPS = [
  { cle: 'nom', label: 'Nom' },
  { cle: 'prenom', label: 'Prénom' },
  { cle: 'telephone', label: 'Téléphone' },
  { cle: 'email', label: 'Email' },
  { cle: 'sexe', label: 'Sexe', options: ['homme', 'femme'] },
  { cle: 'date_naissance', label: 'Date de naissance', type: 'date' },
  { cle: 'lieu_naissance', label: 'Lieu de naissance' },
  { cle: 'numero_cni', label: 'Numéro CNI' },
  { cle: 'quartier', label: 'Quartier' },
  { cle: 'adresse', label: 'Adresse' },
  { cle: 'poste', label: 'Poste' },
  { cle: 'salaire', label: 'Salaire (optionnel)', type: 'number' },
]

const ROLES = [
  { id: 'caissier', label: 'Caissier — ventes uniquement' },
  { id: 'gestionnaire_stock', label: 'Gestionnaire de stock' },
  { id: 'employeur', label: 'Employeur — accès complet' },
]

export default function DetailEmploye() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profil: monProfil } = useAuth()
  const [profil, setProfil] = useState(null)
  const [edition, setEdition] = useState(false)
  const [brouillon, setBrouillon] = useState({})
  const [fichierPhoto, setFichierPhoto] = useState(null)
  const [loading, setLoading] = useState(true)
  const { ventes, loading: loadingVentes } = useVentesParVendeur(id)

  const charger = async () => {
    setLoading(true)
    const { data } = await supabase.from('profils').select('*').eq('id', id).single()
    setProfil(data)
    setBrouillon(data ?? {})
    setLoading(false)
  }

  useEffect(() => {
    charger()
  }, [id])

  const enregistrer = async () => {
    let photoUrl = brouillon.photo_url || null
    if (fichierPhoto) photoUrl = await televerserPhoto(fichierPhoto, 'profils')
    const { date_naissance, salaire, ...reste } = brouillon
    await supabase
      .from('profils')
      .update({ ...reste, date_naissance: date_naissance || null, salaire: salaire || null, photo_url: photoUrl })
      .eq('id', id)
    setEdition(false)
    charger()
  }

  const confirmer = async () => {
    await supabase
      .from('profils')
      .update({ statut: 'actif', entreprise_id: profil.entreprise_id || monProfil.entreprise_id })
      .eq('id', id)
    charger()
  }
  const refuser = async () => {
    if (!confirm("Refuser définitivement l'accès de cette personne ? Cette action est irréversible.")) return
    await supabase.from('profils').delete().eq('id', id)
    navigate('/equipe')
  }
  const desactiver = async () => {
    await supabase.from('profils').update({ statut: 'desactive' }).eq('id', id)
    charger()
  }
  const reactiver = async () => {
    await supabase.from('profils').update({ statut: 'actif' }).eq('id', id)
    charger()
  }
  const changerRole = async (role) => {
    await supabase.from('profils').update({ role }).eq('id', id)
    charger()
  }

  const maintenant = new Date()
  const debutJour = new Date(maintenant); debutJour.setHours(0, 0, 0, 0)
  const debutSemaine = new Date(maintenant); debutSemaine.setDate(debutSemaine.getDate() - 7)
  const debutMois = new Date(maintenant); debutMois.setDate(debutMois.getDate() - 30)

  const filtrerDepuis = (date) => ventes.filter((v) => new Date(v.created_at) >= date)
  const totalDepuis = (liste) => liste.reduce((acc, v) => acc + Number(v.total), 0)

  const ventesJour = filtrerDepuis(debutJour)
  const ventesSemaine = filtrerDepuis(debutSemaine)
  const ventesMois = filtrerDepuis(debutMois)

  if (loading || !profil) return <p className="text-ink-400 text-sm">Chargement…</p>

  return (
    <div className="space-y-6">
      <Link to="/equipe" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft size={16} /> Retour à l'équipe
      </Link>

      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          {profil.photo_url && <img src={profil.photo_url} alt="" className="w-14 h-14 rounded-full object-cover" />}
          <div>
            <p className="label mb-1">
              {profil.statut === 'en_attente' && 'En attente de validation'}
              {profil.statut === 'actif' && 'Actif'}
              {profil.statut === 'desactive' && 'Désactivé'}
            </p>
            <h1 className="text-2xl md:text-3xl font-semibold">{profil.nom} {profil.prenom || ''}</h1>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {profil.statut === 'en_attente' && (
            <>
              <button onClick={confirmer} className="btn text-sm bg-sauge-500/10 text-sauge-600 hover:bg-sauge-500/20"><UserCheck size={15} /> Confirmer</button>
              <button onClick={refuser} className="btn text-sm bg-rouille-500/10 text-rouille-600 hover:bg-rouille-500/20"><UserX size={15} /> Refuser</button>
            </>
          )}
          {profil.statut === 'actif' && profil.id !== monProfil?.id && (
            <button onClick={desactiver} className="btn text-sm bg-rouille-500/10 text-rouille-600 hover:bg-rouille-500/20"><Ban size={15} /> Désactiver</button>
          )}
          {profil.statut === 'desactive' && (
            <button onClick={reactiver} className="btn text-sm bg-sauge-500/10 text-sauge-600 hover:bg-sauge-500/20"><Power size={15} /> Réactiver</button>
          )}
          {!edition ? (
            <button onClick={() => setEdition(true)} className="btn-ghost"><Pencil size={16} /> Modifier</button>
          ) : (
            <>
              <button onClick={() => { setEdition(false); setBrouillon(profil) }} className="btn-ghost"><X size={16} /> Annuler</button>
              <button onClick={enregistrer} className="btn-primary"><Save size={16} /> Enregistrer</button>
            </>
          )}
        </div>
      </header>

      {profil.id !== monProfil?.id && (
        <div className="card p-4 flex items-center justify-between gap-3">
          <span className="label">Rôle</span>
          <select className="input w-auto" value={profil.role} onChange={(e) => changerRole(e.target.value)}>
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>
      )}

      <div className="card p-5 md:p-6">
        <h2 className="text-base font-semibold mb-4">Informations personnelles</h2>
        {edition && (
          <label className="block space-y-1.5 mb-4">
            <span className="label">Photo</span>
            <input type="file" accept="image/*" className="input" onChange={(e) => setFichierPhoto(e.target.files[0])} />
          </label>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          {CHAMPS.map(({ cle, label, type, options }) => (
            <div key={cle}>
              <span className="label">{label}</span>
              {edition ? (
                options ? (
                  <select className="input mt-1" value={brouillon[cle] || ''} onChange={(e) => setBrouillon({ ...brouillon, [cle]: e.target.value })}>
                    <option value="">—</option>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input type={type || 'text'} className="input mt-1" value={brouillon[cle] || ''} onChange={(e) => setBrouillon({ ...brouillon, [cle]: e.target.value })} />
                )
              ) : (
                <p className="text-sm text-ink-700 mt-1">
                  {cle === 'date_naissance' && profil[cle] ? new Date(profil[cle]).toLocaleDateString('fr-FR') : profil[cle] || <span className="text-ink-300">—</span>}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 md:gap-4">
        <StatCarte label="Ventes du jour" montant={totalDepuis(ventesJour)} nb={ventesJour.length} />
        <StatCarte label="7 derniers jours" montant={totalDepuis(ventesSemaine)} nb={ventesSemaine.length} />
        <StatCarte label="30 derniers jours" montant={totalDepuis(ventesMois)} nb={ventesMois.length} />
      </div>

      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-ink-100">
          <h2 className="text-sm font-semibold">Historique complet des ventes</h2>
        </div>
        {loadingVentes ? (
          <p className="p-6 text-sm text-ink-400">Chargement…</p>
        ) : ventes.length === 0 ? (
          <p className="p-6 text-sm text-ink-400">Aucune vente enregistrée par cette personne.</p>
        ) : (
          <ul className="divide-y divide-ink-100 max-h-96 overflow-y-auto">
            {ventes.map((v) => (
              <li key={v.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-mono">{v.numero_ticket}</p>
                  <p className="text-xs text-ink-400">{formatDate(v.created_at)}</p>
                </div>
                <span className="font-mono font-semibold">{formatFCFA(v.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function StatCarte({ label, montant, nb }) {
  return (
    <div className="card p-4 md:p-5">
      <p className="label mb-1">{label}</p>
      <p className="text-lg md:text-xl font-display font-semibold">{formatFCFA(montant)}</p>
      <p className="text-xs text-ink-400 mt-0.5">{nb} ticket(s)</p>
    </div>
  )
}
