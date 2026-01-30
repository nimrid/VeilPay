# Solana Shopping Agent

A full-stack application that combines a shopping assistance with Solana blockchain integration and privacy-preserving payments. Users can search for products through a conversational like interface, view detailed product information, and complete purchases using private Solana transactions.

## Features

- **A Shopping Assistant**: Conversational interface for product discovery and recommendations
- **Shopify Integration**: Search and retrieve product details from Shopify's catalog
- **Solana Wallet Integration**: Connect Phantom or Solflare wallets for blockchain transactions
- **Privacy-Preserving Payments**: private transactions using Privacy Cash for enhanced privacy
- **Product Details**: Comprehensive product information including specs, ratings, and variants

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and optimized builds
- **Solana Wallet Adapter** for wallet integration
- **CSS Modules** for component styling

### Backend
- **Node.js** with Express.js
- **Solana Web3.js** for blockchain interactions
- **Privacy Cash** for private transactions
- **PostgreSQL** for data persistence
- **CORS** enabled for frontend communication

## Project Structure

```
.
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── services/        # API and blockchain services
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── backend/                  # Express backend server
│   ├── server.js            # Main server file
│   ├── db.js                # Database initialization and queries
│   ├── package.json
│   └── cache/               # Local cache for API responses
├── .env.example             # Root environment template
├── package.json             # Root package configuration
└── README.md                # This file
```

## Prerequisites

- **Node.js** 18+ and npm
- **PostgreSQL** 12+ (for data persistence)
- **Solana CLI** (optional, for wallet management)
- **Shopify API credentials** (Client ID and Secret)
- **Solana RPC endpoint** (Devnet or Mainnet)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd VeilPay
```

### 2. Install Root Dependencies

```bash
npm install
```

### 3. Set Up Backend

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:

```bash
cp .env.example .env
```

Edit `backend/.env` with your configuration:

```env
PORT=3001
SOLANA_RPC_URL= use mainnet rpc of choice
SOLANA_PRIVATE_KEY=your_private_key_here, generate one or get from your wallet address, never disclose to anyone or upload
SHOPIFY_CLIENT_ID=your_client_id_here
SHOPIFY_CLIENT_SECRET=your_client_secret_here, 
--get both from [text](https://dev.shopify.com/dashboard/)
VITE_DB_URL = use neon db, passing in the connection string or a postgreSQL db of your choice
```

### 4. Set Up Frontend

```bash
cd frontend
npm install
```

Create a `.env` file in the `frontend/` directory:

```bash
cp .env.example .env
```

Edit `frontend/.env` with your configuration:

```env
VITE_API_URL=http://localhost:3001
VITE_SOLANA_NETWORK=mainnet rpc
VITE_SOLANA_RPC_URL=https://api.mainnet.solana.com
VITE_SHOPIFY_CLIENT_ID=your_client_id_here
VITE_PRIVACY_CASH_ENABLED=true
```

### 5. Set Up Database

Ensure PostgreSQL is running, then create the database:

```bash
createdb solana_shopping_agent
```

The backend will automatically initialize the database schema on startup.

## Running the Application

### Development Mode

**Terminal 1 - Backend:**

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:3001`

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:5173`

### Production Mode

**Backend:**

```bash
cd backend
npm start
```

**Frontend:**

```bash
cd frontend
npm run build
npm run preview
```

## API Endpoints

### Authentication
- `POST /api/shopify/token` - Get Shopify access token

### Product Search & Details
- `POST /api/search` - Search products with optional price filtering
- `POST /api/product-details` - Get detailed product information

### Checkout
- `POST /api/checkout` - Create optional traditional Shopify checkout
- `POST /api/private-payment` - Initiate private Solana payment

### Private Payments
- `POST /api/private-payment/deposit` - Confirm deposit transaction
- `POST /api/private-payment/withdraw` - Confirm withdrawal transaction

### Privacy Cash
- `POST /api/privacy-cash/balance` - Get private USDC balance
- `POST /api/privacy-cash/deposit-usdc` - Deposit USDC to Privacy Cash pool
- `POST /api/privacy-cash/withdraw-usdc` - Withdraw USDC from Privacy Cash

## Environment Variables

### Backend (.env)

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `SOLANA_RPC_URL` | Solana RPC endpoint | `https://api.devnet.solana.com` |
| `SOLANA_PRIVATE_KEY` | Solana wallet private key | Base58 encoded key |
| `SHOPIFY_CLIENT_ID` | Shopify API client ID | From Shopify Partner Dashboard |
| `SHOPIFY_CLIENT_SECRET` | Shopify API secret | From Shopify Partner Dashboard |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `solana_shopping_agent` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | Your password |

### Frontend (.env)

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:3001` |
| `VITE_SOLANA_NETWORK` | Solana network | `devnet` or `mainnet-beta` |
| `VITE_SOLANA_RPC_URL` | Solana RPC endpoint | `https://api.devnet.solana.com` |
| `VITE_SHOPIFY_CLIENT_ID` | Shopify client ID | From Shopify Partner Dashboard |
| `VITE_PRIVACY_CASH_ENABLED` | Enable privacy features | `true` or `false` |

## Getting Credentials

### Shopify API Credentials

1. Go to [Shopify Partner Dashboard](https://dev.shopify.com/dashboard/)
2. Create a new app or select existing one
3. Navigate to API credentials
4. Copy Client ID and Client Secret
5. Add to your `.env` files

### Solana Private Key

1. Create a Solana wallet using Phantom or Solflare
2. Export the private key (keep it secure)
3. Add to `backend/.env` as `SOLANA_PRIVATE_KEY`

### PostgreSQL Setup

```bash
# Create database
createdb solana_shopping_agent

# Connect to database
psql solana_shopping_agent

# Database will be initialized automatically on backend startup
```

## Development Workflow

1. **Frontend Development**: Changes in `frontend/src/` will hot-reload
2. **Backend Development**: Use `npm run dev` for auto-restart on file changes
3. **Database Changes**: Modify `backend/db.js` and restart the backend
4. **Environment Changes**: Update `.env` files and restart the respective service

## Troubleshooting

### Backend won't start
- Ensure PostgreSQL is running: `brew services start postgresql` (macOS)
- Check `.env` file has all required variables
- Verify port 3001 is not in use: `lsof -i :3001`

### Frontend won't connect to backend
- Verify backend is running on `http://localhost:3001`
- Check `VITE_API_URL` in `frontend/.env`
- Ensure CORS is properly configured in `backend/server.js`

### Wallet connection issues
- Ensure Phantom or Solflare extension is installed
- Check network is set to Devnet in wallet settings
- Verify `VITE_SOLANA_NETWORK` matches wallet network

### Database connection errors
- Verify PostgreSQL is running
- Check database credentials in `backend/.env`
- Ensure database exists: `createdb solana_shopping_agent`

## Security Considerations

- **Never commit `.env` files** to version control
- **Keep private keys secure** - use environment variables only
- **Use HTTPS in production** - update CORS origin accordingly
- **Validate all user inputs** on both frontend and backend
- **Implement rate limiting** for API endpoints in production
- **Use environment-specific configurations** for different deployments

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes and test thoroughly
3. Commit with clear messages: `git commit -m "Add feature description"`
4. Push to your branch: `git push origin feature/your-feature`
5. Open a pull request

## License

This project is licensed under the MIT License - see LICENSE file for details.

## Support

For issues, questions, or contributions, please open an issue on the repository or contact the development team.
