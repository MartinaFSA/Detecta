# Project Architecture

## Backend

**Technologies:**

- [Google Official SDK](<https://ai.google.dev/>)
- [Express](<https://expressjs.com/>)
- [Multer](<https://github.com/expressjs/multer>)
- [Nodemon](<https://nodemon.io/>) – Used for development.

## Frontend

**Technologies:**

- [Tailwind CSS](<https://tailwindcss.com/>)
- [PostCSS](<https://postcss.org/>)
- [Autoprefixer](<https://github.com/postcss/autoprefixer>)

---

## ⚙️ How to Use

### Backend Configuration

1. Rename `_env-template.env` to `.env`.
2. Open the `.env` file.
3. Replace the placeholder with your **Google AI Studio API key**.

---

## 🔍 How It Works

The application uses Google's Gemini AI to analyze monthly account statements and identify financial movements.

1. **Upload your statements:** Drop your monthly account summaries into the website and click **"Analizar"**.
2. **Initial AI processing:** Gemini AI processes the first lines of your account summary to identify its structure and relevant information.
3. **File processing:** The backend processes the remaining content, formats the extracted information into JSON, and sorts all transactions chronologically.
4. **Financial analysis:** The structured data is sent to the AI again to analyze the amount of money gained or lost between transactions.
5. **Frontend visualization:** The frontend consumes the processed data and displays the results to the user.
