import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function obtenerMapaDeColumnas(fragmentoTexto) {
  const prompt = `
    Analizá el siguiente fragmento de un resumen financiero que contiene tanto el encabezado como líneas de datos reales.
    
    Tu tarea es identificar los índices numéricos (empezando desde 0) de las columnas si dividiéramos las líneas de datos usando su separador correspondiente.

    REGLAS:
    1. Si las columnas se alinean mediante espacios en blanco y las comas (,) solo se usan para decimales, definí obligatoriamente 'separador' como 'whitespace'.
    2. Fijate en las líneas de transacciones reales que contienen montos y fechas:
       - 'fecha': Índice de la columna de la fecha (ej: "1/6/2026").
       - 'descripcion': Índice de la columna de la operación (ej: "Compra", "Venta").
       - 'monto': Índice del total neto de la operación. ¡Ojo! Es el importe final cobrado/pagado, que suele estar al final de todo (el extremo derecho).
       - 'moneda': Índice donde dice "ARS", "USD", "AR$" o "US$".

    Fragmento a analizar:
    """
    ${fragmentoTexto}
    """
  `;

  try {
    const respuesta = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tieneEncabezado: { type: Type.BOOLEAN },
            separador: {
              type: Type.STRING,
              enum: [",", ";", "\t", "whitespace"],
              description: "Elegí 'whitespace' si las columnas están alineadas con espacios y las comas internas son decimales."
            },
            formatoFecha: { type: Type.STRING },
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

    return JSON.parse(respuesta.text);
  } catch (error) {
    console.error("Error llamando a Gemini:", error);
    throw new Error("No se pudo mapear el archivo.");
  }
}