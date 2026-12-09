
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import useAuthStore from '../store/authStore'
import {
  registerSchema,
  type RegisterFormData,
} from '../schemas/registerSchema'

function Register() {
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')

  const registerUser = useAuthStore((state) => state.register)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterFormData) => {
    setServerError('')

    try {
      await registerUser(data.fullName, data.email, data.password)
      navigate('/dashboard')
    } catch {
      setServerError(
        'Registration failed. Please check your details and try again.'
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:h-screen lg:grid-cols-2 lg:overflow-hidden">

      {/* Left branding section */}
      <section className="relative hidden overflow-hidden bg-slate-950 px-10 py-6 text-white lg:flex lg:h-full lg:min-h-0 lg:flex-col xl:px-16 2xl:px-20">

        {/* Background decorations */}
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />

        {/* Brand */}
        <div className="relative z-10 flex shrink-0 items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-xl font-bold">
            S
          </div>

          <span className="text-2xl font-bold tracking-tight">
            SakanFix
          </span>
        </div>

        {/* Main introduction */}
        <div className="relative z-10 my-auto max-w-lg py-6">

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-teal-400 xl:text-sm">
            Your property journey starts here
          </p>

          <h1 className="text-3xl font-bold leading-tight xl:text-5xl">
            One platform.
            <span className="block text-teal-400">
              Better management.
            </span>
            Smarter maintenance.
          </h1>

          <p className="mt-4 max-w-md text-sm leading-6 text-slate-300 xl:mt-5 xl:text-base xl:leading-7">
            Bring property owners, managers, tenants and
            technicians together with one simple platform.
          </p>

        </div>

        {/* Bottom information card */}
        <div className="relative z-10 shrink-0 pt-4">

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
                  Properties, maintenance and people.
                </p>
              </div>

            </div>

          </div>

          <p className="mt-3 text-xs text-slate-500">
            © 2026 SakanFix. All rights reserved.
          </p>

        </div>
      </section>

      {/* Right registration section */}
      <section className="flex min-h-screen items-center justify-center overflow-y-auto px-6 py-8 sm:px-10 lg:h-screen lg:min-h-0 lg:py-6">

        <div className="w-full max-w-md">

          {/* Mobile branding */}
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-xl font-bold text-white">
              S
            </div>

            <span className="text-2xl font-bold text-slate-900">
              SakanFix
            </span>

          </div>

          {/* Page heading */}
          <div className="mb-5">

            <p className="mb-2 text-sm font-semibold text-teal-600">
              GET STARTED
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Join SakanFix and simplify property management.
            </p>

          </div>

          {/* Registration form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-3"
          >

            {/* Full name */}
            <div>
              <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Full name
              </label>

              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                {...register('fullName')}
                className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${errors.fullName
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-teal-100'
                  }`}
              />

              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                {...register('email')}
                className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${errors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-teal-100'
                  }`}
              />

              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  {...register('password')}
                  className={`w-full rounded-xl border bg-white px-4 py-2.5 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${errors.password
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
                <p className="mt-1 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}

              <p className="mt-1 text-xs text-slate-500">
                Minimum 8 characters, with uppercase, lowercase and a number.
              </p>
            </div>

            {/* Confirm password */}
            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Confirm password
              </label>

              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm your password"
                autoComplete="new-password"
                {...register('confirmPassword')}
                className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${errors.confirmPassword
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-teal-100'
                  }`}
              />

              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Backend error */}
            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
              >
                {serverError}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>

          </form>

          {/* Login link */}
          <div className="my-4 border-t border-slate-200" />

          <p className="text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-900">
              Sign in
            </Link>
          </p>

          {/* Mobile footer */}
          <p className="mt-8 text-center text-xs text-slate-400 lg:hidden">
            © 2026 SakanFix. All rights reserved.
          </p>

        </div>
      </section>

    </div>
  )
}

export default Register
