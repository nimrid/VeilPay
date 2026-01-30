import pkg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pkg

const pool = new Pool({
  connectionString: process.env.VITE_DB_URL,
})

// Initialize database schema
export async function initializeDatabase() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS checkouts (
        id SERIAL PRIMARY KEY,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        address VARCHAR(500) NOT NULL,
        checkout_url TEXT NOT NULL,
        product_id VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    await pool.query(`
      CREATE TABLE IF NOT EXISTS private_transactions (
        id SERIAL PRIMARY KEY,
        checkout_id INTEGER REFERENCES checkouts(id),
        product_price DECIMAL(10, 2) NOT NULL,
        deposit_amount DECIMAL(10, 2),
        deposit_tx_hash VARCHAR(255),
        withdrawal_tx_hash VARCHAR(255),
        merchant_wallet VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)
    console.log('Database schema initialized')
  } catch (error) {
    console.error('Failed to initialize database:', error)
    throw error
  }
}

export async function saveCheckout(checkoutData) {
  try {
    const { firstName, lastName, email, address, checkoutUrl, productId } = checkoutData

    const result = await pool.query(
      `INSERT INTO checkouts (first_name, last_name, email, address, checkout_url, product_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, created_at`,
      [firstName, lastName, email, address, checkoutUrl, productId]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Failed to save checkout:', error)
    throw error
  }
}

export async function createPrivateTransaction(transactionData) {
  try {
    const { checkoutId, productPrice, merchantWallet } = transactionData

    const result = await pool.query(
      `INSERT INTO private_transactions (checkout_id, product_price, merchant_wallet, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id`,
      [checkoutId, productPrice, merchantWallet]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Failed to create private transaction:', error)
    throw error
  }
}

export async function updatePrivateTransaction(transactionId, updates) {
  try {
    const { depositAmount, depositTxHash, withdrawalTxHash, status } = updates

    const result = await pool.query(
      `UPDATE private_transactions 
       SET deposit_amount = COALESCE($1, deposit_amount),
           deposit_tx_hash = COALESCE($2, deposit_tx_hash),
           withdrawal_tx_hash = COALESCE($3, withdrawal_tx_hash),
           status = COALESCE($4, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [depositAmount, depositTxHash, withdrawalTxHash, status, transactionId]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Failed to update private transaction:', error)
    throw error
  }
}

export default pool
