# Backend
Tools:
Google official SDK
Express
Multer
Nodemon: Used for development

# Frontend
Tools:
Tailwindcss
Postcss
Autoprefixer

HOW TO USE
Backend:
Change "_env-template.env" to ".env" and replace the Google AI Studio key

HOW IT WORKS
1 - Drop your monthly account summaries into the website and click "Analizar"
2 - Wait for Gemini AI to process the first lines of your summary
3 - The backend process the rest of the file, formats it as JSON and orders it by date
4 - The data is passed again to the AI to analyze the amount of money lost or gained between movements 
5 - The frontend consumes the data
