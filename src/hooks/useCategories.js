import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useCategories() {
  const { profil } = useAuth()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('categories').select('*, produits(id, quantite, prix_achat)').order('nom')
    setCategories(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const ajouter = async (nom, description) => {
    const { error } = await supabase.from('categories').insert({ nom, description, entreprise_id: profil.entreprise_id })
    if (error) throw error
    charger()
  }

  const modifier = async (id, changements) => {
    const { error } = await supabase.from('categories').update(changements).eq('id', id)
    if (error) throw error
    charger()
  }

  const supprimer = async (id) => {
    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (error) throw error
    charger()
  }

  return { categories, loading, ajouter, modifier, supprimer }
}
