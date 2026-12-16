# FriendsComputer.store

Full-stack e-commerce starter for the FriendsComputer student project: a React storefront and admin panel, a Node.js/Express REST API, a MySQL database, and product images in a private Amazon S3 bucket. It deploys onto the AWS lab architecture (custom VPC, bastion, frontend and backend EC2, RDS, S3, Route 53).

```
friendscomputer-store/
├── backend/          Node.js + Express REST API (port 5000)
├── frontend/         React + Vite storefront and admin panel
├── database/         schema.sql and seed.sql (MySQL 8)
├── sample-images/    14 product images matching seed.sql
└── deployment/       Nginx, PM2, IAM policy, S3 CORS, setup scripts
```

## Features

| Area | What is included |
| --- | --- |
| Storefront | Home page, categories, search, category filter, sort, pagination, product detail with gallery and specifications |
| Accounts | Registration and login with bcrypt password hashing and JWT sessions |
| Cart | Stored in MySQL, quantity update, remove, live stock checks |
| Checkout | Saved delivery addresses, order placement in a database transaction with row locks, test payment |
| Orders | Customer order history and detail; admin list, filter and status updates (cancel returns stock) |
| Admin | Dashboard stats, product create/edit/hide, stock, categories, image upload to S3 with presigned URLs |
| Security | No AWS keys in code (EC2 IAM role), parameterised SQL, Helmet headers, private S3 bucket, admin-only routes |

## 1. Run it on your laptop

Requirements: Node.js 18 or later and MySQL 8 (or MariaDB 10.6+).

```bash
# Database
mysql -u root -p -e "CREATE DATABASE friendscomputer_db;"
mysql -u root -p friendscomputer_db < database/schema.sql
mysql -u root -p friendscomputer_db < database/seed.sql

# Backend
cd backend
cp .env.example .env      # set DB_HOST=127.0.0.1, DB_USER, DB_PASSWORD, JWT_SECRET; leave S3_BUCKET empty
npm install
npm run dev               # http://localhost:5000/api/health

# Frontend (new terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173
```

With `S3_BUCKET` empty, the backend serves images from `sample-images/`, so the store works before S3 is set up. Image upload in the admin panel needs S3.

**Admin login:** `admin@friendscomputer.store` / `Admin@12345`. Change this password in any shared environment.

## 2. Deploy on AWS

Follow the lab guide first (VPC, security groups, EC2, S3, RDS, Route 53). Then:

**Database** (from the backend EC2):

```bash
mysql -h <rds-endpoint> -u admin -p friendscomputer_db < database/schema.sql
mysql -h <rds-endpoint> -u admin -p friendscomputer_db < database/seed.sql
```

**Images** (from the backend EC2, after attaching `fc-backend-s3-role`):

```bash
aws s3 cp sample-images/ s3://friendscomputer-store-images/products/ --recursive
aws s3api put-bucket-cors --bucket friendscomputer-store-images --cors-configuration "{\"CORSRules\": $(cat deployment/aws/s3-cors.json)}"
```

**Backend EC2** (private subnet):

```bash
git clone <your-repo-url> app && cd app
cp backend/.env.example backend/.env && nano backend/.env   # RDS endpoint, fc_app password, JWT secret, bucket
bash deployment/scripts/setup-backend.sh
```

**Frontend EC2** (public subnet):

```bash
git clone <your-repo-url> app && cd app
bash deployment/scripts/setup-frontend.sh <backend-private-ip>
```

Open `http://<frontend-elastic-ip>`, then `http://friendscomputer.store` once Route 53 resolves.

## 3. How product images work

1. The database stores only the S3 key, for example `products/104/front.png`, in `product_images.s3_key`.
2. The API (`backend/src/s3.js`) turns each key into a presigned GET URL that is valid for 1 hour.
3. React renders that URL in an `<img>` tag. The bucket stays private: a plain S3 URL returns AccessDenied.
4. For uploads, the admin panel asks `POST /api/admin/uploads` for a presigned PUT URL, uploads the file straight to S3, then saves the key with `POST /api/admin/products/:id/images`.

## 4. API reference

All paths start with `/api`. 🔒 needs `Authorization: Bearer <token>`; 👑 needs an admin token.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /health | API and database status |
| POST | /auth/register | Create a customer account |
| POST | /auth/login | Log in, returns a JWT |
| GET | /auth/me 🔒 | Current user |
| GET | /categories | Active categories with product counts |
| GET | /products?q=&category=&sort=&page=&limit= | Product list |
| GET | /products/:slugOrId | Product detail with image URLs |
| GET, POST | /cart, /cart/items 🔒 | View cart, add item |
| PATCH, DELETE | /cart/items/:productId 🔒 | Change quantity, remove item |
| GET, POST, DELETE | /addresses, /addresses/:id 🔒 | Delivery addresses |
| POST | /orders 🔒 | Place an order from the cart |
| POST | /orders/:id/pay 🔒 | Test payment (sandbox only) |
| GET | /orders, /orders/:id 🔒 | Order history and detail |
| GET | /admin/stats 👑 | Dashboard numbers |
| GET, POST, PUT | /admin/categories, /admin/categories/:id 👑 | Manage categories |
| GET, POST, PUT, DELETE | /admin/products, /admin/products/:id 👑 | Manage products (DELETE hides) |
| PATCH | /admin/products/:id/stock 👑 | Set stock |
| POST | /admin/uploads 👑 | Presigned S3 upload URL |
| POST | /admin/products/:id/images 👑 | Save an uploaded image key |
| DELETE | /admin/images/:id 👑 | Delete an image from S3 and the database |
| GET, PATCH | /admin/orders, /admin/orders/:id/status 👑 | List orders, update status |

## 5. Ideas for extending the project

- Replace the test payment with a real gateway sandbox (Razorpay or Stripe) and verify payments server-side through a webhook.
- Add automated tests (Jest + Supertest for the API, Vitest for React).
- Serve images through CloudFront and add HTTPS with ACM.
- Add product reviews, wishlists or coupon codes.

## Security notes

- Never commit `.env`, `.pem` files, database passwords, JWT secrets or AWS keys. `.gitignore` already excludes them.
- The backend gets AWS access from the EC2 IAM role only.
- Never store card numbers or CVV in the database.
