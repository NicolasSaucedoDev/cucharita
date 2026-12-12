import { Navigate, useSearchParams } from 'react-router'

/** D-015: Android share sheet lands here (GET /compartir?title=&text=&url=). */
export default function ShareTarget() {
  const [params] = useSearchParams()
  const shared = { url: params.get('url'), title: params.get('title'), text: params.get('text') }
  return <Navigate to="/guardar" replace state={{ shared }} />
}
