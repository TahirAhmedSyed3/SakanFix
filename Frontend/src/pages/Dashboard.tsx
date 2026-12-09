
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'

function Dashboard() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      // The Zustand store clears local authentication
      // even if the backend logout request fails.
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">

      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-lg font-bold text-white">
            S
          </div>

          <span className="text-xl font-bold text-slate-900">
            SakanFix
          </span>
        </div>

        <div className="flex items-center gap-4">

          <span className="hidden text-sm text-slate-600 sm:block">
            {user?.fullName}
          </span>

          <button
            onClick={handleLogout}
            className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
          >
            Logout
          </button>

        </div>

      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">

        <h1 className="text-3xl font-bold text-slate-900">
          Welcome, {user?.fullName}!
        </h1>

        <p className="mt-2 text-slate-500">
          Welcome to your SakanFix dashboard.
        </p>

      </main>

    </div>
  )
}

export default Dashboard
