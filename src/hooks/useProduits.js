import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useProduits() {
  const { profil } = useAuth()
  const [produits, setProduits] = useState([])
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState(null)

  const charger = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('produits')
      .select('*, categories(nom), fournisseurs(nom)')
      .order('nom', { ascending: true })

    if (error) setErreur(error.message)
    else setProduits(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    charger()
    const channel = supabase
      .channel('produits-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'produits' }, () => charger())
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [charger])

  const ajouterProduit = async (produit) => {
    const { error } = await supabase.from('produits').insert({ ...produit, entreprise_id: profil.entreprise_id })
    if (error) throw error
  }

  const modifierProduit = async (id, changements) => {
    const { error } = await supabase
      .from('produits')
      .update({ ...changements, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  }

  const supprimerProduit = async (id) => {
    const { error } = await supabase.from('produits').delete().eq('id', id)
    if (error) throw error
  }

  const ajusterStock = async (id, quantiteDelta, motif) => {
    const produit = produits.find((p) => p.id === id)
    if (!produit) return
    const nouvelleQuantite = produit.quantite + quantiteDelta

    const { error: err1 } = await supabase
      .from('produits')
      .update({ quantite: nouvelleQuantite, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (err1) throw err1

    const { error: err2 } = await supabase.from('mouvements_stock').insert({
      entreprise_id: profil.entreprise_id,
      produit_id: id,
      type: quantiteDelta >= 0 ? 'entree' : 'sortie',
      quantite: quantiteDelta,
      motif: motif || null,
    })
    if (err2) throw err2
  }

  return { produits, loading, erreur, recharger: charger, ajouterProduit, modifierProduit, supprimerProduit, ajusterStock }
}
