import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { procesarResumen } from './controllers/parser.controller.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Configuración de Multer: Guardamos el archivo en MEMORIA (Buffer) 
// Esto es clave: el archivo se procesa al vuelo y desaparece cuando termina la ejecución. El usuario mantiene el control.
const upload = multer({ storage: multer.memoryStorage() });

// Ruta POST que recibe el archivo bajo la clave "archivoResumen"
app.post('/api/analizar', upload.single('archivoResumen'), procesarResumen);

app.listen(PORT, () => {
  console.log(`🚀 Servidor Zero-Trust corriendo en http://localhost:${PORT}`);
});