import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useCaisse() {
  const { profil } = useAuth()
  const [mouvements, setMouvements] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = useCallback(async () => {
    setLoading(true)
    const aujourdHuiDebut = new Date()
    aujourdHuiDebut.setHours(0, 0, 0, 0)
    const { data } = await supabase
      .from('caisse_mouvements')
      .select('*, profils(nom, prenom)')
      .gte('created_at', aujourdHuiDebut.toISOString())
      .order('created_at', { ascending: true })
    setMouvements(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const enregistrerMouvement = async (type, montant, notes) => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const { error } = await supabase.from('caisse_mouvements').insert({
      entreprise_id: profil.entreprise_id,
      type,
      montant: Number(montant) || 0,
      notes: notes || null,
      cree_par: user?.id ?? null,
    })
    if (error) throw error
    await charger()
  }

  const sessionOuverte = mouvements.length > 0 && mouvements[mouvements.length - 1].type !== 'fermeture'
  const soldeEstime = mouvements.reduce((acc, m) => {
    if (m.type === 'ouverture' || m.type === 'depot') return acc + Number(m.montant)
    if (m.type === 'retrait' || m.type === 'fermeture') return acc - Number(m.montant)
    return acc
  }, 0)

  return { mouvements, loading, enregistrerMouvement, sessionOuverte, soldeEstime, recharger: charger }
}
