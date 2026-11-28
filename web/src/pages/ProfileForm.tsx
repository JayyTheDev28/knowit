import { useAuthAction } from '../auth/use-auth-action'
import { useState, type FormEvent } from 'react'
import { useBeforeUnload } from 'react-router'
import { useAuth, type Profile } from '../auth/auth-context'

import { normalizeName, validName } from '../auth/auth-utils'
import { Input } from '../components/ui/Fields'
import { Button } from '../components/ui/Button'
import { useToast } from '../context/toast-context'
import { getSupabaseClient } from '../lib/supabase'

export function ProfileForm({ profile }: { profile: Profile }) {
  const { session, reload } = useAuth()
  const notify = useToast()
  const action = useAuthAction()
  const [saved, setSaved] = useState(profile.display_name ?? '')
  const [name, setName] = useState(saved)
  const [validation, setValidation] = useState('')
  const dirty = name !== saved
  useBeforeUnload(event => {
    if (dirty) { event.preventDefault(); event.returnValue = '' }
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const client = getSupabaseClient()
    if (!client || !session || session.user.id !== profile.id) return
    const value = normalizeName(name)
    if (!validName(value)) { setValidation('Enter a display name of 1–80 characters.'); return }
    void action.run('save', async () => {
      const { error } = await client.from('profiles').update({ display_name: value }).eq('id', profile.id).select('id').single()
      if (error) { if (error.code === '42501' || error.code === 'PGRST116') reload(); throw error }
      setSaved(value)
      setName(value)
      reload()
      notify('Profile saved.')
    })
  }

  const user = session?.user
  const providers = Array.from(new Set(user?.identities?.map(identity => identity.provider) ?? []))
  return <div className="max-w-sm">
    <dl className="mb-5 grid gap-2 text-sm">
      {user?.email && <div><dt className="text-muted">Email address</dt><dd className="break-all">{user.email}</dd></div>}
      {user?.created_at && <div><dt className="text-muted">Member since</dt><dd>{new Date(user.created_at).toLocaleDateString()}</dd></div>}
      {providers.length > 0 && <div><dt className="text-muted">Sign-in methods</dt><dd>{providers.map(provider => provider === 'email' ? 'Email' : provider === 'google' ? 'Google' : provider).join(', ')}</dd></div>}
    </dl>
    <form className="grid gap-4" onSubmit={submit}>
      <Input label="Display name" autoComplete="nickname" value={name} onChange={event => { setName(event.target.value); setValidation('') }} error={validation} maxLength={160} />
      {action.error && <p role="alert">{action.error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={!dirty} loading={Boolean(action.pending)} loadingLabel="Saving…">Save profile</Button>
        {dirty && <Button variant="ghost" disabled={Boolean(action.pending)} onClick={() => { setName(saved); setValidation('') }}>Discard changes</Button>}
      </div>
    </form>
  </div>
}
