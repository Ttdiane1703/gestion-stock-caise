import { useState } from 'react'
import { Plus, Pencil, Trash2, X, PackagePlus, PackageMinus, AlertTriangle } from 'lucide-react'
import { useProduits } from '../hooks/useProduits'
import { useCategories } from '../hooks/useCategories'
import { useFournisseurs } from '../hooks/useFournisseurs'
import { formatFCFA } from '../lib/format'
import { televerserPhoto } from '../lib/storage'

const PRODUIT_VIDE = {
  nom: '', description: '', code_barres: '', categorie_id: '', fournisseur_id: '',
  prix_achat: '', prix_vente: '', tva: 0, quantite: '', seuil_alerte: 5, unite: 'unité',
  date_fabrication: '', date_expiration: '', photo_url: '',
}

export default function Stock() {
  const { produits, loading, ajouterProduit, modifierProduit, supprimerProduit, ajusterStock } = useProduits()
  const { categories } = useCategories()
  const { fournisseurs } = useFournisseurs()
  const [modalOuvert, setModalOuvert] = useState(false)
  const [produitEnEdition, setProduitEnEdition] = useState(null)
  const [recherche, setRecherche] = useState('')
  const [fichierPhoto, setFichierPhoto] = useState(null)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)

  const produitsFiltres = produits.filter((p) => p.nom.toLowerCase().includes(recherche.toLowerCase()))

  const ouvrirAjout = () => {
    setProduitEnEdition({ ...PRODUIT_VIDE })
    setFichierPhoto(null)
    setModalOuvert(true)
  }
  const ouvrirEdition = (produit) => {
    setProduitEnEdition({ ...produit })
    setFichierPhoto(null)
    setModalOuvert(true)
  }

  const enregistrer = async (e) => {
    e.preventDefault()
    setEnregistrementEnCours(true)
    try {
      let photoUrl = produitEnEdition.photo_url || null
      if (fichierPhoto) photoUrl = await televerserPhoto(fichierPhoto, 'produits')

      const payload = {
        nom: produitEnEdition.nom.trim(),
        description: produitEnEdition.description?.trim() || null,
        code_barres: produitEnEdition.code_barres?.trim() || null,
        categorie_id: produitEnEdition.categorie_id || null,
        fournisseur_id: produitEnEdition.fournisseur_id || null,
        prix_achat: Number(produitEnEdition.prix_achat) || 0,
        prix_vente: Number(produitEnEdition.prix_vente) || 0,
        tva: Number(produitEnEdition.tva) || 0,
        quantite: Number(produitEnEdition.quantite) || 0,
        seuil_alerte: Number(produitEnEdition.seuil_alerte) || 0,
        unite: produitEnEdition.unite || 'unité',
        date_fabrication: produitEnEdition.date_fabrication || null,
        date_expiration: produitEnEdition.date_expiration || null,
        photo_url: photoUrl,
      }
      if (produitEnEdition.id) await modifierProduit(produitEnEdition.id, payload)
      else await ajouterProduit(payload)
      setModalOuvert(false)
    } catch (err) {
      alert('Erreur : ' + err.message)
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  const gererSuppression = async (produit) => {
    if (confirm(`Supprimer "${produit.nom}" ?`)) {
      try {
        await supprimerProduit(produit.id)
      } catch (err) {
        alert('Erreur : ' + err.message)
      }
    }
  }

  const ajustementRapide = async (produit, delta) => {
    try {
      await ajusterStock(produit.id, delta, delta > 0 ? 'Réapprovisionnement' : 'Retrait manuel')
    } catch (err) {
      alert('Erreur : ' + err.message)
    }
  }

  const expireBientot = (date) => {
    if (!date) return false
    const jours = (new Date(date) - new Date()) / (1000 * 60 * 60 * 24)
    return jours < 30
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="label mb-1">Inventaire</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Stock</h1>
        </div>
        <button onClick={ouvrirAjout} className="btn-primary">
          <Plus size={17} /> <span className="hidden sm:inline">Nouveau produit</span>
        </button>
      </header>

      <input className="input max-w-sm" placeholder="Rechercher un produit…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink-400 text-sm">Chargement…</p>
        ) : produitsFiltres.length === 0 ? (
          <p className="p-8 text-center text-ink-400 text-sm">Aucun produit trouvé.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-left">
                  <th className="px-4 py-3 label font-semibold">Produit</th>
                  <th className="px-4 py-3 label font-semibold">Prix vente</th>
                  <th className="px-4 py-3 label font-semibold">Stock</th>
                  <th className="px-4 py-3 label font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {produitsFiltres.map((p) => {
                  const enAlerte = p.quantite <= p.seuil_alerte
                  return (
                    <tr key={p.id} className="border-b border-ink-50 last:border-0 hover:bg-sable-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {p.photo_url && <img src={p.photo_url} alt="" className="w-8 h-8 rounded-lg object-cover" />}
                          <div>
                            <p className="font-medium text-ink-800">{p.nom}</p>
                            <p className="text-xs text-ink-400 font-mono">{p.code_barres || p.categories?.nom || ''}</p>
                            {expireBientot(p.date_expiration) && (
                              <p className="text-xs text-rouille-600 flex items-center gap-1 mt-0.5">
                                <AlertTriangle size={11} /> Expire le {new Date(p.date_expiration).toLocaleDateString('fr-FR')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono">{formatFCFA(p.prix_vente)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold ${enAlerte ? 'bg-rouille-500/10 text-rouille-600' : 'bg-sauge-500/10 text-sauge-600'}`}>
                          {p.quantite} {p.unite}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button title="Ajouter 1" onClick={() => ajustementRapide(p, 1)} className="p-2 rounded-lg text-sauge-600 hover:bg-sauge-500/10"><PackagePlus size={16} /></button>
                          <button title="Retirer 1" onClick={() => ajustementRapide(p, -1)} className="p-2 rounded-lg text-rouille-600 hover:bg-rouille-500/10"><PackageMinus size={16} /></button>
                          <button title="Modifier" onClick={() => ouvrirEdition(p)} className="p-2 rounded-lg text-ink-500 hover:bg-ink-100"><Pencil size={16} /></button>
                          <button title="Supprimer" onClick={() => gererSuppression(p)} className="p-2 rounded-lg text-ink-400 hover:bg-rouille-500/10 hover:text-rouille-600"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOuvert && (
        <div className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <form onSubmit={enregistrer} className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{produitEnEdition.id ? 'Modifier le produit' : 'Nouveau produit'}</h2>
              <button type="button" onClick={() => setModalOuvert(false)} className="p-1.5 rounded-lg hover:bg-ink-100"><X size={18} /></button>
            </div>

            <Champ label="Nom du produit">
              <input required className="input" value={produitEnEdition.nom} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, nom: e.target.value })} />
            </Champ>
            <Champ label="Description (optionnel)">
              <input className="input" value={produitEnEdition.description || ''} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, description: e.target.value })} />
            </Champ>
            <Champ label="Photo du produit (optionnel)">
              <input type="file" accept="image/*" className="input" onChange={(e) => setFichierPhoto(e.target.files[0])} />
            </Champ>

            <div className="grid grid-cols-2 gap-3">
              <Champ label="Code-barres">
                <input className="input" value={produitEnEdition.code_barres || ''} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, code_barres: e.target.value })} />
              </Champ>
              <Champ label="Catégorie">
                <select className="input" value={produitEnEdition.categorie_id || ''} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, categorie_id: e.target.value })}>
                  <option value="">—</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </Champ>
            </div>

            <Champ label="Fournisseur">
              <select className="input" value={produitEnEdition.fournisseur_id || ''} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, fournisseur_id: e.target.value })}>
                <option value="">—</option>
                {fournisseurs.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </Champ>

            <div className="grid grid-cols-3 gap-3">
              <Champ label="Prix d'achat">
                <input type="number" min="0" className="input" value={produitEnEdition.prix_achat} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, prix_achat: e.target.value })} />
              </Champ>
              <Champ label="Prix de vente">
                <input required type="number" min="0" className="input" value={produitEnEdition.prix_vente} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, prix_vente: e.target.value })} />
              </Champ>
              <Champ label="TVA %">
                <input type="number" min="0" className="input" value={produitEnEdition.tva} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, tva: e.target.value })} />
              </Champ>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Champ label="Quantité">
                <input type="number" className="input" value={produitEnEdition.quantite} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, quantite: e.target.value })} />
              </Champ>
              <Champ label="Seuil alerte">
                <input type="number" className="input" value={produitEnEdition.seuil_alerte} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, seuil_alerte: e.target.value })} />
              </Champ>
              <Champ label="Unité">
                <input className="input" value={produitEnEdition.unite} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, unite: e.target.value })} />
              </Champ>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Champ label="Date de fabrication">
                <input type="date" className="input" value={produitEnEdition.date_fabrication || ''} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, date_fabrication: e.target.value })} />
              </Champ>
              <Champ label="Date d'expiration">
                <input type="date" className="input" value={produitEnEdition.date_expiration || ''} onChange={(e) => setProduitEnEdition({ ...produitEnEdition, date_expiration: e.target.value })} />
              </Champ>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setModalOuvert(false)} className="btn-ghost flex-1">Annuler</button>
              <button type="submit" disabled={enregistrementEnCours} className="btn-primary flex-1">
                {enregistrementEnCours ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}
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
