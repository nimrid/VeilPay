import { PublicKey, VersionedTransaction } from '@solana/web3.js'

const API_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:3000'
const USDC_MINT = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')

export interface PrivacyCashBalance {
  balance: number
}

export interface PrivacyCashTransaction {
  success: boolean
  transactionHash: string
  amount: number
}

// Get USDC balance from backend
export async function getUSDCBalance(publicKey: string): Promise<number> {
  try {
    const response = await fetch(`${API_URL}/api/privacy-cash/balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicKey, mintAddress: USDC_MINT.toBase58() })
    })
    const data = await response.json()
    return data.balance || 0
  } catch (error) {
    console.error('Failed to fetch USDC balance:', error)
    return 0
  }
}

// Deposit USDC - get unsigned transaction from backend
export async function depositUSDC(
  publicKey: string,
  amount: number,
  signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>
): Promise<PrivacyCashTransaction> {
  try {
    // Request deposit from backend
    const response = await fetch(`${API_URL}/api/privacy-cash/deposit-usdc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicKey, amount })
    })
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create deposit transaction')
    }

    return {
      success: true,
      transactionHash: data.transactionHash,
      amount
    }
  } catch (error) {
    console.error('Failed to deposit USDC:', error)
    throw error
  }
}

// Withdraw USDC - get unsigned transaction from backend
export async function withdrawUSDC(
  publicKey: string,
  amount: number,
  recipientAddress: string,
  signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>
): Promise<PrivacyCashTransaction> {
  try {
    // Request withdrawal from backend
    const response = await fetch(`${API_URL}/api/privacy-cash/withdraw-usdc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicKey, amount, recipientAddress })
    })
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create withdraw transaction')
    }

    return {
      success: true,
      transactionHash: data.transactionHash,
      amount
    }
  } catch (error) {
    console.error('Failed to withdraw USDC:', error)
    throw error
  }
}
