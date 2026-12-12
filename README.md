# FoodKart

FoodKart is a full-stack food ordering application. Customers can discover food, manage a cart, place and track orders; food partners can manage their menu and incoming orders; administrators can manage users, partners, food, orders, payments, and analytics.

## Features

### Customers

- Register and sign in
- Browse, search, and filter food and restaurants
- View food details and add items to a persistent cart
- Checkout with Cash on Delivery or Razorpay
- View order history, details, and status

### Food partners

- Register and sign in
- Add, edit, and remove food listings, including photos
- View incoming orders and update their status

### Administrators

- Protected admin sign-in and dashboard
- Manage customers, food partners, food listings, and orders
- Review payment details and request refunds
- View and export business analytics
- Update admin profile and password, and sign out other sessions

## Tech stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Recharts
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Integrations:** ImageKit for food photos; Razorpay for online payments
- **Authentication:** JWT-based sessions using HTTP-only cookies

## Repository layout

```text
.
├── backend/
│   ├── scripts/          # Admin account setup
│   └── src/
│       ├── controllers/
│       ├── db/
│       ├── middlewares/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── utils/
└── frontend/
    └── src/
        ├── components/
        ├── context/
        ├── pages/
        ├── services/
        └── utils/
```

## Prerequisites

- Node.js and npm
- MongoDB (local or hosted)
- ImageKit credentials to upload food photos
- Razorpay credentials to accept online payments; Cash on Delivery does not require Razorpay

## Local setup

### 1. Get the code

```bash
git clone https://github.com/mukesh45m/Foodkart.git
cd Foodkart
```

### 2. Configure and start the backend

Install dependencies:

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and set the values:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/foodkart
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_JWT_SECRET=replace-with-a-different-long-random-secret
FRONTEND_URLS=http://localhost:5173,https://foodkart-lemon.vercel.app

ADMIN_NAME=FoodKart Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-unique-password-of-at-least-12-characters

IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

Use unique random values for both JWT secrets. Keep `.env` private and never commit real credentials. `FRONTEND_URLS` accepts comma-separated frontend origins when more than one is needed.

Create the initial admin account using the admin values from `.env`:

```bash
node scripts/createAdmin.js
```

Start the API:

```bash
npm run dev
```

The API listens on `http://localhost:3000`; check `http://localhost:3000/health` to confirm it is running.

### 3. Configure and start the frontend

In another terminal:

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env` and set the local API URL:

```env
VITE_API_URL=http://localhost:3000/api
```

Start the frontend:

```bash
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The backend must allow that origin in `FRONTEND_URLS`.

## API overview

All application endpoints are under `/api`.

| Route     | Purpose                                                               |
| --------- | --------------------------------------------------------------------- |
| `/auth`   | Customer and food partner registration, login, and logout             |
| `/food`   | Browse food and manage partner food listings                          |
| `/cart`   | Manage the signed-in customer's cart                                  |
| `/orders` | Place orders, handle payment verification, and track or update orders |
| `/admin`  | Admin login, management tools, settings, and analytics                |

The health check is `GET /health` (outside the `/api` prefix).

## Useful commands

Run these from the relevant package directory:

```bash
# frontend/
npm run dev
npm run build
npm run lint

# backend/
npm run dev
```

The backend package does not currently define an automated test suite.

## Deployment notes

- Configure the production MongoDB URI, JWT secrets, frontend origins, ImageKit keys, and Razorpay keys in the backend hosting environment.
- Set the frontend's `VITE_API_URL` to the deployed API base URL, including `/api`.
- The Vercel rewrite in `frontend/vercel.json` proxies `/api` requests to `https://foodkart-best.onrender.com`.
- Use HTTPS in production so secure authentication cookies can be set correctly.
