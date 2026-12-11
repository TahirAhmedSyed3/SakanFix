
import { Navigate, Route, Routes } from 'react-router-dom'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* All authenticated users can access these routes. */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      {/* Only Owners and Managers can access Properties. */}
      <Route element={<ProtectedRoute allowedRoles={['Owner', 'Manager']} />}>
        {/* We'll add the Properties page here later. */}
      </Route>

      {/* Owners, Managers and Technicians can access Work Orders. */}
      <Route element={<ProtectedRoute allowedRoles={['Owner', 'Manager', 'Technician']} />}>
        {/* We'll add the Work Orders page here later. */}
      </Route>

      <Route path="*" element={<h1>404 - Page Not Found</h1>} />
    </Routes>
  )
}

export default App
