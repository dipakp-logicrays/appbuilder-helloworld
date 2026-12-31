import React from 'react'

const VARIANT_DEFAULTS = {
  text: { width: '100%', height: '14px', radius: '6px' },
  rect: { width: '100%', height: '100%', radius: '10px' },
  pill: { width: '80px', height: '20px', radius: '999px' },
  circle: { width: '36px', height: '36px', radius: '50%' }
}

export function SkeletonBlock ({
  variant = 'text',
  width,
  height,
  radius,
  className = ''
}) {
  const defaults = VARIANT_DEFAULTS[variant] || VARIANT_DEFAULTS.text
  return (
    <span
      className={`skeleton-block${className ? ` ${className}` : ''}`}
      style={{
        width: width ?? defaults.width,
        height: height ?? defaults.height,
        borderRadius: radius ?? defaults.radius
      }}
      aria-hidden="true"
    />
  )
}

export function ProductCardSkeleton ({ layout = 'grid' }) {
  const isList = layout === 'list'
  return (
    <div
      className={`surface-card product-card product-skeleton-card${isList ? ' product-card-list' : ''}`}
      aria-hidden="true"
    >
      <div className={isList ? 'product-list-media-wrap' : 'product-card-media-wrap'}>
        <SkeletonBlock variant="rect" />
      </div>

      <div className={`product-card-body product-skeleton-body${isList ? ' product-list-body' : ''}`}>
        <div className="product-skeleton-row">
          <SkeletonBlock width="42%" height="12px" />
          <SkeletonBlock variant="pill" width="64px" />
        </div>

        <SkeletonBlock width="88%" height="16px" />
        <SkeletonBlock width="60%" height="16px" />
        {isList && <SkeletonBlock width="76%" height="13px" />}

        <div className={isList ? 'product-list-actions' : 'product-card-footer'}>
          <SkeletonBlock width={isList ? '80px' : '38%'} height="22px" />
          <SkeletonBlock variant="pill" width={isList ? '120px' : '100%'} height="34px" />
        </div>
      </div>
    </div>
  )
}

export function ProductGridSkeleton ({ count = 12, layout = 'grid' }) {
  const isList = layout === 'list'
  return (
    <div
      className={isList ? 'products-list' : 'products-grid'}
      role="status"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} layout={layout} />
      ))}
    </div>
  )
}

export function FilterSidebarSkeleton ({ groups = 3 }) {
  return (
    <div
      className="filter-skeleton"
      role="status"
      aria-busy="true"
      aria-label="Loading filters"
    >
      {Array.from({ length: groups }).map((_, groupIndex) => (
        <div key={groupIndex} className="filter-group filter-skeleton-group" aria-hidden="true">
          <SkeletonBlock width="52%" height="15px" />
          <div className="filter-skeleton-options">
            {Array.from({ length: 4 }).map((__, optIndex) => (
              <div key={optIndex} className="product-skeleton-row">
                <SkeletonBlock width={`${55 + ((optIndex * 11) % 30)}%`} height="14px" />
                <SkeletonBlock width="22px" height="12px" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function AttributeRowsSkeleton ({ rows = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, index) => (
        <tr key={`skeleton-row-${index}`} aria-hidden="true">
          <td><SkeletonBlock width="65%" height="13px" /></td>
          <td><SkeletonBlock width="70%" height="13px" /></td>
          <td><SkeletonBlock width="50%" height="13px" /></td>
        </tr>
      ))}
    </>
  )
}

export function CodeResponseSkeleton ({ label = 'Loading action response' }) {
  return (
    <div
      className="code-result-box code-skeleton-box"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <div className="code-result-meta product-skeleton-row" aria-hidden="true">
        <div className="terminal-dots">
          <span className="terminal-dot red" />
          <span className="terminal-dot yellow" />
          <span className="terminal-dot green" />
        </div>
        <SkeletonBlock width="110px" height="12px" className="skeleton-dark" />
      </div>
      <div className="code-skeleton-lines" aria-hidden="true">
        <SkeletonBlock width="58%" height="13px" className="skeleton-dark" />
        <SkeletonBlock width="74%" height="13px" className="skeleton-dark" />
        <SkeletonBlock width="46%" height="13px" className="skeleton-dark" />
        <SkeletonBlock width="66%" height="13px" className="skeleton-dark" />
      </div>
    </div>
  )
}

export function InlineMessageSkeleton ({ label = 'Loading status' }) {
  return (
    <div
      className="inline-message-skeleton"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <SkeletonBlock width="40%" height="14px" />
      <SkeletonBlock width="82%" height="13px" />
    </div>
  )
}

export function CountryViewSkeleton ({ variant = 'card', rows = 5 }) {
  if (variant === 'table') {
    return (
      <div
        className="country-skeleton-table"
        role="status"
        aria-busy="true"
        aria-label="Loading countries"
      >
        <div className="product-skeleton-row" aria-hidden="true">
          <SkeletonBlock width="24%" height="14px" />
          <SkeletonBlock width="18%" height="14px" />
          <SkeletonBlock width="22%" height="14px" />
          <SkeletonBlock width="16%" height="14px" />
        </div>
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="product-skeleton-row" aria-hidden="true">
            <SkeletonBlock width={`${20 + ((index * 5) % 14)}%`} height="13px" />
            <SkeletonBlock width="18%" height="13px" />
            <SkeletonBlock width="20%" height="13px" />
            <SkeletonBlock width="14%" height="13px" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div
      className="country-skeleton-card"
      role="status"
      aria-busy="true"
      aria-label="Loading country details"
    >
      <div className="country-skeleton-header" aria-hidden="true">
        <SkeletonBlock variant="circle" width="52px" height="52px" />
        <div className="country-skeleton-title-stack">
          <SkeletonBlock width="44%" height="22px" />
          <SkeletonBlock width="62%" height="14px" />
        </div>
      </div>

      <div className="country-skeleton-grid" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="country-skeleton-fact">
            <SkeletonBlock width="40%" height="11px" />
            <SkeletonBlock width="72%" height="15px" />
          </div>
        ))}
      </div>

      <div className="country-skeleton-chips" aria-hidden="true">
        <SkeletonBlock variant="pill" width="84px" height="28px" />
        <SkeletonBlock variant="pill" width="96px" height="28px" />
        <SkeletonBlock variant="pill" width="76px" height="28px" />
      </div>
    </div>
  )
}
