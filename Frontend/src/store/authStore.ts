
import { create } from 'zustand'
import type { AuthUser } from '../types/auth'
import authService from '../services/authService'

// Prevent duplicate authentication initialization requests.
let initializationPromise: Promise<void> | null = null

// Define the structure of our authentication store.
interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean

  login: (email: string, password: string) => Promise<void>

  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<void>

  logout: () => Promise<void>

  initializeAuth: () => Promise<void>
}

// Create the Zustand store.
const useAuthStore = create<AuthState>((set) => ({

  user: null,
  isAuthenticated: false,
  isLoading: true,

  // LOGIN
  login: async (email, password) => {
    const user = await authService.login(email, password)

    set({
      user,
      isAuthenticated: true,
    })
  },

  // REGISTER
  register: async (fullName, email, password) => {
    const user = await authService.register(
      fullName,
      email,
      password
    )

    set({
      user,
      isAuthenticated: true,
    })
  },

  // LOGOUT
  logout: async () => {
    try {
      await authService.logout()
    } finally {
      set({
        user: null,
        isAuthenticated: false,
      })
    }
  },

  // INITIALIZE AUTHENTICATION
  initializeAuth: () => {

    // If initialization is already running,
    // return the existing promise instead of starting again.
    if (initializationPromise) {
      return initializationPromise
    }

    initializationPromise = (async () => {
      try {

        // First, check the existing access token.
        const user = await authService.getCurrentUser()

        set({
          user,
          isAuthenticated: true,
        })

      } catch {

        try {

          // If access token is invalid, try refreshing the session.
          const user = await authService.refresh()

          set({
            user,
            isAuthenticated: true,
          })

        } catch {

          // Both authentication attempts failed.
          set({
            user: null,
            isAuthenticated: false,
          })
        }

      } finally {

        // Authentication initialization has finished.
        set({ isLoading: false })

        // Allow initialization again if needed later.
        initializationPromise = null
      }
    })()

    return initializationPromise
  },
}))

export default useAuthStore
