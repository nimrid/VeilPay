import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { PublicKey, Connection } from '@solana/web3.js'
import { PrivacyCash } from 'privacycash'
import { initializeDatabase, saveCheckout, createPrivateTransaction, updatePrivateTransaction } from './db.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Initialize Solana connection and Privacy Cash client
const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com')
const privacyCashClient = new PrivacyCash({
  RPC_url: process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
  owner: process.env.SOLANA_PRIVATE_KEY
})

const USDC_MINT = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())

// Initialize database on startup
try {
  await initializeDatabase()
} catch (error) {
  console.error('Database initialization failed:', error)
  process.exit(1)
}

app.post('/api/shopify/token', async (req, res) => {
  try {
    const clientId = process.env.SHOPIFY_CLIENT_ID
    const clientSecret = process.env.SHOPIFY_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      return res.status(500).json({ error: 'Missing Shopify credentials' })
    }

    const response = await fetch('https://api.shopify.com/auth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    })

    if (!response.ok) {
      throw new Error(`Shopify auth failed: ${response.statusText}`)
    }

    const data = await response.json()
    res.json({ access_token: data.access_token })
  } catch (error) {
    console.error('Token fetch error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/product-details', async (req, res) => {
  try {
    const { productId, token } = req.body

    if (!productId || !token) {
      return res.status(400).json({ error: 'Missing productId or token' })
    }

    // Extract upid from gid format (e.g., "gid://shopify/p/abc123" -> "abc123")
    const upid = productId.replace('gid://shopify/p/', '')

    const response = await fetch(
      `https://discover.shopifyapps.com/global/v2/p/${upid}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    if (!response.ok) {
      throw new Error(`Product details fetch failed: ${response.statusText}`)
    }

    const data = await response.json()

    // Format response with essential details
    const formatted = {
      id: data.id,
      description: data.description,
      uniqueSellingPoint: data.uniqueSellingPoint,
      topFeatures: data.topFeatures,
      techSpecs: data.techSpecs,
      rating: data.rating,
      options: data.options,
      variants: data.variants.map((v) => ({
        id: v.id,
        displayName: v.displayName,
        price: v.price,
        availableForSale: v.availableForSale,
        media: v.media,
        shop: {
          name: v.shop.name,
          onlineStoreUrl: v.shop.onlineStoreUrl,
        },
        checkoutUrl: v.checkoutUrl,
        rating: v.rating,
      })),
      featuredVariantMedia: data.featuredVariantMedia,
      attributes: data.attributes,
    }

    res.json(formatted)
  } catch (error) {
    console.error('Product details error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Parse price range from text (e.g., "dress $50-$200" or "under $100")
function extractPriceRange(text) {
  const pricePattern = /\$?(\d+)\s*-\s*\$?(\d+)/i
  const underPattern = /under\s+\$?(\d+)/i
  const overPattern = /over\s+\$?(\d+)/i

  const rangeMatch = text.match(pricePattern)
  if (rangeMatch) {
    return {
      min_price: parseInt(rangeMatch[1]),
      max_price: parseInt(rangeMatch[2]),
    }
  }

  const underMatch = text.match(underPattern)
  if (underMatch) {
    return {
      min_price: 0,
      max_price: parseInt(underMatch[1]),
    }
  }

  const overMatch = text.match(overPattern)
  if (overMatch) {
    return {
      min_price: parseInt(overMatch[1]),
      max_price: 999999,
    }
  }

  return null
}

app.post('/api/search', async (req, res) => {
  try {
    const { query, token } = req.body

    if (!query || !token) {
      return res.status(400).json({ error: 'Missing query or token' })
    }

    const priceRange = extractPriceRange(query)
    const params = new URLSearchParams({
      query: query.replace(/\$?\d+\s*-\s*\$?\d+|under\s+\$?\d+|over\s+\$?\d+/gi, '').trim(),
      limit: 10,
    })

    if (priceRange) {
      params.append('min_price', priceRange.min_price)
      params.append('max_price', priceRange.max_price)
    }

    const response = await fetch(
      `https://discover.shopifyapps.com/global/v2/search/01kezrsm80e9nyj8jawrgvexf3?${params}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`)
    }

    const data = await response.json()
    
    // Format response to include only required fields
    const formatted = data.map(product => ({
      id: product.id,
      title: product.title,
      media: product.media,
      priceRange: product.priceRange,
      rating: product.rating,
      description: product.description,
      variants: product.variants,
    }))

    res.json(formatted)
  } catch (error) {
    console.error('Search error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/checkout', async (req, res) => {
  try {
    const { firstName, lastName, email, address, checkoutUrl, productId } = req.body

    if (!firstName || !lastName || !email || !address || !checkoutUrl || !productId) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const checkout = await saveCheckout({
      firstName,
      lastName,
      email,
      address,
      checkoutUrl,
      productId,
    })

    res.json({
      success: true,
      checkoutId: checkout.id,
      createdAt: checkout.created_at,
      checkoutUrl,
    })
  } catch (error) {
    console.error('Checkout error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/private-payment', async (req, res) => {
  try {
    const { firstName, lastName, email, address, productId, productPrice, merchantWallet } = req.body

    if (!firstName || !lastName || !email || !address || !productId || !productPrice || !merchantWallet) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Save checkout record
    const checkout = await saveCheckout({
      firstName,
      lastName,
      email,
      address,
      checkoutUrl: '', // No checkout URL for private payments
      productId,
    })

    // Create private transaction record
    const transaction = await createPrivateTransaction({
      checkoutId: checkout.id,
      productPrice,
      merchantWallet,
    })

    res.json({
      success: true,
      checkoutId: checkout.id,
      transactionId: transaction.id,
      createdAt: checkout.created_at,
    })
  } catch (error) {
    console.error('Private payment error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/private-payment/deposit', async (req, res) => {
  try {
    const { transactionId, depositAmount, depositTxHash } = req.body

    if (!transactionId || !depositAmount || !depositTxHash) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const transaction = await updatePrivateTransaction(transactionId, {
      depositAmount,
      depositTxHash,
      status: 'deposit_confirmed',
    })

    res.json({
      success: true,
      transaction,
    })
  } catch (error) {
    console.error('Deposit confirmation error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/private-payment/withdraw', async (req, res) => {
  try {
    const { transactionId, withdrawalTxHash } = req.body

    if (!transactionId || !withdrawalTxHash) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const transaction = await updatePrivateTransaction(transactionId, {
      withdrawalTxHash,
      status: 'completed',
    })

    res.json({
      success: true,
      transaction,
    })
  } catch (error) {
    console.error('Withdrawal confirmation error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Privacy Cash endpoints
app.post('/api/privacy-cash/balance', async (req, res) => {
  try {
    const { publicKey, mintAddress } = req.body

    if (!publicKey || !mintAddress) {
      return res.status(400).json({ error: 'Missing publicKey or mintAddress' })
    }

    const mint = new PublicKey(mintAddress)
    const balance = await privacyCashClient.getPrivateBalanceSpl(mint)

    res.json({
      balance: balance.amount,
      decimals: 6, // USDC and USDT both have 6 decimals
    })
  } catch (error) {
    console.error('Balance fetch error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/privacy-cash/deposit-usdc', async (req, res) => {
  try {
    const { publicKey, amount } = req.body

    if (!publicKey || !amount) {
      return res.status(400).json({ error: 'Missing publicKey or amount' })
    }

    // Create and send deposit transaction
    const depositTx = await privacyCashClient.depositSPL({
      mintAddress: USDC_MINT,
      amount: amount,
    })

    res.json({
      transactionHash: depositTx.tx,
      amount,
    })
  } catch (error) {
    console.error('Deposit USDC error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/privacy-cash/withdraw-usdc', async (req, res) => {
  try {
    const { publicKey, amount, recipientAddress } = req.body

    if (!publicKey || !amount || !recipientAddress) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Create and send withdraw transaction
    const withdrawTx = await privacyCashClient.withdrawSPL({
      mintAddress: USDC_MINT,
      amount: amount,
      recipientAddress: recipientAddress,
    })

    res.json({
      transactionHash: withdrawTx.tx,
      amount,
    })
  } catch (error) {
    console.error('Withdraw USDC error:', error)
    res.status(500).json({ error: error.message })
  }
})

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`)
})
