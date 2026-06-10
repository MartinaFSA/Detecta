import { obtenerMapaDeColumnas } from '../services/gemini.service.js';

export async function procesarResumen(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No se subió ningún archivo." });
    }

    let contenidoTexto = req.file.buffer.toString('utf-8');
    // Guardamos las líneas normalizadas quitando comillas de los extremos
    const lineasCrudas = contenidoTexto.split(/\r?\n/);
    const lineasLimpias = lineasCrudas.map(l => l.trim().replace(/^"/, '').replace(/"$/, ''));

    // --- SELECCIÓN INTELIGENTE DE CONTEXTO PARA GEMINI ---
    const lineasParaMapeo = [];
    let contadorDatos = 0;

    for (const linea of lineasLimpias) {
      if (!linea) continue;

      // Si es una línea de encabezado, la sumamos para contexto
      if (lineasParaMapeo.length < 5) {
        lineasParaMapeo.push(linea);
      } 
      // Buscamos líneas que huelan a transacciones reales (tienen formato de fecha o palabras operativas)
      else if ((linea.includes('/') || linea.toLowerCase().includes('compra') || linea.toLowerCase().includes('venta')) && contadorDatos < 2) {
        lineasParaMapeo.push(linea);
        contadorDatos++;
      }
    }

    const fragmentoMapeo = lineasParaMapeo.join('\n');
    console.log("--- Fragmento ultra-preciso enviado a Gemini: ---\n", fragmentoMapeo);
    // -----------------------------------------------------

    console.log("--- Enviando fragmento sanitizado a Gemini ---");
    const mapaEstructura = await obtenerMapaDeColumnas(fragmentoMapeo);
    console.log("--- Estructura detectada por IA: ---", mapaEstructura);

    // Procesamos el archivo completo
    const movimientosNormalizados = procesarFilasLocales(contenidoTexto, mapaEstructura);

    return res.json({
      success: true,
      archivo: req.file.originalname,
      estructura: mapaEstructura,
      totalMovimientos: movimientosNormalizados.length,
      datos: movimientosNormalizados
    });

  } catch (error) {
    console.error("Error en el controlador:", error);
    return res.status(500).json({ error: "Error interno al procesar el archivo." });
  }
}

function procesarFilasLocales(contenido, mapa) {
  const lineas = contenido.split(/\r?\n/);
  const inicio = mapa.tieneEncabezado ? 1 : 0;
  const resultados = [];
  
  // Si la IA detecta "whitespace", el separador regex será uno o más espacios (/\s+/)
  const separador = mapa.separador === 'whitespace' ? /\s+/ : (mapa.separador || ',');

  console.log(`--- Procesando localmente con separador: [${mapa.separador}] ---`);

  for (let i = inicio; i < lineas.length; i++) {
    // 1. Limpiamos espacios y quitamos comillas únicamente del principio y del final de la línea
    let lineaLimpia = lineas[i].trim().replace(/^"/, '').replace(/"$/, '');
    if (!lineaLimpia) continue;

    // 2. Dividimos la línea en columnas reales
    const fila = lineaLimpia.split(separador);
    
    const celdaFecha = fila[mapa.indices.fecha];
    const celdaDescripcion = fila[mapa.indices.descripcion];
    const celdaMonto = fila[mapa.indices.monto];

    if (!celdaFecha || !celdaDescripcion || !celdaMonto) {
      continue; // Omite filas decorativas o vacías de forma segura
    }

    const fecha = celdaFecha.trim();
    const descripcion = celdaDescripcion.trim();
    const montoRaw = celdaMonto.trim();
    
    let moneda = mapa.indices.moneda !== undefined && fila[mapa.indices.moneda] 
      ? fila[mapa.indices.moneda].trim() 
      : "ARS";

    // Estandarización rápida de textos de moneda comunes
    if (moneda.includes('$') && moneda.includes('U')) moneda = 'USD';
    if (moneda.includes('$') && !moneda.includes('U')) moneda = 'ARS';

    // Filtro de seguridad: Evitar que se cuelen los nombres de cabeceras en los datos
    if (
      fecha.toLowerCase().includes("fecha") || 
      descripcion.toLowerCase().includes("concepto") || 
      descripcion.toLowerCase().includes("descripc") ||
      fecha.toLowerCase().includes("boleto")
    ) {
      continue;
    }

    resultados.push({
      fecha,
      descripcion,
      monto: limpiarNumero(montoRaw),
      moneda
    });
  }

  return resultados;
}

function limpiarNumero(stringMonto) {
  if (!stringMonto) return 0;
  // Conservamos números, signos de resta, comas y puntos
  let limpio = stringMonto.replace(/[^0-9,\.\-]/g, '').trim();
  
  // Si tiene formato latino completo (ej: 1.042.629,00)
  if (limpio.includes(',') && limpio.includes('.')) {
    // Verificamos si el punto está antes que la coma
    if (limpio.indexOf('.') < limpio.indexOf(',')) {
      limpio = limpio.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato americano (ej: 1,042,629.00)
      limpio = limpio.replace(/,/g, '');
    }
  } else if (limpio.includes(',')) {
    // Si solo tiene comas (ej: 1042629,00) lo pasamos a punto decimal estándar de JS
    limpio = limpio.replace(',', '.');
  }
  
  return parseFloat(limpio) || 0;
}