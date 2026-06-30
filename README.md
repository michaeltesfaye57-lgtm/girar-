# GIRAR IMPORT 🪑✨

> Premium imported furniture, electronics & home goods — sourced from Dubai, Turkey & Europe, delivered to Ethiopia.

## Live URLs (after deployment)

| Page | URL |
|------|-----|
| Home | `https://your-domain.vercel.app/` |
| Book Appointment | `https://your-domain.vercel.app/booking` |
| Admin Dashboard | `https://your-domain.vercel.app/admin` |

---

## Tech Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Styling:** Tailwind CSS (CDN), Custom CSS
- **3D Graphics:** Three.js
- **Icons:** Phosphor Icons
- **Database:** Firebase Firestore (Realtime)
- **Deployment:** Vercel

---

## Project Structure

```
GERAR IMPORT/
├── girar_import_upgraded.html   # Main landing page  → served at /
├── girar_booking.html           # Booking form        → served at /booking
├── girar_admin_dashboard.html   # Admin dashboard     → served at /admin
├── css/
│   ├── girar_home.css           # Home page styles
│   ├── girar_admin.css          # Admin dashboard styles
│   └── girar_booking.css        # Booking form styles
├── js/
│   ├── girar_home.js            # Home page logic (3D, scrolling, carousel)
│   ├── girar_admin.js           # Admin auth + Firebase listener
│   └── girar_booking.js         # Booking form Firebase submission
├── vercel.json                  # Vercel routing & headers config
└── .gitignore
```

---

## Deploying to Vercel

### Option 1 — Via GitHub (Recommended)

1. Create a new GitHub repository.
2. Push this project:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/girar-import.git
   git push -u origin main
   ```
3. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import the GitHub repo.
4. Vercel auto-detects a static site — click **Deploy**. Done! 🚀

### Option 2 — Via Vercel CLI

```bash
npm install -g vercel
vercel
```
Follow the prompts. Vercel will give you a live URL instantly.

---

## Admin Access

- **URL:** `/admin`
- **Password:** Stored securely in the frontend (change before production)

## Firebase

The app uses Firebase Firestore in **Compat mode** via CDN.  
Bookings submitted on `/booking` appear in real-time on `/admin`.

### Firestore Security Rules

Since the application handles authentication locally without Firebase Auth, you need to configure your Firestore Database Rules to allow public read/write access to the `bookings` collection.

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project, and click **Firestore Database** in the left menu.
3. Click the **Rules** tab at the top.
4. Replace the rules with the following configuration (also saved in [firestore.rules](file:///c:/Users/Tesfaye/Videos/GERAR%20IMPORT/firestore.rules)):
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /bookings/{document} {
         allow read, write: if true;
       }
     }
   }
   ```
5. Click **Publish**.
