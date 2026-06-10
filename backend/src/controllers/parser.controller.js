import { getColumnMap, extractMovementsFromPDF, extractMovementsFromHTML } from '../services/gemini.service.js';

export async function parseSummary(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    let parsedMovements = [];
    let processingMethod = "";

    const isPdf = req.file.mimetype === 'application/pdf' || req.file.originalname.endsWith('.pdf');
    const textContent = !isPdf ? req.file.buffer.toString('utf-8') : "";

    if (isPdf) {
      console.log(`📄 Analyzing PDF [${req.file.originalname}] via Gemini Multimodal...`);
      parsedMovements = await extractMovementsFromPDF(req.file.buffer);
      processingMethod = "Native Multimodal (IA)";

    } else if (textContent.toLowerCase().includes('<html') || textContent.toLowerCase().includes('<table')) {
      console.log(`🌐 HTML Spreadsheet detected [${req.file.originalname}]. Delegating to Gemini...`);
      parsedMovements = await extractMovementsFromHTML(textContent);
      processingMethod = "HTML Smart Parser (IA)";

    } else {
      console.log(`📊 Analyzing flat CSV/Text [${req.file.originalname}] via Hybrid Pipeline...`);
      
      const rawLines = textContent.split(/\r?\n/);
      const cleanLines = rawLines
        .slice(0, 15)
        .map(line => line.trim().replace(/^"/, '').replace(/"$/, ''))
        .filter(line => line.length > 0);

      const mappingSnippet = cleanLines.join('\n');
      const structuralMap = await getColumnMap(mappingSnippet);
      
      parsedMovements = parseDynamicCSV(textContent, structuralMap);
      processingMethod = "Hybrid Local (Regex + IA Map)";
    }

    return res.json({
      success: true,
      filename: req.file.originalname,
      method: processingMethod,
      totalMovements: parsedMovements.length,
      movements: parsedMovements
    });

  } catch (error) {
    console.error("Error in parser controller:", error);
    return res.status(500).json({ error: "Internal server error parsing statement." });
  }
}

function parseDynamicCSV(content, structuralMap) {
  const lines = content.split(/\r?\n/);
  const startIndex = structuralMap.hasHeader ? 1 : 0;
  const results = [];
  
  const separator = structuralMap.separator === 'whitespace' ? /\s+/ : (structuralMap.separator || ',');

  for (let i = startIndex; i < lines.length; i++) {
    let cleanLine = lines[i].trim().replace(/^"/, '').replace(/"$/, '');
    if (!cleanLine) continue;

    const row = cleanLine.split(separator);
    
    const dateCell = row[structuralMap.indices.date];
    const descriptionCell = row[structuralMap.indices.description];
    const amountCell = row[structuralMap.indices.amount];

    if (!dateCell || !descriptionCell || !amountCell) continue;

    const date = dateCell.trim();
    const description = descriptionCell.trim();
    const rawAmount = amountCell.trim();
    
    let currency = structuralMap.indices.currency !== undefined && row[structuralMap.indices.currency] 
      ? row[structuralMap.indices.currency].trim() 
      : "ARS";

    if (currency.includes('$') && currency.includes('U')) currency = 'USD';
    if (currency.includes('$') && !currency.includes('U')) currency = 'ARS';

    if (
      date.toLowerCase().includes("fecha") || 
      description.toLowerCase().includes("concepto") || 
      description.toLowerCase().includes("descripc") ||
      date.toLowerCase().includes("boleto")
    ) {
      continue;
    }

    results.push({
      date,
      description,
      amount: cleanNumericValue(rawAmount),
      currency
    });
  }

  return results;
}

function cleanNumericValue(amountString) {
  if (!amountString) return 0;
  let clean = amountString.replace(/[^0-9,\.\-]/g, '').trim();
  
  if (clean.includes(',') && clean.includes('.')) {
    if (clean.indexOf('.') < clean.indexOf(',')) {
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (clean.includes(',')) {
    clean = clean.replace(',', '.');
  }
  
  return parseFloat(clean) || 0;
}