
import api from './api'
import type { AuthUser } from '../types/auth'

// This service contains all authentication-related API requests.
// The backend handles passwords, JWT tokens and authentication cookies.

const authService = {

    // LOGIN
    // Sends the user's email and password to the backend.
    // Backend verifies the credentials and sets authentication cookies.
    // Returns the logged-in user's information.
    async login(email: string, password: string): Promise<AuthUser> {
        const response = await api.post<AuthUser>('/auth/login', {
            email,
            password,
        })

        return response.data
    },

    // REGISTER
    // Sends the new user's details to the backend.
    // Backend creates the account and returns the user's information.
    // The backend also sets authentication cookies.
    async register(
        fullName: string,
        email: string,
        password: string,
    ): Promise<AuthUser> {
        const response = await api.post<AuthUser>('/auth/register', {
            fullName,
            email,
            password,
        })

        return response.data
    },

    // GET CURRENT USER
    // Checks whether the user has a valid access cookie.
    // If successful, the backend returns the current user's information.
    async getCurrentUser(): Promise<AuthUser> {
        const response = await api.get<AuthUser>('/auth/me')

        return response.data
    },

    // REFRESH TOKEN
    // Requests a new access token using the refresh cookie.
    // The backend validates the refresh token and rotates the tokens.
    // Returns the user's information.
    async refresh(): Promise<AuthUser> {
        const response = await api.post<AuthUser>('/auth/refresh')

        return response.data
    },

    // LOGOUT
    // Asks the backend to revoke the refresh token and clear cookies.
    async logout(): Promise<void> {
        await api.post('/auth/logout')
    },
}

export default authService
