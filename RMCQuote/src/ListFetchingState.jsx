const MESSAGES = {
  tasks: 'Fetching your tasks…',
  items: 'Fetching your leads…',
  participated: 'Fetching participated leads…',
}

function SkeletonRow({ wide = false }) {
  return (
    <div className={`list-fetch-skel-row ${wide ? 'is-wide' : ''}`} aria-hidden="true">
      <span className="list-fetch-skel-bar w-[28%]" />
      <span className="list-fetch-skel-bar w-[18%] hidden sm:block" />
      <span className="list-fetch-skel-bar w-[22%] hidden md:block" />
      <span className="list-fetch-skel-bar w-[16%]" />
      <span className="list-fetch-skel-bar w-[14%] hidden sm:block" />
    </div>
  )
}

/**
 * Friendly loading panel for My Tasks / My Items / Participated while list + enrich run.
 */
export default function ListFetchingState({ mode = 'tasks', variant = 'panel', colSpan = 8 }) {
  const message = MESSAGES[mode] || MESSAGES.tasks

  const body = (
    <div className="list-fetch-state" role="status" aria-live="polite" aria-busy="true">
      <div className="list-fetch-orb" aria-hidden="true">
        <span className="list-fetch-ring" />
        <span className="list-fetch-ring list-fetch-ring--delay" />
        <i className="ri-inbox-2-line list-fetch-icon" />
      </div>
      <p className="list-fetch-message">
        {message}
      </p>
      <div className="list-fetch-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="list-fetch-skel" aria-hidden="true">
        <SkeletonRow wide />
        <SkeletonRow />
        <SkeletonRow wide />
        <SkeletonRow />
      </div>
    </div>
  )

  if (variant === 'table') {
    return (
      <tr>
        <td colSpan={colSpan} className="px-4 py-8 sm:px-6 sm:py-10">
          {body}
        </td>
      </tr>
    )
  }

  return <div className="px-3 py-8 sm:px-4 sm:py-10">{body}</div>
}
