export async function getShopifyToken(): Promise<string> {
  const apiUrl = import.meta.env.VITE_API_URL

  if (!apiUrl) {
    throw new Error('Missing API URL in environment variables')
  }

  try {
    const response = await fetch(`${apiUrl}/api/shopify/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      throw new Error(`Token request failed: ${response.statusText}`)
    }

    const data = await response.json()
    return data.access_token
  } catch (error) {
    console.error('Failed to get Shopify token:', error)
    throw error
  }
}
