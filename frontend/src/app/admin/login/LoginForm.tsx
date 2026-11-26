'use client'

import { useActionState } from 'react'
import { KeyRound, Lock, ShieldAlert } from 'lucide-react'
import {
  completeNewPasswordAction,
  loginAction,
  type LoginActionState,
} from '@/app/admin/actions'

const initialState: LoginActionState = {}

export function LoginForm() {
  const [loginState, loginFormAction, loginPending] = useActionState(
    loginAction,
    initialState,
  )
  const [challengeState, challengeFormAction, challengePending] =
    useActionState(completeNewPasswordAction, initialState)

  const activeChallenge = challengeState.challenge ?? loginState.challenge
  const activeError = challengeState.error ?? loginState.error

  if (activeChallenge?.type === 'NEW_PASSWORD_REQUIRED') {
    return (
      <form action={challengeFormAction} className="space-y-4">
        <div className="rounded-xl border border-gold-500/30 bg-gold-500/10 p-3.5 text-xs text-gold-300">
          First-time sign-in detected for <strong>{activeChallenge.email}</strong>.
          Set a permanent password (minimum 10 characters with uppercase,
          lowercase, number, and symbol).
        </div>

        <input type="hidden" name="email" value={activeChallenge.email} />
        <input type="hidden" name="session" value={activeChallenge.session} />

        <div>
          <label
            htmlFor="newPassword"
            className="block text-xs font-medium text-stone-300"
          >
            New Permanent Password
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            className="mt-1.5 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-stone-100 focus:border-gold-400 focus:outline-none"
          />
        </div>

        {activeError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={challengePending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-gold-300 disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          {challengePending ? 'Updating Password...' : 'Set Password & Enter'}
        </button>
      </form>
    )
  }

  return (
    <form action={loginFormAction} className="space-y-4">
      <div>
        <label
          htmlFor="email"
          className="block text-xs font-medium text-stone-300"
        >
          Admin Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="admin@vaultbrokerage.com"
          className="mt-1.5 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:border-gold-400 focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-xs font-medium text-stone-300"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••••••"
          className="mt-1.5 w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:border-gold-400 focus:outline-none"
        />
      </div>

      {activeError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{activeError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loginPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-gold-300 disabled:opacity-60"
      >
        <Lock className="h-4 w-4" />
        {loginPending ? 'Verifying with Cognito...' : 'Sign In to Admin Desk'}
      </button>
    </form>
  )
}
