import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutGrid, Package, ShoppingCart, Receipt, Fish, Users, LogOut,
  Tags, Truck, Contact, FileBarChart, Building2, Wallet,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext'
import NotificationBell from './NotificationBell'

const LIENS_PAR_ROLE = {
  employeur: [
    { to: '/', label: 'Tableau de bord', icon: LayoutGrid, fin: true },
    { to: '/stock', label: 'Stock', icon: Package },
    { to: '/categories', label: 'Catégories', icon: Tags },
    { to: '/fournisseurs', label: 'Fournisseurs', icon: Truck },
    { to: '/clients', label: 'Clients', icon: Contact },
    { to: '/caisse', label: 'Caisse', icon: ShoppingCart },
    { to: '/ventes', label: 'Ventes', icon: Receipt },
    { to: '/rapports', label: 'Rapports', icon: FileBarChart },
    { to: '/equipe', label: 'Équipe', icon: Users },
    { to: '/entreprise', label: 'Mon entreprise', icon: Building2 },
  ],
  gestionnaire_stock: [
    { to: '/stock', label: 'Stock', icon: Package, fin: true },
    { to: '/categories', label: 'Catégories', icon: Tags },
    { to: '/fournisseurs', label: 'Fournisseurs', icon: Truck },
  ],
  caissier: [{ to: '/caisse', label: 'Caisse', icon: ShoppingCart, fin: true }],
  admin_plateforme: [{ to: '/entreprises', label: 'Entreprises', icon: Building2, fin: true }],
}

export default function Layout() {
  const { profil, deconnexion } = useAuth()
  if (!profil) return null

  const liens = LIENS_PAR_ROLE[profil.role] || []

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-sable-50">
      <aside className="md:w-60 md:min-h-screen md:border-r border-ink-100 bg-ink-700 md:flex md:flex-col">
        <div className="hidden md:flex items-center justify-between gap-2 px-6 py-6">
          <div className="flex items-center gap-2">
            <Fish className="text-sable-400" size={22} strokeWidth={2.2} />
            <span className="font-display text-lg text-sable-50 tracking-tight">Comptoir</span>
          </div>
          <NotificationBell />
        </div>

        <nav className="flex md:flex-col justify-around md:justify-start md:gap-1 md:px-3 md:py-2 fixed md:static bottom-0 left-0 right-0 bg-ink-700 md:bg-transparent border-t md:border-t-0 border-ink-600 z-10 md:flex-1 overflow-x-auto md:overflow-visible">
          {liens.map(({ to, label, icon: Icon, fin }) => (
            <NavLink
              key={to}
              to={to}
              end={fin}
              className={({ isActive }) =>
                `flex md:flex-row flex-col items-center gap-1 md:gap-3 px-3 py-2.5 md:rounded-xl text-xs md:text-sm font-medium transition-colors shrink-0 ${
                  isActive ? 'text-sable-50 md:bg-ink-600' : 'text-ink-300 hover:text-sable-100'
                }`
              }
            >
              <Icon size={19} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:block px-3 py-4 border-t border-ink-600">
          <p className="px-3 text-xs text-ink-300 truncate">
            {profil.nom} {profil.prenom || ''}
          </p>
          <p className="px-3 text-[11px] text-ink-500 mb-2 capitalize">{profil.role.replace('_', ' ')}</p>
          <button
            onClick={deconnexion}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-ink-300 hover:text-sable-100 hover:bg-ink-600 w-full"
          >
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>

      <main className="flex-1 px-4 py-6 md:px-10 md:py-8 pb-24 md:pb-8 max-w-6xl w-full mx-auto">
        <div className="md:hidden flex justify-end items-center gap-2 mb-4">
          <NotificationBell />
          <button onClick={deconnexion} className="text-xs text-ink-400 flex items-center gap-1">
            <LogOut size={14} /> Déconnexion
          </button>
        </div>
        <Outlet />
      </main>
    </div>
  )
}
