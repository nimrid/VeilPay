import { useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { VersionedTransaction } from '@solana/web3.js'
import { depositUSDC, withdrawUSDC } from '../services/privacyCash'
import styles from './CheckoutPage.module.css'

interface CheckoutPageProps {
  productId: string
  productTitle: string
  checkoutUrl: string
  onClose: () => void
  productPrice: number
  usdcBalance: number | null
  onBalanceUpdate: () => Promise<void>
}

export default function CheckoutPage({
  productId,
  productTitle,
  checkoutUrl,
  onClose,
  productPrice,
  usdcBalance,
  onBalanceUpdate,
}: CheckoutPageProps) {
  const { publicKey, signTransaction } = useWallet()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    address: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const isFormComplete = formData.firstName && formData.lastName && formData.email && formData.address

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (!publicKey || !signTransaction) {
        throw new Error('Wallet not connected')
      }

      const merchantWallet = (import.meta as any).env.VITE_MERCHANT_WALLET

      if (!merchantWallet) {
        throw new Error('Merchant wallet not configured')
      }

      // Create checkout and transaction record
      const checkoutRes = await fetch(`${(import.meta as any).env.VITE_API_URL}/api/private-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          address: formData.address,
          productId,
          productPrice,
          merchantWallet,
        }),
      })

      if (!checkoutRes.ok) {
        throw new Error('Failed to create checkout')
      }

      const checkoutData = await checkoutRes.json()
      const transactionId = checkoutData.transactionId

      // Check if balance is sufficient
      if (usdcBalance !== null && usdcBalance < productPrice) {
        // Deposit the difference
        const depositAmount = productPrice - usdcBalance
        console.log(`Depositing ${depositAmount} USDC to cover the purchase`)
        
        const depositRes = await depositUSDC(
          publicKey.toBase58(),
          depositAmount,
          signTransaction
        )

        // Record deposit in database
        await fetch(`${(import.meta as any).env.VITE_API_URL}/api/private-payment/deposit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transactionId,
            depositAmount,
            depositTxHash: depositRes.transactionHash,
          }),
        })

        await onBalanceUpdate()
      }

      // Withdraw to merchant wallet
      console.log(`Withdrawing ${productPrice} USDC to merchant`)
      const withdrawRes = await withdrawUSDC(
        publicKey.toBase58(),
        productPrice,
        merchantWallet,
        signTransaction
      )

      // Record withdrawal in database
      await fetch(`${(import.meta as any).env.VITE_API_URL}/api/private-payment/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId,
          withdrawalTxHash: withdrawRes.transactionHash,
        }),
      })

      // Update balance
      await onBalanceUpdate()

      setSuccess(true)
      setTimeout(() => {
        onClose()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed')
      console.error('Payment error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className={styles.modal} onClick={onClose}>
        <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
          <div className={styles.successState}>
            <div className={styles.successIcon}>✓</div>
            <h2>Order Confirmed!</h2>
            <p>Your shipping information has been saved.</p>
            <p>Redirecting to checkout...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.modal} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>

        <div className={styles.container}>
          <div className={styles.header}>
            <h2>Shipping Information</h2>
            <p className={styles.productName}>{productTitle}</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="firstName">First Name *</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                required
                placeholder="John"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="lastName">Last Name *</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                required
                placeholder="Doe"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="email">Email *</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="john@example.com"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="address">Shipping Address *</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
                placeholder="123 Main St, City, State 12345"
              />
            </div>

            {error && <div className={styles.error}>{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className={styles.submitBtn}
            >
              {loading ? 'Processing...' : 'Pay with Private USDC'}
            </button>
          </form>

          <p className={styles.disclaimer}>
            Your information is secure and will be used only for this order.
          </p>
        </div>
      </div>
    </div>
  )
}
