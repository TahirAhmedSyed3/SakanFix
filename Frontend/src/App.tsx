
import { Navigate, Route, Routes } from 'react-router-dom'

// Public pages
import Login from './pages/Login'
import Register from './pages/Register'

// Authenticated pages
import Dashboard from './pages/Dashboard'
import Properties from './pages/Properties'
import Units from './pages/Units'
import Maintenance from './pages/Maintenance'
import MaintenanceDetails from './pages/MaintenanceDetails'
import WorkOrders from './pages/WorkOrders'
import WorkOrderDetails from './pages/workOrderDetails'
import Technicians from './pages/Technicians'

// Route protection and shared layout
import ProtectedRoute from './components/ProtectedRoute'
import RoleGuard from './components/RoleGuard'
import AppLayout from './components/AppLayout'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Authenticated routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route
            index
            element={<Navigate to="/dashboard" replace />}
          />

          <Route path="dashboard" element={<Dashboard />} />

          {/* Maintenance */}
          <Route path="maintenance" element={<Maintenance />} />
          <Route
            path="maintenance/:id"
            element={<MaintenanceDetails />}
          />

          {/* Owner and Manager pages */}
          <Route
            element={
              <RoleGuard allowedRoles={['Owner', 'Manager']} />
            }
          >
            <Route path="properties" element={<Properties />} />
            <Route path="units" element={<Units />} />
            <Route path="users" element={<Technicians />} />
          </Route>

          {/* Work Orders */}
          <Route
            element={
              <RoleGuard
                allowedRoles={[
                  'Owner',
                  'Manager',
                  'Technician',
                ]}
              />
            }
          >
            <Route path="work-orders" element={<WorkOrders />} />
            <Route
              path="work-orders/:id"
              element={<WorkOrderDetails />}
            />
          </Route>
        </Route>
      </Route>

      {/* 404 */}
      <Route
        path="*"
        element={
          <div className="p-10 text-center">
            <h1 className="text-2xl font-bold">
              404 - Page Not Found
            </h1>
            <p className="mt-2 text-gray-500">
              The page you requested does not exist.
            </p>
          </div>
        }
      />
    </Routes>
  )
}

export default App
