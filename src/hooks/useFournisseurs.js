import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useFournisseurs() {
  const { profil } = useAuth()
  const [fournisseurs, setFournisseurs] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('fournisseurs').select('*').order('nom')
    setFournisseurs(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const ajouter = async (infos) => {
    const { error } = await supabase.from('fournisseurs').insert({ ...infos, entreprise_id: profil.entreprise_id })
    if (error) throw error
    charger()
  }

  const modifier = async (id, changements) => {
    const { error } = await supabase.from('fournisseurs').update(changements).eq('id', id)
    if (error) throw error
    charger()
  }

  const supprimer = async (id) => {
    const { error } = await supabase.from('fournisseurs').delete().eq('id', id)
    if (error) throw error
    charger()
  }

  return { fournisseurs, loading, ajouter, modifier, supprimer }
}
