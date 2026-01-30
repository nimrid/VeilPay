export interface Product {
  id: string
  title: string
  media: Array<{ url: string; altText?: string }>
  priceRange: {
    min: { amount: number; currency: string }
    max: { amount: number; currency: string }
  }
  rating?: { rating: number; count: number }
  description: string
  variants: Array<{
    id: string
    price: { amount: number; currency: string }
    availableForSale: boolean
    options: Array<{ name: string; value: string }>
  }>
}

export async function searchProducts(query: string, token: string): Promise<Product[]> {
  const apiUrl = import.meta.env.VITE_API_URL

  if (!apiUrl) {
    throw new Error('Missing API URL in environment variables')
  }

  try {
    const response = await fetch(`${apiUrl}/api/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, token }),
    })

    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`)
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error('Failed to search products:', error)
    throw error
  }
}
