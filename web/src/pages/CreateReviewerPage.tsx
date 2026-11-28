import { PageHeading } from '../components/PageHeading'
import { Button, LinkButton } from '../components/ui/Button'
import { Input, Select, Textarea } from '../components/ui/Fields'

export default function CreateReviewerPage() {
  return <>
    <PageHeading title="Create reviewer" description="Give a subject a home, then build the questions you want to return to." />
    <p id="editor-notice" className="mb-7 max-w-2xl border-y border-line py-4 text-sm text-muted">This is an editor preview. Creating and saving reviewers is not available yet; the fields are disabled and nothing is stored.</p>
    <form className="max-w-2xl" aria-describedby="editor-notice" onSubmit={event => event.preventDefault()}>
      <fieldset disabled className="grid gap-6">
        <legend className="sr-only">Reviewer details preview</legend>
        <Input label="Reviewer title" name="title" hint="Use a subject or topic you’ll recognize later." />
        <Textarea label="Description" name="description" hint="A short note about what you want to learn." />
        <Select label="Folder" name="folder" defaultValue=""><option value="">No folders available</option></Select>
        <div><Button type="submit" disabled>Saving unavailable</Button></div>
      </fieldset>
    </form>
    <LinkButton to="/app/library" variant="ghost" className="mt-5">Back to library</LinkButton>
  </>
}
