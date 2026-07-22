import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = pas encore chargé
  const [profil, setProfil] = useState(null)
  const [entreprise, setEntreprise] = useState(null)
  const [loading, setLoading] = useState(true)

  const chargerProfil = async (userId) => {
    if (!userId) {
      setProfil(null)
      setEntreprise(null)
      return
    }
    const { data } = await supabase.from('profils').select('*').eq('id', userId).single()
    setProfil(data ?? null)

    if (data?.entreprise_id) {
      const { data: ent } = await supabase.from('entreprises').select('*').eq('id', data.entreprise_id).single()
      setEntreprise(ent ?? null)
    } else {
      setEntreprise(null)
    }
  }

  const rafraichirProfil = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    await chargerProfil(user?.id)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      await chargerProfil(session?.user?.id)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session)
      await chargerProfil(session?.user?.id)
      setLoading(false)
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  const connexion = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  /**
   * Inscription d'un employeur : crée automatiquement son entreprise (trigger SQL).
   */
  const inscriptionEmployeur = async (email, password, infos) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          type_inscription: 'employeur',
          nom: infos.nom,
          prenom: infos.prenom,
          telephone: infos.telephone,
          nom_entreprise: infos.nomEntreprise,
          nom_boutique: infos.nomBoutique,
          secteur: infos.secteur,
          adresse_entreprise: infos.adresseEntreprise,
          telephone_entreprise: infos.telephoneEntreprise,
        },
      },
    })
    if (error) throw error
  }

  /**
   * Inscription d'un employé : rejoint une entreprise existante via un code d'invitation.
   */
  const inscriptionEmploye = async (email, password, infos) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          type_inscription: 'employe',
          nom: infos.nom,
          prenom: infos.prenom,
          telephone: infos.telephone,
          code_invitation: infos.codeInvitation,
        },
      },
    })
    if (error) throw error
  }

  const deconnexion = async () => {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profil,
        entreprise,
        loading,
        connexion,
        inscriptionEmployeur,
        inscriptionEmploye,
        deconnexion,
        rafraichirProfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
