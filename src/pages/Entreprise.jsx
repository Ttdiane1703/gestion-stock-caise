import { useState } from 'react'
import { Copy, Save, Pencil, X, Building2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { televerserPhoto } from '../lib/storage'

const CHAMPS = [
  { cle: 'nom', label: "Nom de l'entreprise" },
  { cle: 'nom_boutique', label: 'Nom de la boutique' },
  { cle: 'secteur', label: "Secteur d'activité" },
  { cle: 'adresse', label: 'Adresse' },
  { cle: 'telephone', label: 'Téléphone' },
  { cle: 'email', label: 'Email professionnel' },
]

export default function Entreprise() {
  const { entreprise, rafraichirProfil } = useAuth()
  const [edition, setEdition] = useState(false)
  const [brouillon, setBrouillon] = useState(entreprise || {})
  const [fichierLogo, setFichierLogo] = useState(null)
  const [enregistrement, setEnregistrement] = useState(false)

  if (!entreprise) return <p className="text-ink-400 text-sm">Chargement…</p>

  const copierCode = () => {
    navigator.clipboard.writeText(entreprise.code_invitation)
    alert(`Code copié : ${entreprise.code_invitation}`)
  }

  const commencerEdition = () => {
    setBrouillon(entreprise)
    setEdition(true)
  }

  const enregistrer = async () => {
    setEnregistrement(true)
    let logoUrl = brouillon.logo_url || null
    if (fichierLogo) logoUrl = await televerserPhoto(fichierLogo, 'entreprises')
    await supabase
      .from('entreprises')
      .update({
        nom: brouillon.nom,
        nom_boutique: brouillon.nom_boutique,
        secteur: brouillon.secteur,
        adresse: brouillon.adresse,
        telephone: brouillon.telephone,
        email: brouillon.email,
        logo_url: logoUrl,
      })
      .eq('id', entreprise.id)
    setEnregistrement(false)
    setEdition(false)
    await rafraichirProfil()
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="label mb-1">Paramètres</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Mon entreprise</h1>
        </div>
        {!edition ? (
          <button onClick={commencerEdition} className="btn-ghost">
            <Pencil size={16} /> Modifier
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setEdition(false)} className="btn-ghost">
              <X size={16} /> Annuler
            </button>
            <button onClick={enregistrer} disabled={enregistrement} className="btn-primary">
              <Save size={16} /> {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        )}
      </header>

      <div className="card p-5 md:p-6">
        <div className="flex items-center gap-4 mb-5">
          {entreprise.logo_url ? (
            <img src={entreprise.logo_url} alt="" className="w-16 h-16 rounded-xl object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-sable-100 flex items-center justify-center">
              <Building2 size={26} className="text-sable-500" />
            </div>
          )}
          {edition && (
            <label className="block space-y-1.5">
              <span className="label">Changer le logo</span>
              <input type="file" accept="image/*" className="input" onChange={(e) => setFichierLogo(e.target.files[0])} />
            </label>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {CHAMPS.map(({ cle, label }) => (
            <div key={cle}>
              <span className="label">{label}</span>
              {edition ? (
                <input
                  className="input mt-1"
                  value={brouillon[cle] || ''}
                  onChange={(e) => setBrouillon({ ...brouillon, [cle]: e.target.value })}
                />
              ) : (
                <p className="text-sm text-ink-700 mt-1">{entreprise[cle] || <span className="text-ink-300">—</span>}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5 flex items-center justify-between gap-3">
        <div>
          <p className="label mb-1">Code d'invitation employé</p>
          <p className="font-mono text-2xl font-semibold">{entreprise.code_invitation}</p>
          <p className="text-xs text-ink-400 mt-1">Donne ce code à tes employés pour qu'ils rejoignent ton entreprise à l'inscription.</p>
        </div>
        <button onClick={copierCode} className="btn-ghost shrink-0">
          <Copy size={15} /> Copier
        </button>
      </div>
    </div>
  )
}
