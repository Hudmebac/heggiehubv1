# HeggieHub

Welcome to HeggieHub, Craig Heggie's personal website and project showcase. This application is built using modern web technologies to provide a dynamic and engaging user experience.

## Overview

HeggieHub serves as a central place to:
- Showcase personal projects ("Features") and useful web tools ("Useful Tools").
- Display a personal photo gallery.
- Feature a dynamic, AI-enhanced biography.
- Provide an administrative interface for content management.

## Technologies Used

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **UI Library**: [React](https://reactjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [ShadCN UI](https://ui.shadcn.com/)
- **AI Integration**: [Genkit](https://firebase.google.com/docs/genkit) (using Google AI)
- **Database & Storage**: [Firebase Firestore](https://firebase.google.com/docs/firestore) & [Firebase Storage](https://firebase.google.com/docs/storage)
- **Deployment**: Likely Netlify (based on project URLs)

## Core Features

- **Theme Toggle**: Switch between light and dark modes. User preference is saved.
- **AI-Enhanced Bio**: The biography section dynamically cycles through various descriptions, some potentially enhanced by AI (though the current implementation uses a static list and cycles client-side). An AI flow (`enhance-bio`) exists to fetch and enhance a LinkedIn bio.
- **Project Showcase**: Separate sections for "Features" (personal apps) and "Useful Tools" (external web tools), displayed in alphabetical order using responsive cards with icons, descriptions, tags, and links.
- **Gallery**: Displays images uploaded via the admin section. Includes a dedicated gallery page and a preview section on the homepage.
- **Jukebox**: Placeholder section for future music integration.
- **Admin Section**: Accessible via `/admin` with an email address. Only one email is allowed. The page stores a SHA-256 hash of that email, not the email itself.

## Getting Started

### Prerequisites

- Node.js (v18 or later recommended)
- npm or yarn

### Environment Variables

Create a `.env.local` file in the root directory and add the following variables:

```env
# Firebase Configuration (Get these from your Firebase project settings)
NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID

# Google Generative AI API Key (For Genkit)
# Get this from Google AI Studio: https://aistudio.google.com/app/apikey
GOOGLE_GENAI_API_KEY=YOUR_GOOGLE_AI_API_KEY
```

**Important:** Obtain Firebase credentials by setting up a Firebase project. Get the Google GenAI API key from Google AI Studio.

### Installation

1.  Clone the repository:
    ```bash
    git clone <repository-url>
    cd heggie-app
    ```
2.  Install dependencies:
    ```bash
    npm install
    # or
    yarn install
    ```

### Running the Development Server

1.  Start the Next.js development server:
    ```bash
    npm run dev
    # or
    yarn dev
    ```
    The application will be available at `http://localhost:9002`.

2.  (Optional) Start the Genkit development server for AI flow testing:
    ```bash
    npm run genkit:dev
    ```
    This runs the Genkit development UI, typically accessible at `http://localhost:4000`.

## Admin Access

- Navigate to `/admin`.
- Enter the allowed email address, or the short number. The field says "Enter Email Address", but the number works there too.
- The email address shows the word **DOBBER** on the page. The number only opens the page, with no word.
- Both values are kept as SHA-256 hashes on the server. Neither value is in the code or sent to the browser.
- The page shows a list of every project and tool, with **Edit**, **Delete** and **Add entry**.
- A change shows on the home page on the next visit.

## Where the content is stored

The 40 starting entries live in `src/data/projects.ts`. On the first visit, they are copied into a store, and from then on the store is the source of truth.

- On Netlify: the store is [Netlify Blobs](https://docs.netlify.com/blobs/overview/), so every visitor sees the same content. No account or key is needed.
- On a local machine: the store is `.data/entries.json`. That file is ignored by git, so local edits never reach the live site.
- Screenshots go to the same store. The form uploads the file and keeps a short path, and the site serves it from `/api/shots/<key>`. PNG, JPG or WebP, up to 5 MB.
- The first picture is the cover. **Use as cover** in the form points the card at another picture.
- The file is deleted when a picture leaves the entry and the entry is saved, when it is uploaded but never saved, and when the entry is deleted.
- **Check for unused files** in the admin page lists uploaded pictures that no entry uses, such as a picture uploaded and then cancelled. Only files older than one hour are listed, so a picture inside an open form is safe. The check does nothing when the entry list cannot be read. Press the button again to delete the files.

Every save is read back from the store. If the write is not there, the admin page says **Not saved**, and the form stays open. A local save shows "Saved on this machine only", so it is never mistaken for a live change.

The sign-in cookie is signed with a key that is made once and kept in the store. The allowed email is kept as a SHA-256 hash and is never sent to the browser.

The admin page also keeps a signed token for the visit and sends it with each request. A page inside a frame can lose the cookie, and the token then keeps the page open. If the page still cannot open, it says so instead of returning to the login form with no message.

Both values must be set in the environment. If a value is not set, that way in is closed, so the admin page cannot be opened with it.

To use a different email, set `ADMIN_EMAIL_HASH` to the SHA-256 of the new address, lowercased. To change the number, set `ADMIN_CODE_HASH` to the SHA-256 of the new number:

```bash
printf '%s' 'someone@example.com' | shasum -a 256
```

## Project Structure

- `src/app/`: Next.js App Router pages and layouts.
- `src/components/`: Reusable React components (including ShadCN UI).
- `src/data/`: Static data like project definitions.
- `src/lib/`: Utility functions and Firebase initialization.
- `src/hooks/`: Custom React hooks.
- `src/types/`: TypeScript type definitions.
- `src/ai/`: Genkit configuration and AI flows.
- `src/services/`: External service integrations (e.g., LinkedIn).
- `public/`: Static assets.
