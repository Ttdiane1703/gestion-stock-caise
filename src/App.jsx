import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import RouteProtegee from './components/RouteProtegee'
import Connexion from './pages/Connexion'
import Dashboard from './pages/Dashboard'
import Stock from './pages/Stock'
import Categories from './pages/Categories'
import Fournisseurs from './pages/Fournisseurs'
import Clients from './pages/Clients'
import Caisse from './pages/Caisse'
import Ventes from './pages/Ventes'
import Rapports from './pages/Rapports'
import Equipe from './pages/Equipe'
import DetailEmploye from './pages/DetailEmploye'
import Entreprise from './pages/Entreprise'
import Entreprises from './pages/Entreprises'

const SEUL_EMPLOYEUR = ['employeur']
const STOCK_ROLES = ['employeur', 'gestionnaire_stock']
const VENTE_ROLES = ['employeur', 'caissier']

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />

      <Route
        element={
          <RouteProtegee>
            <Layout />
          </RouteProtegee>
        }
      >
        <Route path="/" element={<RouteProtegee roles={SEUL_EMPLOYEUR}><Dashboard /></RouteProtegee>} />
        <Route path="/stock" element={<RouteProtegee roles={STOCK_ROLES}><Stock /></RouteProtegee>} />
        <Route path="/categories" element={<RouteProtegee roles={STOCK_ROLES}><Categories /></RouteProtegee>} />
        <Route path="/fournisseurs" element={<RouteProtegee roles={STOCK_ROLES}><Fournisseurs /></RouteProtegee>} />
        <Route path="/clients" element={<RouteProtegee roles={VENTE_ROLES}><Clients /></RouteProtegee>} />
        <Route path="/caisse" element={<RouteProtegee roles={VENTE_ROLES}><Caisse /></RouteProtegee>} />
        <Route path="/ventes" element={<RouteProtegee roles={SEUL_EMPLOYEUR}><Ventes /></RouteProtegee>} />
        <Route path="/rapports" element={<RouteProtegee roles={SEUL_EMPLOYEUR}><Rapports /></RouteProtegee>} />
        <Route path="/equipe" element={<RouteProtegee roles={SEUL_EMPLOYEUR}><Equipe /></RouteProtegee>} />
        <Route path="/equipe/:id" element={<RouteProtegee roles={SEUL_EMPLOYEUR}><DetailEmploye /></RouteProtegee>} />
        <Route path="/entreprise" element={<RouteProtegee roles={SEUL_EMPLOYEUR}><Entreprise /></RouteProtegee>} />
        <Route path="/entreprises" element={<RouteProtegee roles={['admin_plateforme']}><Entreprises /></RouteProtegee>} />
      </Route>
    </Routes>
  )
}
