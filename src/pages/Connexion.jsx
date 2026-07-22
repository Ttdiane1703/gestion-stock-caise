import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Fish } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'

export default function Connexion() {
  const { session, connexion, inscriptionEmployeur, inscriptionEmploye } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('connexion') // 'connexion' | 'inscription_employeur' | 'inscription_employe'
  const [champs, setChamps] = useState({})
  const [erreur, setErreur] = useState('')
  const [messageInscription, setMessageInscription] = useState('')
  const [chargement, setChargement] = useState(false)

  useEffect(() => {
    if (session) navigate('/', { replace: true })
  }, [session, navigate])

  const maj = (cle) => (e) => setChamps({ ...champs, [cle]: e.target.value })

  const soumettre = async (e) => {
    e.preventDefault()
    setErreur('')
    setChargement(true)
    try {
      if (mode === 'connexion') {
        await connexion(champs.email, champs.motDePasse)
      } else if (mode === 'inscription_employeur') {
        await inscriptionEmployeur(champs.email, champs.motDePasse, {
          nom: champs.nom,
          prenom: champs.prenom,
          telephone: champs.telephone,
          nomEntreprise: champs.nomEntreprise,
          nomBoutique: champs.nomBoutique,
          secteur: champs.secteur,
          adresseEntreprise: champs.adresseEntreprise,
          telephoneEntreprise: champs.telephoneEntreprise,
        })
        setMessageInscription(
          'Ton entreprise a été créée. Tu peux te connecter directement — retrouve ton code invitation employé depuis "Mon entreprise" une fois connecté.'
        )
        setMode('connexion')
      } else if (mode === 'inscription_employe') {
        await inscriptionEmploye(champs.email, champs.motDePasse, {
          nom: champs.nom,
          prenom: champs.prenom,
          telephone: champs.telephone,
          codeInvitation: champs.codeInvitation,
        })
        setMessageInscription(
          "Compte créé. Vérifie ta boîte mail pour confirmer ton adresse, puis attends la validation de ton employeur."
        )
        setMode('connexion')
      }
    } catch (err) {
      setErreur(traduireErreur(err.message))
    } finally {
      setChargement(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink-700 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <Fish className="text-sable-400" size={26} strokeWidth={2.2} />
          <span className="font-display text-xl text-sable-50 tracking-tight">Comptoir</span>
        </div>

        <div className="card p-6 space-y-5">
          <div>
            <h1 className="text-lg font-semibold">
              {mode === 'connexion' && 'Connexion'}
              {mode === 'inscription_employeur' && 'Créer mon entreprise'}
              {mode === 'inscription_employe' && 'Rejoindre une entreprise'}
            </h1>
            <p className="text-sm text-ink-400 mt-0.5">
              {mode === 'connexion' && 'Accède à ton espace employé ou employeur.'}
              {mode === 'inscription_employeur' && 'Ton compte employeur est actif immédiatement.'}
              {mode === 'inscription_employe' && "Ton employeur t'a donné un code d'invitation à 6 caractères."}
            </p>
          </div>

          {messageInscription && (
            <p className="text-sm bg-sauge-500/10 text-sauge-600 rounded-xl px-3 py-2.5">{messageInscription}</p>
          )}
          {erreur && <p className="text-sm bg-rouille-500/10 text-rouille-600 rounded-xl px-3 py-2.5">{erreur}</p>}

          <form onSubmit={soumettre} className="space-y-4">
            {mode === 'inscription_employeur' && (
              <>
                <Champ label="Ton nom"><input required className="input" onChange={maj('nom')} /></Champ>
                <Champ label="Ton prénom"><input className="input" onChange={maj('prenom')} /></Champ>
                <Champ label="Ton téléphone"><input className="input" onChange={maj('telephone')} /></Champ>
                <div className="border-t border-ink-100 pt-4">
                  <p className="label mb-3">Entreprise</p>
                </div>
                <Champ label="Nom de l'entreprise"><input required className="input" onChange={maj('nomEntreprise')} /></Champ>
                <Champ label="Nom de la boutique"><input className="input" onChange={maj('nomBoutique')} /></Champ>
                <Champ label="Secteur d'activité"><input className="input" onChange={maj('secteur')} /></Champ>
                <Champ label="Adresse"><input className="input" onChange={maj('adresseEntreprise')} /></Champ>
                <Champ label="Téléphone entreprise"><input className="input" onChange={maj('telephoneEntreprise')} /></Champ>
              </>
            )}

            {mode === 'inscription_employe' && (
              <>
                <Champ label="Code entreprise (donné par ton employeur)">
                  <input required className="input uppercase" maxLength={6} onChange={maj('codeInvitation')} />
                </Champ>
                <Champ label="Ton nom"><input required className="input" onChange={maj('nom')} /></Champ>
                <Champ label="Ton prénom"><input className="input" onChange={maj('prenom')} /></Champ>
                <Champ label="Ton téléphone"><input className="input" onChange={maj('telephone')} /></Champ>
              </>
            )}

            <Champ label="Email">
              <input required type="email" className="input" onChange={maj('email')} />
            </Champ>
            <Champ label="Mot de passe">
              <input required type="password" minLength={6} className="input" onChange={maj('motDePasse')} />
            </Champ>

            <button type="submit" disabled={chargement} className="btn-primary w-full">
              {chargement
                ? 'Patiente…'
                : mode === 'connexion'
                ? 'Se connecter'
                : mode === 'inscription_employeur'
                ? 'Créer mon entreprise'
                : 'Rejoindre'}
            </button>
          </form>

          {mode === 'connexion' ? (
            <div className="space-y-2 text-center">
              <button onClick={() => { setMode('inscription_employeur'); setErreur(''); setMessageInscription('') }} className="text-sm text-ink-500 hover:text-ink-700 block w-full">
                Créer mon entreprise (employeur)
              </button>
              <button onClick={() => { setMode('inscription_employe'); setErreur(''); setMessageInscription('') }} className="text-sm text-ink-500 hover:text-ink-700 block w-full">
                Rejoindre une entreprise (employé)
              </button>
            </div>
          ) : (
            <button onClick={() => { setMode('connexion'); setErreur(''); setMessageInscription('') }} className="text-sm text-ink-500 hover:text-ink-700 w-full text-center">
              Déjà un compte ? Se connecter
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Champ({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

function traduireErreur(message) {
  if (message.includes('Invalid login credentials')) return 'Email ou mot de passe incorrect.'
  if (message.includes('User already registered')) return 'Un compte existe déjà avec cet email.'
  if (message.includes('Password should be')) return 'Le mot de passe doit contenir au moins 6 caractères.'
  if (message.includes('Code entreprise invalide')) return "Code entreprise invalide, vérifie-le auprès de ton employeur."
  return message
}
