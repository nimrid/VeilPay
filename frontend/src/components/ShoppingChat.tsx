import { useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { useState, useRef, useEffect } from 'react'
import ChatMessage from './ChatMessage'
import ItemSelector from './ItemSelector'
import MessageInput from './MessageInput'
import ProductDetails from './ProductDetails'
import { searchProducts, type Product } from '../services/shopifySearch'
import { getUSDCBalance } from '../services/privacyCash'
import styles from './ShoppingChat.module.css'

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
}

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

interface ShoppingChatProps {
  shopifyToken: string | null
  authError: string | null
}

export default function ShoppingChat({ shopifyToken, authError }: ShoppingChatProps) {
  const { connected, publicKey, signMessage } = useWallet()
  const [messages, setMessages] = useState<Message[]>([])
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<{ id: string; title: string } | null>(null)
  const [usdcBalance, setUsdcBalance] = useState<number | null>(null)
  const [balanceLoading, setBalanceLoading] = useState(false)
  const [privacyInitialized, setPrivacyInitialized] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Initialize Privacy Cash when wallet connects
  useEffect(() => {
    const initializePrivacy = async () => {
      if (!connected || !publicKey) return

      try {
        setPrivacyInitialized(true)

        // Fetch initial balance from backend
        const balance = await getUSDCBalance(publicKey.toBase58())
        setUsdcBalance(balance)
      } catch (error) {
        console.error('Failed to initialize Privacy Cash:', error)
      }
    }

    initializePrivacy()
  }, [connected, publicKey])

  const fetchBalance = async () => {
    if (!privacyInitialized || !publicKey) return

    setBalanceLoading(true)
    try {
      const balance = await getUSDCBalance(publicKey.toBase58())
      setUsdcBalance(balance)
    } catch (error) {
      console.error('Failed to fetch balance:', error)
    } finally {
      setBalanceLoading(false)
    }
  }

  const formatProducts = (products: Product[]): ShoppingItem[] => {
    return products.map((product) => ({
      id: product.id,
      title: product.title,
      image: product.media[0]?.url || '',
      price: product.priceRange.min.amount / 100,
      currency: product.priceRange.min.currency,
      description: product.description,
      rating: product.rating,
      variants: product.variants,
    }))
  }

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !shopifyToken) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: text,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setLoading(true)

    try {
      const products = await searchProducts(text, shopifyToken)
      const formattedItems = formatProducts(products)

      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: formattedItems.length > 0 
          ? `I found ${formattedItems.length} great options for "${text}". Click on any item to see more details:` 
          : `Sorry, I couldn't find any items matching "${text}". Try a different search.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, agentMessage])
      setItems(formattedItems)
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: `Sorry, I encountered an error searching for "${text}". Please try again.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
      console.error('Search error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSelectItem = (item: ShoppingItem) => {
    setSelectedProduct({ id: item.id, title: item.title })
  }

  if (!connected) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h1>VeilPay</h1>
        </div>
        <div className={styles.connectPrompt}>
          <div className={styles.promptContent}>
            <h2>Connect Your Wallet</h2>
            <p>Connect your Solana wallet to start shopping</p>
            {authError && (
              <div className={styles.errorMessage}>
                ⚠️ Auth Error: {authError}
              </div>
            )}
            <WalletMultiButton />
          </div>
        </div>
      </div>
    )
  }

  if (!shopifyToken) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h1>VeilPay</h1>
        </div>
        <div className={styles.connectPrompt}>
          <div className={styles.promptContent}>
            <h2>Initializing...</h2>
            <p>Setting up your shopping experience</p>
            {authError && (
              <div className={styles.errorMessage}>
                ⚠️ Auth Error: {authError}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>VeilPay</h1>
        <div className={styles.headerRight}>
          {privacyInitialized && (
            <div className={styles.balanceSection}>
              <div className={styles.balanceDisplay}>
                {balanceLoading ? (
                  <span className={styles.balanceLoading}>Loading...</span>
                ) : (
                  <>
                    <span className={styles.balanceLabel}>Private Balance:</span>
                    <span className={styles.balanceAmount}>
                      ${(usdcBalance || 0).toFixed(2)} USDC
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
          <WalletMultiButton />
        </div>
      </div>

      <div className={styles.chatArea}>
        <div className={styles.messages}>
          {messages.length === 0 && (
            <div className={styles.emptyState}>
              <p>👋 Hi! What would you like to buy today?</p>
            </div>
          )}
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}
          {items.length > 0 && <ItemSelector items={items} onSelect={handleSelectItem} />}
          {loading && (
            <div className={styles.loadingMessage}>
              <div className={styles.typingDot}></div>
              <div className={styles.typingDot}></div>
              <div className={styles.typingDot}></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <MessageInput onSend={handleSendMessage} disabled={loading} />

      {selectedProduct && shopifyToken && (
        <ProductDetails
          productId={selectedProduct.id}
          productTitle={selectedProduct.title}
          token={shopifyToken}
          onClose={() => setSelectedProduct(null)}
          usdcBalance={usdcBalance}
          onBalanceUpdate={fetchBalance}
        />
      )}
    </div>
  )
}
