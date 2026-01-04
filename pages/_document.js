import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head />
      <body className="min-h-screen bg-background antialiased" suppressHydrationWarning>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
