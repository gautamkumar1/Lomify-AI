'use client'

/**
 * Use inside AppShell: fixed header region, scrollable body below.
 * Parent should be PageWrapper with className "h-full min-h-0 flex flex-col".
 */
export function PageScrollLayout({
  header,
  children,
  containerClassName = 'max-w-5xl mx-auto w-full',
  headerClassName = 'px-4 md:px-8 pt-7 md:pt-10',
  scrollClassName = 'px-4 md:px-8 pb-7 md:pb-10',
}) {
  return (
    <div
      className={`flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden ${containerClassName}`}
    >
      <div className={`shrink-0 ${headerClassName}`}>{header}</div>
      <div
        className={`min-h-0 min-w-0 flex-1 overflow-auto ${scrollClassName}`}
      >
        {children}
      </div>
    </div>
  )
}

export default PageScrollLayout
