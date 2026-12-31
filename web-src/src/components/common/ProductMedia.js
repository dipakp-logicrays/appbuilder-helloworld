import React, { useEffect, useState } from 'react'

export default function ProductMedia ({
  src,
  alt,
  wrapperClassName = 'product-card-media-wrap',
  imgClassName = 'product-card-media',
  loading = 'lazy',
  badge
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const [imgLoaded, setImgLoaded] = useState(false)

  useEffect(() => {
    setImgFailed(false)
    setImgLoaded(false)
  }, [src])

  const showShimmer = Boolean(src) && !imgFailed && !imgLoaded

  return (
    <div className={`${wrapperClassName}${showShimmer ? ' media-is-loading' : ''}`}>
      {src && !imgFailed ? (
        <img
          src={src}
          alt={alt}
          className={imgClassName}
          loading={loading}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            setImgFailed(true)
            setImgLoaded(true)
          }}
        />
      ) : (
        <div className="product-card-placeholder" aria-label="No product image">
          <span>No Image</span>
        </div>
      )}
      {badge}
    </div>
  )
}
