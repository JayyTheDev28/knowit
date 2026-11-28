import { Link } from 'react-router'
import { Button, LinkButton } from '../components/ui/Button'
import { Input } from '../components/ui/Fields'

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'
  return <div className="container-width section-space">
    <div className="account-layout">
      <div className="account-intro">
        <h1 className="text-3xl">{registering ? 'Create your account' : 'Log in to Knowit'}</h1>
        <p id="account-notice" className="mt-4 max-w-sm text-muted">Accounts aren’t available yet. You can still look around the library, study area, and planner without signing in.</p>
        <LinkButton to="/app" className="mt-6">Explore without an account</LinkButton>
      </div>
      <div className="account-panel">
        <h2 className="text-xl">{registering ? 'Registration preview' : 'Login preview'}</h2>
        <p id="form-notice" className="mt-2 text-sm text-muted">Form fields are disabled during the preview.</p>
        <form className="mt-5" aria-describedby="account-notice form-notice" onSubmit={event => event.preventDefault()}>
          <fieldset disabled className="grid gap-5">
            <legend className="sr-only">{registering ? 'Registration preview' : 'Login preview'}</legend>
            {registering && <Input label="Name" name="name" autoComplete="name" />}
            <Input label="Email address" type="email" name="email" autoComplete="email" />
            <Input label="Password" type="password" name="password" autoComplete={registering ? 'new-password' : 'current-password'} />
            <Button type="submit" disabled>{registering ? 'Registration unavailable' : 'Log in unavailable'}</Button>
          </fieldset>
        </form>
        <p className="mt-6 text-sm text-muted">{registering ? 'Looking for the login page? ' : 'Looking for registration? '}<Link className="text-link" to={registering ? '/login' : '/register'}>{registering ? 'Log in' : 'Create an account'}</Link></p>
      </div>
    </div>
  </div>
}
