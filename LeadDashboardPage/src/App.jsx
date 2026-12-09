import LeadDashboardPage from './LeadDashboardPage.jsx'
import ThemeReviewPage from './ThemeReviewPage.jsx'

function App() {
    const params = new URLSearchParams(window.location.search)
    const review = params.get('review') === '1' || (import.meta.env.DEV && params.get('page') !== 'live')
    return (
        <div className="rootDiv">
            {review ? <ThemeReviewPage /> : <LeadDashboardPage />}
        </div>
    )
}

export default App
