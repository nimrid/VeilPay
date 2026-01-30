import { useState, useEffect } from 'react'
import { getProductDetails, type ProductDetails as ProductDetailsType } from '../services/productDetails'
import CheckoutPage from './CheckoutPage'
import styles from './ProductDetails.module.css'

interface ProductDetailsModalProps {
  productId: string
  productTitle: string
  token: string
  onClose: () => void
  usdcBalance: number | null
  onBalanceUpdate: () => Promise<void>
}

export default function ProductDetailsModal({
  productId,
  productTitle,
  token,
  onClose,
  usdcBalance,
  onBalanceUpdate,
}: ProductDetailsModalProps) {
  const [details, setDetails] = useState<ProductDetailsType | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedVariant, setSelectedVariant] = useState(0)
  const [showCheckout, setShowCheckout] = useState(false)

  // Fetch details on mount
  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const data = await getProductDetails(productId, token)
        setDetails(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load product details')
      } finally {
        setLoading(false)
      }
    }
    fetchDetails()
  }, [productId, token])
  if (loading) {
    return (
      <div className={styles.modal}>
        <div className={styles.modalContent}>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
          <div className={styles.loadingState}>Loading product details...</div>
        </div>
      </div>
    )
  }

  if (error || !details) {
    return (
      <div className={styles.modal}>
        <div className={styles.modalContent}>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
          <div className={styles.errorState}>{error || 'Failed to load product'}</div>
        </div>
      </div>
    )
  }

  const variant = details.variants[selectedVariant]
  const mainImage = details.featuredVariantMedia[0]?.url || variant?.media[0]?.url

  return (
    <div className={styles.modal} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>

        <div className={styles.container}>
          {/* Image Section */}
          <div className={styles.imageSection}>
            {mainImage && <img src={mainImage} alt={productTitle} />}
          </div>

          {/* Details Section */}
          <div className={styles.detailsSection}>
            <h2 className={styles.title}>{productTitle}</h2>

            {/* Rating */}
            {details.rating && (
              <div className={styles.rating}>
                <span className={styles.stars}>⭐ {details.rating.rating.toFixed(1)}</span>
                <span className={styles.count}>({details.rating.count} reviews)</span>
              </div>
            )}

            {/* Price */}
            {variant && (
              <div className={styles.price}>
                ${(variant.price.amount / 100).toFixed(2)} {variant.price.currency}
              </div>
            )}

            {/* Unique Selling Point */}
            {details.uniqueSellingPoint && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Why You'll Love It</h3>
                <p className={styles.sectionContent}>{details.uniqueSellingPoint}</p>
              </div>
            )}

            {/* Top Features */}
            {details.topFeatures && details.topFeatures.length > 0 && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Key Features</h3>
                <ul className={styles.featuresList}>
                  {details.topFeatures.map((feature, idx) => (
                    <li key={idx}>{feature}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tech Specs */}
            {details.techSpecs && details.techSpecs.length > 0 && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Specifications</h3>
                <ul className={styles.specsList}>
                  {details.techSpecs.map((spec, idx) => (
                    <li key={idx}>{spec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Options/Variants */}
            {details.options && details.options.length > 0 && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Options</h3>
                {details.options.map((option) => (
                  <div key={option.name} className={styles.optionGroup}>
                    <label className={styles.optionLabel}>{option.name}</label>
                    <div className={styles.optionValues}>
                      {option.values.map((val) => (
                        <span
                          key={val.value}
                          className={`${styles.optionValue} ${
                            !val.availableForSale ? styles.unavailable : ''
                          }`}
                        >
                          {val.value}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Shop Info */}
            {variant && (
              <div className={styles.shopInfo}>
                <p>Sold by <strong>{variant.shop.name}</strong></p>
              </div>
            )}

            {/* Buy Now Button */}
            {variant && variant.availableForSale && (
              <button
                onClick={() => setShowCheckout(true)}
                className={styles.buyButton}
              >
                Buy Now
              </button>
            )}

            {variant && !variant.availableForSale && (
              <button className={styles.buyButtonDisabled} disabled>
                Out of Stock
              </button>
            )}
          </div>
        </div>
      </div>

      {showCheckout && variant && (
        <CheckoutPage
          productId={productId}
          productTitle={productTitle}
          checkoutUrl={variant.checkoutUrl}
          onClose={() => setShowCheckout(false)}
          productPrice={variant.price.amount / 100}
          usdcBalance={usdcBalance}
          onBalanceUpdate={onBalanceUpdate}
        />
      )}
    </div>
  )
}
