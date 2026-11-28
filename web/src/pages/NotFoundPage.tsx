import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:px-10 sm:py-16">
      <h1 className="text-3xl leading-tight font-semibold">Page not found</h1>
      <p className="mt-3 text-muted">This address does not have a Knowit page.</p>
      <Link
        className="mt-6 inline-flex min-h-11 items-center rounded px-5 py-2 text-primary underline underline-offset-4 hover:bg-line"
        to="/"
      >
        Return home
      </Link>
    </main>
  )
}
