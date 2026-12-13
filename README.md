<div align="center">

<img src="public/alibooks/icon/logo.webp" alt="Ali Books logo" width="110"/>

# 🛠️ Ali Books — Admin Dashboard

**The control room of the Ali Books store.**
Manage books, categories, orders and customers from one simple web dashboard.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

</div>

---

## ✨ What is this?

This is the **admin panel** of the Ali Books project. The store owner uses it to run the shop. Every change made here, such as a new book, an updated price or a completed order, **shows up in the mobile app right away**, because both use the same Supabase database.

| Part | What it does |
|---|---|
| 📱 **alibooks** | The Android app for customers |
| 🛠️ **alibooks-admin** *(this repo)* | The web dashboard for the store owner |
| 🌐 **alibooks-landingpage** | The website where people download the app |

---

## 🎯 Features

### 📊 Dashboard
See the store at a glance: **revenue**, **total orders**, orders that **need action**, number of **customers** and **books**. It also shows a chart of orders from the last 7 days, an order status breakdown, recent orders, and books per category.

### 📚 Books
- Add, edit and delete books (title, author, price, cover image, category, …)
- Manage **categories** with their own images
- Images are stored in Supabase Storage

### 📦 Orders
- See every order with its items, customer and shipping address
- Order status: 🔵 **Pending Payment** → 🟡 **Processing** (paid) → 🟢 **Completed**, or 🔴 **Cancelled** / ⚪ **Expired**
- Payments are confirmed by Midtrans, so an order can never be marked as paid by hand
- Orders that were paid after being cancelled are flagged for a manual refund
- Mark an order as completed with a confirmation dialog

### 👥 Customers
- List of all registered customers
- **Delete** a customer account. Their addresses, wishlist, orders and profile photo are removed too.

---

## 🛠️ Tech Stack

- **[Next.js](https://nextjs.org)** (App Router) + **React** + **TypeScript**
- **[Tailwind CSS](https://tailwindcss.com)** for styling
- **[Supabase](https://supabase.com)** for the database, auth and storage

---

## 📁 Project Structure

```
alibooks-admin/
├── app/
│   └── (admin)/
│       ├── page.tsx         # Dashboard: summary & charts
│       ├── books/           # Book list, add, edit
│       ├── orders/          # Order list & detail
│       └── customers/       # Customer list & delete
├── components/              # Reusable UI (Sidebar, BookForm, buttons, …)
├── lib/
│   ├── supabase/            # Supabase clients (browser, server, admin)
│   ├── images.ts            # Image URL helpers
│   └── orders.ts            # Order types & status labels
├── supabase/
│   ├── functions/           # Edge Functions for Midtrans payments
│   └── migrations/          # SQL files that build the database
└── public/                  # Static images
```

---

## 🚀 Getting Started

### 1. What you need
- [Node.js](https://nodejs.org) 20 or newer
- A [Supabase](https://supabase.com) project

### 2. Install packages

```bash
npm install
```

### 3. Set up environment variables

Create a file named **`.env.local`** in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

You can find these values in the Supabase dashboard → **Project Settings** → **API**.

> 🔒 `.env.local` is already in `.gitignore`. **Never commit it.** The `service_role` key has full access to the database.

### 4. Set up the database

Open the Supabase **SQL Editor** and run each file in `supabase/migrations/` **in order**:

| File | What it creates |
|---|---|
| `0001_customers.sql` | Customers table + auto-create on sign up |
| `0002_books.sql` | Books table |
| `0002_wishlists.sql` / `0003_wishlists_fix.sql` | Wishlist table |
| `0004_categories_addresses_storage.sql` | Categories, addresses, image storage |
| `0005_orders.sql` | Orders + cancel function |
| `0006_profile_edit.sql` | Profile photo & profile editing |
| `0007_midtrans_payment.sql` | Midtrans payment columns & new order statuses |

More details are in [`supabase/README.md`](supabase/README.md).

### 5. Run it

```bash
npm run dev
```

Open **http://localhost:3000** and you will land on the dashboard. 🎉

---

## 📜 Available Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run lint` | Check the code with ESLint |

---

## ⚠️ Security Note

This dashboard **does not have an admin login yet**, and it uses the `service_role` key on the server. Run it **locally only**, or add authentication before you deploy it to the internet.

---

<div align="center">

Made with 💚 for **Ali Books**

</div>
