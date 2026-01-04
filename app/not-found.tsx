export const dynamic = 'force-dynamic'

import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="text-center p-8 max-w-md">
        <h2 className="text-5xl font-bold text-white mb-2">404</h2>
        <p className="text-slate-400 mb-8">Page not found</p>
        <Link href="/">
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold">
            Go home
          </button>
        </Link>
      </div>
    </div>
  )
}
