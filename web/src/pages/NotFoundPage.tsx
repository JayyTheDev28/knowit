import { LinkButton } from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <div className="container-width section-space">
      <h1 className="text-3xl leading-tight font-semibold">Page not found</h1>
      <p className="mt-3 text-muted">This address does not have a Knowit page.</p>
      <LinkButton className="mt-6" to="/">Return home</LinkButton>
    </div>
  )
}
