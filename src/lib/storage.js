import { supabase } from './supabase'

/**
 * Upload un fichier image dans le bucket public "photos" et retourne son URL publique.
 * dossier: 'profils' | 'produits' | 'entreprises'
 */
export async function televerserPhoto(fichier, dossier) {
  if (!fichier) return null
  const extension = fichier.name.split('.').pop()
  const chemin = `${dossier}/${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage.from('photos').upload(chemin, fichier, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw error

  const { data } = supabase.storage.from('photos').getPublicUrl(chemin)
  return data.publicUrl
}
