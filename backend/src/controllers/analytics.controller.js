import { analyzeLeaksAndMovements } from '../services/gemini.service.js';

export async function getAnalyticsDiagnostic(req, res) {
  try {
    const { movements } = req.body;
    
    if (!movements || !Array.isArray(movements)) {
      return res.status(400).json({ 
        error: "Missing or invalid movements array in request body." 
      });
    }

    console.log(`🧠 [Analytics Controller] Running diagnostic on ${movements.length} transactions...`);
    
    const diagnosticReport = await analyzeLeaksAndMovements(movements);

    return res.json({
      success: true,
      diagnostic: diagnosticReport
    });

  } catch (error) {
    console.error("Error in analytics controller:", error);
    return res.status(500).json({ 
      error: "Internal server error running financial diagnostic." 
    });
  }
}