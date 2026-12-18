# NOORAY — نوراي

An Arabic (RTL) sunglasses store for the Saudi market. Warm cream and saffron palette, rounded cards, real product
photography, prices in SAR. Built as a complete storefront: catalogue, filters, product pages,
cart, checkout, customer account, and an admin dashboard behind a login.

The demo runs two ways from the same code:

1. **Static demo (what the live link serves).** `public/` is a self-contained site. Catalogue data
   comes from `public/js/data.js`, generated from the same seed the Mongo seeder uses, and orders,
   accounts and newsletter signups persist in the browser (`localStorage`). No server needed.
2. **Full stack.** `server/` is a real Express + Mongoose API with the same routes. Point
   `public/js/config.js` at it (`window.API_BASE = 'https://api.example.com'`) and the exact same
   pages read and write MongoDB. If that API is asleep or unreachable, the front end falls back to
   the seeded data automatically, so the demo never goes dark.

## Demo logins

| Role     | Email             | Password    |
| -------- | ----------------- | ----------- |
| Customer | `demo@nooray.ir`  | `demo1234`  |
| Admin    | `admin@nooray.ir` | `admin1234` |

The admin dashboard lives at `admin.html`. It is a full control panel, not just an order table:

| Panel | What it does |
| ----- | ------------ |
| داشبورد | Revenue, order counts, items sold, average order, low-stock list, five newest orders |
| سفارش‌ها | Every order (seeded + placed in this browser), status change, delete |
| محصولات | Create / edit / delete products: name, slug, category, price, old price, stock, badge, lens, frame, colours, images, features, description, rating, bestseller/new flags |
| دسته‌بندی‌ها | Create / edit / delete categories (a category with products cannot be deleted) |
| شعبه‌ها | Create / edit / delete branches with city, address, phone, hours, map link |
| نظرات مشتریان | Create / edit / delete the reviews shown on product pages |
| مقالات مجله | Create / edit / delete journal posts |
| پیام‌ها | Newsletter and contact messages, mark handled, delete |
| مشتریان | Registered customers |
| تنظیمات سایت | Shop name (Arabic + Latin), tagline, phone, email, address, hours, social links |

Every write is validated (required fields, numbers, unique slugs, existing category/product),
deleting asks for confirmation first, and the panel re-reads the list after each change. Settings
feed the header and footer of every page, so a saved phone number shows up on the storefront
immediately.

## Pages

| File            | What it is                                                              |
| --------------- | ----------------------------------------------------------------------- |
| `index.html`    | Hero, service promises, categories, bestsellers, full catalogue, journal, brand strip, branches, newsletter |
| `shop.html`     | Catalogue with category chips, search and sorting                       |
| `product.html`  | Product detail: gallery, price, colours, quantity, specs, reviews, related |
| `cart.html`     | Cart with quantity controls and totals                                  |
| `checkout.html` | Delivery form, shipping/payment choice, order confirmation              |
| `login.html`    | Login and registration                                                  |
| `account.html`  | Customer profile and order history                                      |
| `admin.html`    | Admin dashboard (login required)                                        |
| `404.html`      | Not-found page                                                          |

## Seeded content

16 sunglasses (men, women, sport, kids, optical), 5 categories, 4 store branches (Riyadh ×2,
Jeddah, Dammam), 3 magazine posts, 12 product reviews, 2 accounts and 3 sample orders.
Prices are in SAR (ر.س), ratings and review counts are per product, branch addresses and phone numbers
are in Saudi format.

## Run it

### Static demo only

```bash
python3 -m http.server 8080 --directory public
# open http://localhost:8080
```

Every page is plain HTML/CSS/JS with relative asset paths, so it also works from a project
subpath such as `https://<user>.github.io/nooray/`.

### Full stack (Express + MongoDB)

```bash
npm install
cp .env.example .env          # MONGODB_URI, DB_NAME, PORT, JWT_SECRET, admin/demo credentials
npm run seed                  # writes the catalogue, branches, posts, reviews, users, sample orders
npm start                     # http://localhost:4000  (site + API)
```

`npm run seed:fresh` drops the collections first.

Environment:

| Variable         | Default                     | Used for                          |
| ---------------- | --------------------------- | --------------------------------- |
| `MONGODB_URI`    | `mongodb://127.0.0.1:27017` | Mongo connection string           |
| `DB_NAME`        | `nooray`                    | Database name                     |
| `PORT`           | `4000`                      | HTTP port                         |
| `JWT_SECRET`     | dev fallback                | Signing customer/admin tokens     |
| `ADMIN_EMAIL`    | `admin@nooray.ir`           | Seeded admin account              |
| `ADMIN_PASSWORD` | `admin1234`                 | Seeded admin password             |
| `DEMO_EMAIL`     | `demo@nooray.ir`            | Seeded customer account           |
| `DEMO_PASSWORD`  | `demo1234`                  | Seeded customer password          |

## API

`server/router.js` is self-contained: it has no top-level side effects, does not connect to Mongo
and does not call `listen()`. Mount it wherever you like:

```js
app.use('/api/nooray', require('./server/router'));
```

Standalone (`server/index.js`) it is mounted at `/api`. **Mount slug: `nooray`.**

| Method | Route                             | Auth  | Purpose                              |
| ------ | --------------------------------- | ----- | ------------------------------------ |
| GET    | `/health`                         | –     | Service + DB status                  |
| GET    | `/home`                           | –     | Everything the home page needs       |
| GET    | `/categories`                     | –     | Categories with product counts       |
| GET    | `/products`                       | –     | `?category=&q=&sort=&limit=&bestseller=` |
| GET    | `/products/:slug`                 | –     | Product + reviews + related          |
| GET    | `/branches`                       | –     | Store branches                       |
| GET    | `/posts`, `/posts/:slug`          | –     | Magazine posts                       |
| GET    | `/reviews?product=`               | –     | Reviews                              |
| POST   | `/newsletter`                     | –     | Subscribe an email                   |
| POST   | `/contact`                        | –     | Contact message                      |
| POST   | `/auth/register`                  | –     | Create a customer                    |
| POST   | `/auth/login`                     | –     | JWT for customer or admin            |
| GET    | `/auth/me`                        | user  | Current profile                      |
| GET    | `/auth/me/orders`                 | user  | My orders                            |
| POST   | `/orders`                         | guest | Create an order (prices re-read from DB) |
| GET    | `/orders/track/:orderNumber`      | –     | Order status                         |
| GET    | `/settings`                       | –     | Site name, phone, address, hours     |
| GET    | `/admin/stats`                    | admin | Revenue, counts, recent orders       |
| GET    | `/admin/orders?status=`           | admin | All orders                           |
| PATCH  | `/admin/orders/:id`               | admin | Change order status                  |
| DELETE | `/admin/orders/:id`               | admin | Remove an order                      |
| GET    | `/admin/messages`                 | admin | Newsletter + contact messages        |
| PATCH  | `/admin/messages/:id`             | admin | Mark a message handled               |
| DELETE | `/admin/messages/:id`             | admin | Remove a message                     |
| GET    | `/admin/customers`                | admin | Registered customers                 |
| GET    | `/admin/settings`                 | admin | Current site settings                |
| PATCH  | `/admin/settings`                 | admin | Update site settings                 |
| GET    | `/admin/{products\|categories\|branches\|posts\|reviews}` | admin | Content lists |
| POST   | `/admin/{collection}`             | admin | Create a content item                |
| PATCH  | `/admin/{collection}/:id`         | admin | Update a content item (slug or id)   |
| DELETE | `/admin/{collection}/:id`         | admin | Delete a content item                |

## Structure

```
server/
  index.js            standalone app (static files + API at /api)
  router.js           self-contained API router, mountable at /api/<slug>
  db.js               Mongo connection (MONGODB_URI + DB_NAME)
  seed.js             the seed: catalogue, branches, posts, reviews, users, orders
  models/             Product, Category, Branch, Post, Review, Order, User, Message, Settings
  routes/             catalog, auth, orders, admin
  middleware/auth.js  JWT sign/verify, requireAuth, requireAdmin
public/
  *.html              pages (RTL, Arabic)
  css/style.css       the whole design system
  js/config.js        API_BASE + API_SLUG (one constant to go live)
  js/store.js         data layer: live API first, seeded data as fallback
  js/data.js          generated from server/seed.js (npm run build:data)
  js/core.js          API client, cart, header/footer, product card
  js/*.js             one script per page
  img/, fonts/        photography and Vazirmatn/Archivo Black
scripts/
  build-static-data.js  regenerates public/js/data.js from the seed
  e2e.js                browser test: browse → cart → checkout → admin
  verify-deployed.js    the same pass against a live URL, plus dashboard CRUD and footer credit
```

## Regenerating the static catalogue

```bash
npm run build:data   # reads server/seed.js, rewrites public/js/data.js
```

## Notes and limits

- **The live demo has no server behind it.** Products, prices, ratings, branches, posts and reviews
  come from the seeded module until the admin panel saves its own version; orders, accounts,
  newsletter signups and panel edits live in the visitor's browser (`localStorage`). Clearing site
  data resets them, and orders are visible only in the admin panel on that same browser.
- Content edited in the dashboard is stored the same way: the seeded catalogue is the fallback,
  the saved version wins, and `window.API_BASE` moves both to MongoDB unchanged.
- Checkout is a demo: no payment is taken. "Paid online" simply records the chosen method.
- Passwords in the static demo are checked client-side against the seeded accounts. The Express
  API uses bcrypt hashes and JWTs.
- Photography is from Pexels (free licence), downloaded into `public/img/`. Product names, prices,
  branches and reviews are fictional demo content.
