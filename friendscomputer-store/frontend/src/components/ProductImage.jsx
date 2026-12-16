import { useState } from 'react';

/** Shows an S3 presigned image, or a neutral placeholder when there is none or it fails to load. */
export default function ProductImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`product-image placeholder ${className}`} aria-label={alt}>
        <span>No image</span>
      </div>
    );
  }
  return (
    <img className={`product-image ${className}`} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
  );
}
