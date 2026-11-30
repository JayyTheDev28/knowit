import { useState, type ComponentProps, type ReactNode } from 'react'
import { Mascot } from '../components/Mascot'
import type { MascotMotion, MascotVariant } from '../components/mascot-assets'
import { StudySky } from '../components/StudySky'
import { MotionToggle } from '../components/MotionToggle'
import { Icon } from '../components/Icon'
import { usePointerDepth } from '../components/use-pointer-depth'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Fields'
import { useToast } from '../context/toast-context'
import { useAuth } from './auth-context'

export function AuthFrame({ title, text, children, mascot = 'tuxedo-thinking', motion = 'breathe' }: {
  title: string; text: string; children: ReactNode; mascot?: MascotVariant; motion?: MascotMotion
}) {
  const ref = usePointerDepth<HTMLElement>()
  return <section className="auth-spread" ref={ref}>
    <div className="auth-cover" data-mascot-host><StudySky variant="auth" /><MotionToggle />
      <div className="auth-imprint" aria-hidden="true"><Icon name="book" size={32} /><span>Knowit</span><small>Personal study journal</small></div>
      <div className="auth-cast">
        <Mascot variant={mascot} size="feature" mobileSize="large" placement="cover" motion={motion}
          reaction="pointer" intensity="normal" eager />
      </div>
    </div>
    <div className="auth-leaf"><div className="auth-form">
      <h1>{title}</h1><p className="auth-description">{text}</p>{children}
    </div></div>
  </section>
}

export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false)
  return <Input {...props} type={visible ? 'text' : 'password'} trailing={
    <button type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${props.label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>
      <Icon name={visible ? 'eyeOff' : 'eye'} />
    </button>
  } />
}

export function SignOutButton() {
  const auth = useAuth()
  const notify = useToast()
  return <Button variant="ghost" loading={auth.signingOut} loadingLabel="Signing out…" onClick={async () => {
    if (!await auth.signOut()) notify('Could not sign out. Try again.', { tone: 'error' })
  }}>Sign out</Button>
}

