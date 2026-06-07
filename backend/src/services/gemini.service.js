import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Initialize the cleint with the API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getColumnMap(textFragment) {
  const prompt = `
    Analizá las siguientes primeras líneas de un resumen financiero (CSV o texto extraído).
    Identificá en qué índice de columna (empezando desde 0) se encuentran los siguientes datos requeridos:
    - Fecha del movimiento.
    - Descripción, concepto o detalle del movimiento.
    - Monto, importe o cantidad de dinero.
    - Moneda (Si no se especifica explícitamente en el texto, asumí "ARS").

    También determiná cuál es el caracter separador (ej: ",", ";", o un espacio si es texto plano plano de PDF) y si el formato incluye una fila de encabezados.

    Texto del archivo:
    """
    ${textFragment}
    """
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tieneEncabezado: { type: Type.BOOLEAN },
            separador: { type: Type.STRING },
            formatoFecha: { type: Type.STRING, description: "Ejemplo: DD/MM/YYYY, YYYY-MM-DD" },
            indices: {
              type: Type.OBJECT,
              properties: {
                fecha: { type: Type.INTEGER },
                descripcion: { type: Type.INTEGER },
                monto: { type: Type.INTEGER },
                moneda: { type: Type.INTEGER }
              },
              required: ['fecha', 'descripcion', 'monto']
            }
          },
          required: ['tieneEncabezado', 'separador', 'formatoFecha', 'indices']
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error calling Gemini:", error);
    throw new Error("We could not map the file.");
  }
}