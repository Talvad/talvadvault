import { ShieldCheck } from 'lucide-react'
import { LoginForm } from './LoginForm'

export default function AdminLoginPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center">
      <div className="rounded-2xl border border-obsidian-700/80 bg-obsidian-900/90 p-7 shadow-2xl shadow-black/50">
        <div className="flex items-center gap-3 border-b border-obsidian-800 pb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-stone-100">
              Admin Authorization
            </h1>
            <p className="text-xs text-stone-400">
              Restricted to Cognito <code className="text-gold-300">Admins</code> group
            </p>
          </div>
        </div>

        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
