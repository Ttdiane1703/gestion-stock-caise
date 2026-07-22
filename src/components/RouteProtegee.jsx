import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

const ACCUEIL_PAR_ROLE = {
  admin_plateforme: '/entreprises',
  employeur: '/',
  gestionnaire_stock: '/stock',
  caissier: '/caisse',
}

/**
 * roles: liste des rôles autorisés (undefined = tout compte actif suffit)
 */
export default function RouteProtegee({ children, roles }) {
  const { session, profil, entreprise, loading } = useAuth()

  if (loading || session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center text-ink-400 text-sm">
        Chargement…
      </div>
    )
  }

  if (!session) return <Navigate to="/connexion" replace />

  if (!profil || profil.statut !== 'actif') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <p className="text-sm text-ink-500 text-center max-w-xs">
          {profil?.statut === 'refuse'
            ? "Ton accès a été refusé par un responsable."
            : profil?.statut === 'desactive'
            ? "Ton compte a été désactivé. Contacte ton employeur."
            : "Ton compte est en attente de validation par un responsable. Reviens un peu plus tard."}
        </p>
      </div>
    )
  }

  if (profil.role !== 'admin_plateforme' && entreprise?.statut === 'suspendu') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <p className="text-sm text-ink-500 text-center max-w-xs">
          L'accès de ton entreprise a été suspendu. Contacte le support pour plus d'informations.
        </p>
      </div>
    )
  }

  if (roles && !roles.includes(profil.role)) {
    return <Navigate to={ACCUEIL_PAR_ROLE[profil.role] || '/caisse'} replace />
  }

  return children
}
