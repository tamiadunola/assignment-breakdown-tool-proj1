import { dueSoonList, prettyDate } from './rules'

// A strip at the top of the dashboard listing what needs attention now.
// Shows nothing when no assignment is overdue or due soon.
function DueSoonBanner({ assignments }) {
  const items = dueSoonList(assignments)
  if (items.length === 0) return null

  const overdue = items.some((i) => i.status.tone === 'overdue')

  return (
    <section
      className={overdue ? 'due-banner has-overdue' : 'due-banner'}
      aria-label="Due soon"
    >
      <h2>{overdue ? 'Needs attention' : 'Due soon'}</h2>
      <ul>
        {items.map(({ assignment, status }) => (
          <li key={assignment.id}>
            <span className="due-banner-name">{assignment.name}</span>
            <span className="due-banner-date">{prettyDate(assignment.deadline)}</span>
            <span className={`badge ${status.tone}`}>{status.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default DueSoonBanner
