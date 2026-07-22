import { useEffect, useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Download, FileSpreadsheet } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { formatFCFA } from '../lib/format'
import { telechargerRapportPDF } from '../lib/pdf'
import { exporterExcel } from '../lib/excel'

const PERIODES = [
  { id: 'jour', label: "Aujourd'hui", jours: 1 },
  { id: 'semaine', label: '7 derniers jours', jours: 7 },
  { id: 'mois', label: '30 derniers jours', jours: 30 },
  { id: 'annee', label: '365 derniers jours', jours: 365 },
]

export default function Rapports() {
  const { entreprise } = useAuth()
  const [periode, setPeriode] = useState('semaine')
  const [ventes, setVentes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const p = PERIODES.find((x) => x.id === periode)
    const depuis = new Date()
    depuis.setDate(depuis.getDate() - p.jours)
    depuis.setHours(0, 0, 0, 0)

    setLoading(true)
    supabase
      .from('ventes')
      .select('*, profils(nom, prenom)')
      .gte('created_at', depuis.toISOString())
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        setVentes(data ?? [])
        setLoading(false)
      })
  }, [periode])

  const total = ventes.reduce((acc, v) => acc + Number(v.total), 0)
  const nbTickets = ventes.length
  const ticketMoyen = nbTickets ? total / nbTickets : 0

  const donneesGraphique = useMemo(() => {
    const parJour = {}
    ventes.forEach((v) => {
      const cle = new Date(v.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
      parJour[cle] = (parJour[cle] || 0) + Number(v.total)
    })
    return Object.entries(parJour).map(([jour, total]) => ({ jour, total }))
  }, [ventes])

  const meilleursVendeurs = useMemo(() => {
    const parVendeur = {}
    ventes.forEach((v) => {
      const nom = v.profils ? `${v.profils.nom} ${v.profils.prenom || ''}`.trim() : 'Inconnu'
      parVendeur[nom] = (parVendeur[nom] || 0) + Number(v.total)
    })
    return Object.entries(parVendeur).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [ventes])

  const titrePeriode = PERIODES.find((p) => p.id === periode).label

  const exporterPDF = () => {
    telechargerRapportPDF({
      titre: `Rapport des ventes — ${titrePeriode}`,
      colonnes: ['Ticket', 'Date', 'Vendeur', 'Paiement', 'Total'],
      lignes: ventes.map((v) => [
        v.numero_ticket,
        new Date(v.created_at).toLocaleDateString('fr-FR'),
        v.profils ? `${v.profils.nom} ${v.profils.prenom || ''}` : '—',
        v.mode_paiement,
        formatFCFA(v.total),
      ]),
      total,
      entreprise,
    })
  }

  const exporterExcelHandler = () => {
    exporterExcel(
      ventes.map((v) => ({
        Ticket: v.numero_ticket,
        Date: new Date(v.created_at).toLocaleDateString('fr-FR'),
        Vendeur: v.profils ? `${v.profils.nom} ${v.profils.prenom || ''}` : '—',
        Paiement: v.mode_paiement,
        Remise: v.remise,
        Total: v.total,
      })),
      `rapport-ventes-${periode}.xlsx`,
      'Ventes'
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="label mb-1">Analyse</p>
          <h1 className="text-2xl md:text-3xl font-semibold">Rapports</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={exporterPDF} className="btn-ghost text-sm"><Download size={15} /> PDF</button>
          <button onClick={exporterExcelHandler} className="btn-ghost text-sm"><FileSpreadsheet size={15} /> Excel</button>
        </div>
      </header>

      <div className="flex gap-2 flex-wrap">
        {PERIODES.map((p) => (
          <button key={p.id} onClick={() => setPeriode(p.id)} className={`text-xs font-semibold rounded-lg px-3 py-2 border transition-colors ${periode === p.id ? 'bg-ink-700 text-sable-50 border-ink-700' : 'border-ink-200 text-ink-500 hover:border-ink-400'}`}>
            {p.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-ink-400 text-sm">Chargement…</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 md:gap-4">
            <div className="card p-4 md:p-5">
              <p className="label mb-1">Chiffre d'affaires</p>
              <p className="text-xl md:text-2xl font-display font-semibold">{formatFCFA(total)}</p>
            </div>
            <div className="card p-4 md:p-5">
              <p className="label mb-1">Tickets</p>
              <p className="text-xl md:text-2xl font-display font-semibold">{nbTickets}</p>
            </div>
            <div className="card p-4 md:p-5">
              <p className="label mb-1">Ticket moyen</p>
              <p className="text-xl md:text-2xl font-display font-semibold">{formatFCFA(ticketMoyen)}</p>
            </div>
          </div>

          <div className="card p-5 md:p-6">
            <h2 className="text-base font-semibold mb-4">Ventes par jour</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={donneesGraphique}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e9e8" vertical={false} />
                  <XAxis dataKey="jour" tick={{ fontSize: 11, fill: '#5f7676' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5f7676' }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip formatter={(v) => formatFCFA(v)} contentStyle={{ borderRadius: 12, border: '1px solid #dfe4e4' }} />
                  <Bar dataKey="total" fill="#c8973c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {meilleursVendeurs.length > 0 && (
            <div className="card p-5 md:p-6">
              <h2 className="text-base font-semibold mb-3">Meilleurs vendeurs</h2>
              <ul className="divide-y divide-ink-100">
                {meilleursVendeurs.map(([nom, montant]) => (
                  <li key={nom} className="py-2.5 flex justify-between text-sm">
                    <span className="font-medium">{nom}</span>
                    <span className="font-mono text-ink-600">{formatFCFA(montant)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
