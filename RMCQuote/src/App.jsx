import RMCQuote from './RMCQuote.jsx'
import ListFetchingState from './ListFetchingState.jsx'

function FetchAnimationDemo() {
    return (
        <div className="rootDiv min-h-screen bg-[#f3f8fb] p-4 sm:p-8">
            <div className="mx-auto max-w-5xl space-y-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#138899]">Local preview</p>
                    <h1 className="mt-1 text-xl font-bold text-[#0b5361]">My Tasks — fetching animation</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        This is what shows while tasks load and contact/SLA fields enrich. Close this tab when done.
                    </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#b7c9d2] bg-white shadow-sm">
                    <div className="border-b border-[#b7c9d2] bg-[#f4f8fa] px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Tasks
                    </div>
                    <table className="w-full">
                        <tbody>
                            <ListFetchingState mode="tasks" variant="table" colSpan={1} />
                        </tbody>
                    </table>
                </div>
                <p className="text-center text-xs text-slate-500">
                    Open without <code className="rounded bg-white px-1 py-0.5">?demo=fetch</code> for the real app.
                </p>
            </div>
        </div>
    )
}

function App() {
    const demoFetch =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('demo') === 'fetch'

    return (
        <div className="rootDiv">
            {demoFetch ? <FetchAnimationDemo /> : <RMCQuote />}
        </div>
    )
}

export default App
