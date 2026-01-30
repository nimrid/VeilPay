export interface CheckoutData {
  firstName: string
  lastName: string
  email: string
  address: string
  checkoutUrl: string
  productId: string
}

export interface CheckoutResponse {
  success: boolean
  checkoutId: number
  createdAt: string
  checkoutUrl: string
}

export async function submitCheckout(data: CheckoutData): Promise<CheckoutResponse> {
  const apiUrl = import.meta.env.VITE_API_URL

  if (!apiUrl) {
    throw new Error('Missing API URL in environment variables')
  }

  try {
    const response = await fetch(`${apiUrl}/api/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      throw new Error(`Checkout failed: ${response.statusText}`)
    }

    const result = await response.json()
    return result
  } catch (error) {
    console.error('Failed to submit checkout:', error)
    throw error
  }
}
