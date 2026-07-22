import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export default function NotificationBell() {
  const { profil } = useAuth()
  const [enAttente, setEnAttente] = useState(0)
  const [stockFaible, setStockFaible] = useState(0)

  useEffect(() => {
    if (!profil || profil.role !== 'employeur') return

    const charger = async () => {
      const { count: c1 } = await supabase
        .from('profils')
        .select('id', { count: 'exact', head: true })
        .eq('entreprise_id', profil.entreprise_id)
        .eq('statut', 'en_attente')

      const { data: produits } = await supabase
        .from('produits')
        .select('quantite, seuil_alerte')
        .eq('entreprise_id', profil.entreprise_id)

      setEnAttente(c1 || 0)
      setStockFaible((produits || []).filter((p) => p.quantite <= p.seuil_alerte).length)
    }
    charger()

    const channel = supabase
      .channel('notifications-employeur')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profils' }, charger)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'produits' }, charger)
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [profil])

  if (!profil || profil.role !== 'employeur') return null
  const total = enAttente + stockFaible
  if (total === 0) {
    return (
      <Link to="/equipe" className="relative p-2 rounded-xl text-ink-300 hover:text-sable-100 hover:bg-ink-600">
        <Bell size={18} />
      </Link>
    )
  }

  return (
    <Link to={enAttente > 0 ? '/equipe' : '/stock'} className="relative p-2 rounded-xl text-sable-200 hover:bg-ink-600">
      <Bell size={18} />
      <span className="absolute -top-0.5 -right-0.5 bg-rouille-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
        {total > 9 ? '9+' : total}
      </span>
    </Link>
  )
}
