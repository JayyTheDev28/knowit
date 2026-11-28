import { useState, type ComponentProps, type ReactNode } from 'react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Fields'
import { useToast } from '../context/toast-context'
import { useAuth } from './auth-context'

export function AuthFrame({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <div className="container-width section-space"><div className="account-layout">
    <div className="account-intro"><h1 className="text-3xl">{title}</h1><p className="mt-4 max-w-sm text-muted">{text}</p></div>
    <div className="account-panel">{children}</div>
  </div></div>
}

export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false)
  return <div className="grid gap-1">
    <Input {...props} type={visible ? 'text' : 'password'} />
    <Button className="justify-self-end" variant="ghost" aria-pressed={visible} onClick={() => setVisible(v => !v)}>
      {visible ? 'Hide' : 'Show'} {props.label.toLowerCase()}
    </Button>
  </div>
}

export function SignOutButton() {
  const auth = useAuth()
  const notify = useToast()
  return <Button variant="ghost" loading={auth.signingOut} loadingLabel="Signing out…" onClick={async () => {
    if (!await auth.signOut()) notify('Could not sign out. Try again.', { tone: 'error' })
  }}>Sign out</Button>
}

