import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';

import { parseSummary } from './controllers/parser.controller.js';
import { getAnalyticsDiagnostic } from './controllers/analytics.controller.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

app.post('/api/analyze', upload.single('accountSummary'), parseSummary);
app.post('/api/diagnostic', getAnalyticsDiagnostic);

app.listen(PORT, () => {
  console.log(`🚀 Zero-Trust Server running on http://localhost:${PORT}`);
});