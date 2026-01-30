import styles from './ItemSelector.module.css'

interface ShoppingItem {
  id: string
  title: string
  image: string
  price: number
  currency: string
  description: string
  rating?: { rating: number; count: number }
  variants: Array<{
    id: string
    price: { amount: number; currency: string }
    availableForSale: boolean
    options: Array<{ name: string; value: string }>
  }>
}

interface ItemSelectorProps {
  items: ShoppingItem[]
  onSelect: (item: ShoppingItem) => void
}

export default function ItemSelector({ items, onSelect }: ItemSelectorProps) {
  return (
    <div className={styles.itemsContainer}>
      {items.map((item) => (
        <button
          key={item.id}
          className={styles.itemCard}
          onClick={() => onSelect(item)}
        >
          <div className={styles.itemImage}>
            {item.image ? (
              <img src={item.image} alt={item.title} />
            ) : (
              <div className={styles.placeholder}>📦</div>
            )}
          </div>
          <div className={styles.itemContent}>
            <h3 className={styles.itemName}>{item.title}</h3>
            <p className={styles.itemDescription}>{item.description}</p>
            {item.rating && (
              <div className={styles.rating}>
                ⭐ {item.rating.rating.toFixed(1)} ({item.rating.count} reviews)
              </div>
            )}
            <div className={styles.itemFooter}>
              <span className={styles.price}>${(item.price).toFixed(2)} {item.currency}</span>
              <span className={styles.selectText}>Select</span>
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}
