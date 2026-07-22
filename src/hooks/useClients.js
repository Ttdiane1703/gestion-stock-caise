import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useClients() {
  const { profil } = useAuth()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('clients').select('*').order('nom')
    setClients(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const ajouter = async (infos) => {
    const { data, error } = await supabase
      .from('clients')
      .insert({ ...infos, entreprise_id: profil.entreprise_id })
      .select()
      .single()
    if (error) throw error
    await charger()
    return data
  }

  const modifier = async (id, changements) => {
    const { error } = await supabase.from('clients').update(changements).eq('id', id)
    if (error) throw error
    charger()
  }

  const supprimer = async (id) => {
    const { error } = await supabase.from('clients').delete().eq('id', id)
    if (error) throw error
    charger()
  }

  return { clients, loading, ajouter, modifier, supprimer }
}
