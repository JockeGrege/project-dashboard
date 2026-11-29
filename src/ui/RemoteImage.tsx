import { useImageRetry } from "@/uploads/use-image-retry";
import styles from "./RemoteImage.module.css";

interface RemoteImageProps {
  url: string;
  alt: string;
  className?: string | undefined;
  loading?: "lazy" | "eager";
  /**
   * Show a Retry button once automatic retries run out. Off for thumbnails,
   * which already sit inside a button (opening the lightbox retries afresh).
   */
  retryButton?: boolean;
}

/**
 * An attachment image that recovers from imgbb's transient failures: its blue
 * "service unavailable" card is detected and re-fetched with back-off instead
 * of being shown as if it were the picture.
 */
export function RemoteImage({ url, alt, className, loading, retryButton = false }: RemoteImageProps) {
  const img = useImageRetry(url);

  if (img.failed) {
    return (
      <span className={`${styles.state} ${className ?? ""}`} role="img" aria-label="Image unavailable">
        <span>Image unavailable</span>
        {retryButton ? (
          <button type="button" className={styles.retry} onClick={img.retry}>
            Retry
          </button>
        ) : null}
      </span>
    );
  }

  return (
    <img
      key={img.src}
      className={`${styles.img} ${className ?? ""}`}
      src={img.src}
      alt={alt}
      loading={loading}
      data-retrying={img.retrying || undefined}
      onLoad={(e) => img.onLoad(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
      onError={img.onError}
    />
  );
}
