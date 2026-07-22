import { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { AlertTriangle, TrendingUp, Package, Wallet } from 'lucide-react'
import { useProduits } from '../hooks/useProduits'
import { useVentes } from '../hooks/useVentes'
import { formatFCFA } from '../lib/format'

export default function Dashboard() {
  const { produits, loading: loadingProduits } = useProduits()
  const { ventes, loading: loadingVentes } = useVentes()

  const stats = useMemo(() => {
    const valeurStock = produits.reduce((acc, p) => acc + p.quantite * p.prix_achat, 0)
    const enAlerte = produits.filter((p) => p.quantite <= p.seuil_alerte)
    const aujourdHui = new Date().toDateString()
    const ventesDuJour = ventes.filter((v) => new Date(v.created_at).toDateString() === aujourdHui)
    const caDuJour = ventesDuJour.reduce((acc, v) => acc + Number(v.total), 0)
    return { valeurStock, enAlerte, caDuJour, nbVentesDuJour: ventesDuJour.length }
  }, [produits, ventes])

  const donneesGraphique = useMemo(() => {
    const jours = {}
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const cle = d.toLocaleDateString('fr-FR', { weekday: 'short' })
      jours[cle] = { jour: cle, total: 0 }
    }
    ventes.forEach((v) => {
      const cle = new Date(v.created_at).toLocaleDateString('fr-FR', { weekday: 'short' })
      if (jours[cle]) jours[cle].total += Number(v.total)
    })
    return Object.values(jours)
  }, [ventes])

  const loading = loadingProduits || loadingVentes

  return (
    <div className="space-y-8">
      <header>
        <p className="label mb-1">Aperçu</p>
        <h1 className="text-2xl md:text-3xl font-semibold">Tableau de bord</h1>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <CarteStat
          icon={Wallet}
          label="Ventes du jour"
          valeur={formatFCFA(stats.caDuJour)}
          sousTexte={`${stats.nbVentesDuJour} ticket(s)`}
          accent="sauge"
        />
        <CarteStat
          icon={Package}
          label="Valeur du stock"
          valeur={formatFCFA(stats.valeurStock)}
          sousTexte={`${produits.length} produit(s)`}
          accent="sable"
        />
        <CarteStat
          icon={AlertTriangle}
          label="Alertes stock bas"
          valeur={stats.enAlerte.length}
          sousTexte="sous le seuil"
          accent="rouille"
        />
        <CarteStat
          icon={TrendingUp}
          label="Ticket moyen"
          valeur={formatFCFA(stats.nbVentesDuJour ? stats.caDuJour / stats.nbVentesDuJour : 0)}
          sousTexte="aujourd'hui"
          accent="ink"
        />
      </div>

      <div className="card p-5 md:p-6">
        <h2 className="text-base font-semibold mb-4">Chiffre d'affaires — 7 derniers jours</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={donneesGraphique}>
              <defs>
                <linearGradient id="couleurCA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c8973c" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#c8973c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e9e8" vertical={false} />
              <XAxis dataKey="jour" tick={{ fontSize: 12, fill: '#5f7676' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#5f7676' }} axisLine={false} tickLine={false} width={40} />
              <Tooltip formatter={(v) => formatFCFA(v)} contentStyle={{ borderRadius: 12, border: '1px solid #dfe4e4' }} />
              <Area type="monotone" dataKey="total" stroke="#c8973c" strokeWidth={2.5} fill="url(#couleurCA)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {stats.enAlerte.length > 0 && (
        <div className="card p-5 md:p-6 border-rouille-500/30">
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle size={18} className="text-rouille-500" />
            Produits à réapprovisionner
          </h2>
          <ul className="divide-y divide-ink-100">
            {stats.enAlerte.map((p) => (
              <li key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium">{p.nom}</span>
                <span className="text-rouille-600 font-mono">
                  {p.quantite} {p.unite} restant(s)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && produits.length === 0 && (
        <div className="card p-8 text-center text-ink-400">
          Aucun produit pour l'instant. Rends-toi sur la page <strong>Stock</strong> pour en ajouter.
        </div>
      )}
    </div>
  )
}

function CarteStat({ icon: Icon, label, valeur, sousTexte, accent }) {
  const couleurs = {
    sauge: 'bg-sauge-500/10 text-sauge-600',
    sable: 'bg-sable-500/15 text-sable-600',
    rouille: 'bg-rouille-500/10 text-rouille-600',
    ink: 'bg-ink-500/10 text-ink-600',
  }
  return (
    <div className="card p-4 md:p-5">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${couleurs[accent]}`}>
        <Icon size={18} strokeWidth={2.2} />
      </div>
      <p className="label mb-1">{label}</p>
      <p className="text-xl md:text-2xl font-display font-semibold text-ink-800">{valeur}</p>
      <p className="text-xs text-ink-400 mt-0.5">{sousTexte}</p>
    </div>
  )
}
