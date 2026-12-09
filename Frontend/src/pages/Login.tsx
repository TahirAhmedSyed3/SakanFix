
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import useAuthStore from '../store/authStore'
import {
  loginSchema,
  type LoginFormData,
} from '../schemas/loginSchema'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')

  const loginUser = useAuthStore((state) => state.login)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setServerError('')

    try {
      await loginUser(data.email, data.password)
      navigate('/dashboard')
    } catch {
      setServerError(
        'Invalid email or password. Please try again.'
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:h-screen lg:grid-cols-2 lg:overflow-hidden">

      {/* Left branding section */}
      <section className="relative hidden overflow-hidden bg-slate-950 px-12 py-8 text-white lg:flex lg:h-full lg:flex-col xl:px-20">

        {/* Background decorations */}
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />

        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-xl font-bold">
            S
          </div>

          <span className="text-2xl font-bold tracking-tight">
            SakanFix
          </span>
        </div>

        {/* Main introduction */}
        <div className="relative z-10 mt-12 max-w-lg xl:mt-16">

          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            Property management, simplified
          </p>

          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Manage properties.
            <span className="block text-teal-400">
              Fix problems.
            </span>
            Stay in control.
          </h1>

          <p className="mt-5 max-w-md text-base leading-7 text-slate-300">
            A smarter way to manage maintenance requests,
            coordinate technicians and keep properties
            running smoothly.
          </p>

        </div>

        {/* Bottom information section */}
        <div className="relative z-10 mt-auto pt-8">

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-teal-400">
                ✓
              </div>

              <div>
                <p className="font-semibold">
                  Everything in one place
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  Maintenance, people and properties.
                </p>
              </div>

            </div>

          </div>

          <p className="mt-4 text-xs text-slate-500">
            © 2026 SakanFix. All rights reserved.
          </p>

        </div>
      </section>

      {/* Right login section */}
      <section className="flex min-h-screen items-center justify-center px-6 py-8 sm:px-10 lg:h-full lg:min-h-0 lg:overflow-hidden lg:py-6">

        <div className="w-full max-w-md">

          {/* Mobile branding */}
          <div className="mb-10 flex items-center justify-center gap-3 lg:hidden">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-xl font-bold text-white">
              S
            </div>

            <span className="text-2xl font-bold text-slate-900">
              SakanFix
            </span>

          </div>

          {/* Page heading */}
          <div className="mb-7">

            <p className="mb-3 text-sm font-semibold text-teal-600">
              WELCOME BACK
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Sign in to your account
            </h2>

            <p className="mt-3 text-base text-slate-500">
              Enter your details to access your SakanFix workspace.
            </p>

          </div>

          {/* Login form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                {...register('email')}
                className={`w-full rounded-xl border bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-teal-100'
                }`}
              />

              {errors.email && (
                <p className="mt-2 text-sm text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  {...register('password')}
                  className={`w-full rounded-xl border bg-white px-4 py-3.5 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                    errors.password
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-100'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-teal-700 hover:text-teal-900"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              {errors.password && (
                <p className="mt-2 text-sm text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Backend error */}
            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {serverError}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-teal-600 px-4 py-3.5 font-semibold text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>

          </form>

          {/* Register link */}
          <div className="my-6 border-t border-slate-200" />

          <p className="text-center text-sm text-slate-600">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-teal-700 hover:text-teal-900"
            >
              Create an account
            </Link>
          </p>

          {/* Mobile footer */}
          <p className="mt-10 text-center text-xs text-slate-400 lg:hidden">
            © 2026 SakanFix. All rights reserved.
          </p>

        </div>
      </section>

    </div>
  )
}

export default Login
