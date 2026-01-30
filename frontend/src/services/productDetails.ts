export interface ProductDetails {
  id: string
  description: string
  uniqueSellingPoint: string
  topFeatures: string[]
  techSpecs: string[]
  rating?: { rating: number; count: number }
  options: Array<{
    name: string
    values: Array<{ value: string; availableForSale: boolean }>
  }>
  variants: Array<{
    id: string
    displayName: string
    price: { amount: number; currency: string }
    availableForSale: boolean
    media: Array<{ url: string; altText?: string }>
    shop: { name: string; onlineStoreUrl: string }
    checkoutUrl: string
    rating?: { rating: number; count: number }
  }>
  featuredVariantMedia: Array<{ url: string; altText?: string }>
  attributes: Array<{ name: string; values: string[] }>
}

export async function getProductDetails(
  productId: string,
  token: string
): Promise<ProductDetails> {
  const apiUrl = (import.meta as any).env.VITE_API_URL

  if (!apiUrl) {
    throw new Error('Missing API URL in environment variables')
  }

  try {
    const response = await fetch(`${apiUrl}/api/product-details`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId, token }),
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch product details: ${response.statusText}`)
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error('Failed to get product details:', error)
    throw error
  }
}
