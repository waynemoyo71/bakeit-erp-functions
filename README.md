# 🏭 BakeIt Enterprise ERP - Azure Functions

A serverless Enterprise Resource Planning (ERP) system for bakery management built with Azure Functions and Firebase.

## ✨ Features

- **Authentication**: Secure login with role-based access (admin, manager, staff)
- **Stock Management**: Add, update, receive, and dispatch inventory items
- **Multi-Warehouse**: Support for multiple warehouse locations (MAIN, STORE1, STORE2)
- **Production Tracking**: Record and monitor production jobs
- **Low Stock Alerts**: Automatic notifications for low inventory
- **Reporting**: Comprehensive audit logs and transaction history
- **Scalable**: Azure Functions auto-scaling and serverless architecture

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Azure Functions Core Tools 4.x
- Azure CLI
- Firebase project with Firestore database

### Installation

```bash
# Clone the repository
git clone https://github.com/waynemoyo71/bakeit-erp-functions.git
cd bakeit-erp-functions

# Install dependencies
npm install

# Build TypeScript
npm run build
```

### Configuration

1. **Set up Firebase credentials** in `local.settings.json`:

```json
{
  "Values": {
    "FIREBASE_PROJECT_ID": "your-project-id",
    "FIREBASE_STORAGE_BUCKET": "your-bucket.appspot.com",
    "FIREBASE_DATABASE_URL": "https://your-project-id.firebaseio.com",
    "FIREBASE_API_KEY": "your-api-key",
    "FIREBASE_AUTH_DOMAIN": "your-project-id.firebaseapp.com"
  }
}
```

2. **Set up Firestore** in Firebase Console:
   - Create collections: `warehouses/{warehouse}/stock`
   - Create collections: `warehouses/{warehouse}/production`
   - Create collection: `reports`

### Local Development

```bash
# Start the functions locally
npm start

# In another terminal, test endpoints
curl -X POST http://localhost:7071/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@bakeit.com","password":"password123"}'
```

## 📡 API Endpoints

### Authentication

#### `POST /api/login`
Authenticate user and get token.

**Request:**
```json
{
  "email": "admin@bakeit.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "user": {
    "uid": "user-123",
    "email": "admin@bakeit.com",
    "role": "admin"
  },
  "token": "custom-token"
}
```

### Stock Management

#### `POST /api/addStock`
Add new stock item.

**Request:**
```json
{
  "itemName": "Flour",
  "quantity": 100,
  "warehouse": "MAIN",
  "user": "admin@bakeit.com"
}
```

#### `GET /api/getStock?warehouse=MAIN`
Retrieve all stock items for a warehouse.

#### `POST /api/receiveStock`
Increase stock quantity.

**Request:**
```json
{
  "id": "item-id",
  "quantity": 50,
  "warehouse": "MAIN",
  "itemName": "Flour",
  "user": "admin@bakeit.com"
}
```

#### `POST /api/dispatchStock`
Decrease stock quantity.

**Request:**
```json
{
  "id": "item-id",
  "quantity": 30,
  "warehouse": "MAIN",
  "itemName": "Flour",
  "user": "manager@bakeit.com"
}
```

#### `PUT /api/updateStock`
Update stock directly.

**Request:**
```json
{
  "id": "item-id",
  "quantity": 75,
  "warehouse": "MAIN"
}
```

### Production

#### `POST /api/recordProduction`
Record a production batch.

**Request:**
```json
{
  "jobCard": "JC-2024-001",
  "plan": "PLAN-001",
  "quantity": 500,
  "warehouse": "MAIN",
  "user": "operator@bakeit.com"
}
```

#### `GET /api/getProduction?warehouse=MAIN&limit=50`
Retrieve production records.

### Reporting

#### `GET /api/getReports?warehouse=MAIN&type=STOCK_ADD&limit=50`
Retrieve audit logs and reports.

**Query Parameters:**
- `warehouse` (optional): Filter by warehouse
- `type` (optional): Filter by report type (STOCK_ADD, RECEIVE, DISPATCH, PRODUCTION)
- `limit` (optional): Number of records (default: 50)

#### `GET /api/checkLowStock?warehouse=MAIN&threshold=5`
Check items with low inventory.

## 🔧 Deployment

### Deploy to Azure

```bash
# Using the deployment script
bash deploy.sh

# Or manually
az login
func azure functionapp publish <function-app-name>
```

### Environment Setup

Set environment variables in Azure Portal:

1. Go to your Function App
2. Settings → Configuration → Application settings
3. Add the Firebase credentials

## 📊 Project Structure

```
bakeit-erp-functions/
├── src/
│   ├── functions/
│   │   ├── auth.ts          # Authentication
│   │   ├── stock.ts         # Stock management
│   │   ├── production.ts    # Production tracking
│   │   └── reports.ts       # Reporting
│   ├── utils/
│   │   ├── firebase.ts      # Firebase initialization
│   │   └── types.ts         # TypeScript interfaces
│   └── index.ts             # Exports
├── dist/                    # Compiled JavaScript
├── package.json
├── tsconfig.json
├── local.settings.json
├── deploy.sh
└── README.md
```

## 🔐 Security

- Firebase Authentication for user verification
- Role-based access control (RBAC)
- Function-level authorization
- Secure environment variables
- CORS enabled for frontend integration

## 📝 Report Types

- `STOCK_ADD`: New stock added
- `RECEIVE`: Stock received from supplier
- `DISPATCH`: Stock dispatched to store/production
- `PRODUCTION`: Production batch recorded

## 🛠️ Development

```bash
# Watch mode
npm run watch

# Test
npm test

# Format
npm run lint
```

## 📄 License

MIT

## 👤 Author

waynemoyo71

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

For issues and questions, please open a GitHub issue.
