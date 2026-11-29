# E-Commerce API

A modular REST API built with Node.js, Express, and Mongoose. Responses use the
shape `{ "success": true|false, "message": "...", "data": ... }`.

## Requirements and setup

- Node.js 18+
- MongoDB configured as a replica set (including a single-node replica set for
  local development). Checkout uses a MongoDB transaction to atomically reserve
  stock, create the order, and clear the cart.

```powershell
npm install
Copy-Item .env.example .env
# Set MONGODB_URI and a long random JWT_SECRET in .env.
npm run dev
```

The API listens on port `5000` by default. `GET /health` checks that the
application process is responding.

To load an administrator and sample products, set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in `.env`, then run:

```powershell
npm run seed
```

The seed command creates/promotes the configured email to admin and inserts
sample products only when they do not already exist. Change the example admin
password before using the seed command outside development.

## Authentication and authorization

- `POST /api/auth/register` creates a customer account. The public endpoint
  never accepts a role from the request body.
- `POST /api/auth/login` returns a signed JWT.
- Include `Authorization: Bearer <token>` on protected requests.
- Product writes and order status changes require the `admin` role.
- Cart operations, order creation, and own-order history require `customer`.

### Register and log in

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Taylor Customer","email":"taylor@example.com","password":"SecurePass123"}'

curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"taylor@example.com","password":"SecurePass123"}'
```

Copy the returned token into `TOKEN` (or replace `$TOKEN` in the following
examples with the token string). For administrator calls, log in with the
seeded administrator account.

## API

### Products

| Method and path | Access | Description |
| --- | --- | --- |
| `POST /api/products` | Admin | Create a product |
| `GET /api/products` | Public | Search, filter, and paginate products |
| `GET /api/products/:id` | Public | Get one product |
| `PUT /api/products/:id` | Admin | Update product fields |
| `DELETE /api/products/:id` | Admin | Delete a product |

Product fields: `name`, `description`, `price`, `category`, `stock`, and
`imageUrl`. Price must be greater than zero; stock must be a non-negative
integer. Product list query parameters are `search`, `category`, `minPrice`,
`maxPrice`, `page` (default `1`), and `limit` (default `10`, maximum `100`).
Search matches name and description without case sensitivity; category matching
is also case-insensitive.

```bash
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Desk Lamp","description":"Adjustable LED lamp","price":32.5,"category":"Home","stock":12,"imageUrl":"https://example.com/lamp.jpg"}'

curl "http://localhost:5000/api/products?search=lamp&category=home&minPrice=10&page=1&limit=5"
curl http://localhost:5000/api/products/PRODUCT_ID
curl -X PUT http://localhost:5000/api/products/PRODUCT_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"price":29.99,"stock":10}'
curl -X DELETE http://localhost:5000/api/products/PRODUCT_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Cart

| Method and path | Access | Description |
| --- | --- | --- |
| `POST /api/cart` | Customer | Add a product; repeated adds merge quantities |
| `GET /api/cart` | Customer | Get populated cart and server-calculated total |
| `PUT /api/cart/:productId` | Customer | Set an item's quantity |
| `DELETE /api/cart/:productId` | Customer | Remove an item |

Cart writes accept quantities only; all prices are read from the database.
Adding or changing a quantity above current stock returns `400`.

```bash
curl -X POST http://localhost:5000/api/cart \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"productId":"PRODUCT_ID","quantity":2}'
curl http://localhost:5000/api/cart -H "Authorization: Bearer $TOKEN"
curl -X PUT http://localhost:5000/api/cart/PRODUCT_ID \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"quantity":3}'
curl -X DELETE http://localhost:5000/api/cart/PRODUCT_ID \
  -H "Authorization: Bearer $TOKEN"
```

### Orders

| Method and path | Access | Description |
| --- | --- | --- |
| `POST /api/orders` | Customer | Place an order from the current cart |
| `GET /api/orders/my-orders` | Customer | List only the authenticated customer's orders |
| `PATCH /api/orders/:id/status` | Admin | Advance an order status |

Checkout rejects an empty cart and checks/decrements each product's stock
atomically. If any product is unavailable, the transaction rolls back every
stock change. Order item names and prices are snapshots taken from the database;
the total is calculated by the server. Successful checkout clears the cart.
Statuses advance only `Pending` → `Processing` → `Shipped` → `Delivered`.

```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Authorization: Bearer $TOKEN"
curl http://localhost:5000/api/orders/my-orders \
  -H "Authorization: Bearer $TOKEN"
curl -X PATCH http://localhost:5000/api/orders/ORDER_ID/status \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"Processing"}'
```

## Error behavior

Validation errors and invalid MongoDB IDs return `400`; missing/invalid
authentication returns `401`; insufficient role returns `403`; missing
resources return `404`; duplicate email and conflicting order transitions
return `409`. All error bodies have `success: false` and `data: null`.
