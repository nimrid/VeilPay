import { WalletAdapterNetwork } from '@solana/wallet-adapter-base'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets'
import { clusterApiUrl } from '@solana/web3.js'
import { useMemo, useEffect, useState } from 'react'
import ShoppingChat from './components/ShoppingChat'
import { getShopifyToken } from './services/shopifyAuth'
import '@solana/wallet-adapter-react-ui/styles.css'

function App() {
  const [shopifyToken, setShopifyToken] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    const initShopifyAuth = async () => {
      try {
        const token = await getShopifyToken()
        setShopifyToken(token)
        console.log('Shopify token acquired successfully')
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        setAuthError(errorMessage)
        console.error('Shopify auth error:', errorMessage)
      }
    }

    initShopifyAuth()
  }, [])

  const network = WalletAdapterNetwork.Devnet
  const endpoint = useMemo(() => clusterApiUrl(network), [network])
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    []
  )

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <ShoppingChat shopifyToken={shopifyToken} authError={authError} />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}

export default App
