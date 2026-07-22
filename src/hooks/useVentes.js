import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { genererNumeroTicket } from '../lib/format'

export function useVentesParVendeur(vendeurId) {
  const [ventes, setVentes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!vendeurId) return
    let annule = false
    setLoading(true)
    supabase
      .from('ventes')
      .select('*, ventes_lignes(*)')
      .eq('vendeur_id', vendeurId)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!annule) {
          setVentes(data ?? [])
          setLoading(false)
        }
      })
    return () => {
      annule = true
    }
  }, [vendeurId])

  return { ventes, loading }
}

export function useVentes() {
  const { profil } = useAuth()
  const [ventes, setVentes] = useState([])
  const [loading, setLoading] = useState(true)

  const charger = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('ventes')
      .select('*, ventes_lignes(*), profils(nom, prenom), clients(nom)')
      .order('created_at', { ascending: false })
      .limit(300)

    if (!error) setVentes(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  /**
   * panier: [{ produit_id, nom, prix_vente, quantite }]
   * options: { modePaiement, montantRecu, remise, clientId }
   */
  const enregistrerVente = async (panier, options) => {
    const sousTotal = panier.reduce((acc, l) => acc + l.prix_vente * l.quantite, 0)
    const remise = Number(options.remise) || 0
    const total = Math.max(sousTotal - remise, 0)
    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { data: vente, error: errVente } = await supabase
      .from('ventes')
      .insert({
        entreprise_id: profil.entreprise_id,
        numero_ticket: genererNumeroTicket(),
        vendeur_id: user?.id ?? null,
        client_id: options.clientId || null,
        total,
        remise,
        mode_paiement: options.modePaiement,
        montant_recu: options.montantRecu ?? total,
        monnaie_rendue: options.montantRecu ? Math.max(options.montantRecu - total, 0) : 0,
      })
      .select()
      .single()

    if (errVente) throw errVente

    const lignes = panier.map((l) => ({
      vente_id: vente.id,
      produit_id: l.produit_id,
      nom_produit: l.nom,
      prix_unitaire: l.prix_vente,
      quantite: l.quantite,
      sous_total: l.prix_vente * l.quantite,
    }))

    const { error: errLignes } = await supabase.from('ventes_lignes').insert(lignes)
    if (errLignes) throw errLignes

    await charger()
    return { ...vente, ventes_lignes: lignes }
  }

  return { ventes, loading, enregistrerVente, recharger: charger }
}
