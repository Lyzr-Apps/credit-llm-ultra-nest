function Error({ statusCode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="text-center p-8 max-w-md">
        <h2 className="text-5xl font-bold text-white mb-2">{statusCode}</h2>
        <p className="text-slate-400 mb-8">
          {statusCode === 404 ? 'Page not found' : 'An error occurred'}
        </p>
        <a href="/">
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold">
            Go home
          </button>
        </a>
      </div>
    </div>
  )
}

Error.getInitialProps = ({ res, err }) => {
  const statusCode = res ? res.statusCode : err ? err.statusCode : 404
  return { statusCode }
}

export default Error
