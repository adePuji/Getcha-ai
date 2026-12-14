import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON request body with 100mb limit to support large document/image/audio uploads up to 50MB
  app.use(express.json({ limit: "100mb" }));
  app.use(express.urlencoded({ limit: "100mb", extended: true }));

  // Log incoming API calls
  app.use((req, res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url}`);
    next();
  });

  // Helper: Execute Gemini generateContent with retry & model fallback for high availability
  async function generateWithFallback(ai: GoogleGenAI, params: {
    models: string[];
    contents: any;
    systemInstruction?: string;
  }) {
    let lastError: any = null;
    for (const modelName of params.models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: params.contents,
            config: params.systemInstruction
              ? { systemInstruction: params.systemInstruction }
              : undefined
          });
          if (response?.text) {
            return response.text;
          }
        } catch (err: any) {
          lastError = err;
          const msg = err?.message || "";
          const isAuthError =
            msg.includes("API_KEY_INVALID") ||
            msg.includes("API key not valid") ||
            msg.includes("PERMISSION_DENIED");
          if (isAuthError) {
            throw err;
          }
          const isTransient =
            msg.includes("503") ||
            msg.includes("UNAVAILABLE") ||
            msg.includes("429") ||
            msg.includes("RESOURCE_EXHAUSTED") ||
            msg.includes("high demand") ||
            msg.includes("fetch failed");
          if (!isTransient) {
            break; // try next model if unsupported or bad arg for this model
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 500));
          }
        }
      }
    }
    throw lastError || new Error("Model Gemini gagal merespons.");
  }

  // Helper: Parse verbose Google GenAI JSON error into concise Indonesian message
  function formatGeminiError(rawMsg: string) {
    if (!rawMsg) return "Layanan Gemini API sedang sibuk.";
    if (rawMsg.includes("API_KEY_INVALID") || rawMsg.includes("API key not valid") || rawMsg.includes("PERMISSION_DENIED")) {
      return "API key Gemini tidak valid. Periksa atau perbarui API key kamu di panel Settings > Secrets.";
    }
    if (rawMsg.includes("RESOURCE_EXHAUSTED") || rawMsg.includes("429")) {
      return "Kuota permintaan Gemini API sedang penuh sementara (429). Tunggu beberapa detik lalu coba kirim lagi.";
    }
    if (rawMsg.includes("503") || rawMsg.includes("UNAVAILABLE") || rawMsg.includes("high demand")) {
      return "Server model Gemini sedang mengalami lonjakan trafik sementara (503). Silakan coba kirim ulang beberapa detik lagi.";
    }
    return rawMsg;
  }

  // Secure Server-side API Proxy for Gemini Studio Integration (Multimodal: Text, Images, Voice Note / Audio)
  app.post("/api/gemini", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const { systemPrompt, userQuery, image, audio } = req.body;

    if (!userQuery && !image && !audio) {
      return res.status(400).json({ error: "Konten materi kosong." });
    }

    if (!apiKey) {
      return res.status(200).json({
        fallback: true,
        apiKeyError: true,
        errorReason: "API_KEY_MISSING",
        message: "API Key Gemini belum diatur di panel Settings > Secrets."
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const contentsParts: any[] = [];
      if (image && image.data && image.mimeType) {
        const cleanImageMime = String(image.mimeType).split(";")[0].trim() || "image/jpeg";
        contentsParts.push({
          inlineData: {
            mimeType: cleanImageMime,
            data: image.data
          }
        });
      }
      if (audio && audio.data && audio.mimeType) {
        let cleanAudioMime = String(audio.mimeType).split(";")[0].trim() || "audio/webm";
        if (cleanAudioMime === "audio/m4a" || cleanAudioMime === "audio/x-m4a") {
          cleanAudioMime = "audio/mp4";
        }
        contentsParts.push({
          inlineData: {
            mimeType: cleanAudioMime,
            data: audio.data
          }
        });
      }
      if (userQuery) {
        contentsParts.push({ text: userQuery });
      } else if (image) {
        contentsParts.push({ text: "Amati gambar ini dengan teliti. Jelaskan secara jujur apa isi gambar ini. Jika merupakan materi pelajaran atau soal, bedah dan jelaskan; jika bukan materi pelajaran, beri tahu apa yang terlihat pada gambar tersebut." });
      } else if (audio) {
        contentsParts.push({ text: "Dengarkan rekaman suara (Voice Note) ini dengan seksama, pahami pertanyaan atau materi yang diucapkan pengguna, lalu jawab secara jelas, langsung, dan membantu." });
      }

      const text = await generateWithFallback(ai, {
        models: ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
        contents: contentsParts.length === 1 && contentsParts[0].text
          ? contentsParts[0].text
          : { parts: contentsParts },
        systemInstruction: systemPrompt || "Kamu adalah asisten AI yang cerdas, ramah, dan jujur. Kamu bisa menjawab pertanyaan apa pun baik teks, gambar, maupun suara."
      });

      return res.status(200).json({ text });
    } catch (error: any) {
      const rawMsg = error?.message || "Layanan API sibuk";
      const isApiKeyErr = rawMsg.includes("API_KEY_INVALID") || rawMsg.includes("API key not valid") || rawMsg.includes("PERMISSION_DENIED");
      const isQuotaErr = rawMsg.includes("RESOURCE_EXHAUSTED") || rawMsg.includes("429");
      const friendlyMsg = formatGeminiError(rawMsg);
      console.log(`[INFO] Permintaan Gemini API gagal: ${rawMsg}`);
      return res.status(200).json({
        fallback: true,
        apiKeyError: isApiKeyErr,
        errorReason: isApiKeyErr ? "API_KEY_INVALID" : (isQuotaErr ? "RESOURCE_EXHAUSTED" : "GEMINI_ERROR"),
        message: friendlyMsg
      });
    }
  });

  // API Endpoint to transcribe Voice Note audio using Gemini
  app.post("/api/transcribe-audio", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const { audioData, mimeType } = req.body;

    if (!audioData) {
      return res.status(400).json({ error: "Data audio VN kosong." });
    }

    if (!apiKey) {
      return res.status(200).json({ fallback: true, text: "" });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      let cleanAudioMime = String(mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
      if (cleanAudioMime === "audio/m4a" || cleanAudioMime === "audio/x-m4a") {
        cleanAudioMime = "audio/mp4";
      }
      const text = await generateWithFallback(ai, {
        models: ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanAudioMime,
                data: audioData
              }
            },
            {
              text: "Dengarkan audio pesan suara (voice note) berikut dan transkripsikan perkataannya ke dalam teks Bahasa Indonesia yang rapi. Tuliskan HANYA teks isi ucapan yang terdengar, tanpa tanda kutip, tanpa kata pembuka atau penjelas."
            }
          ]
        }
      });

      return res.status(200).json({ text: text.trim() });
    } catch (error: any) {
      console.log(`[AUDIO TRANSCRIBE ERROR] ${error?.message}`);
      return res.status(200).json({ fallback: true, text: "" });
    }
  });

  // API Endpoint to parse document files (.pdf, .docx, .pptx)
  app.post("/api/parse-document", async (req, res) => {
    const { base64Data, mimeType, filename } = req.body;

    if (!base64Data) {
      return res.status(400).json({ error: "Data file kosong." });
    }

    try {
      const buffer = Buffer.from(base64Data, "base64");
      let extractedText = "";

      const filenameLower = filename?.toLowerCase() || "";

      if (mimeType === "application/pdf" || filenameLower.endsWith(".pdf")) {
        console.log(`[PARSER] Parsing PDF file: ${filename || "unnamed.pdf"}`);
        // @ts-ignore
        const pdfModule: any = await import("pdf-parse");
        let pdfParser = pdfModule.default || pdfModule;
        if (typeof pdfParser !== "function" && pdfParser.default) {
          pdfParser = pdfParser.default;
        }
        const parsedPdf = await pdfParser(buffer);
        extractedText = parsedPdf.text || "";
      } else if (
        mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || // .docx
        mimeType === "application/vnd.openxmlformats-officedocument.presentationml.presentation" || // .pptx
        mimeType === "application/msword" ||
        mimeType === "application/vnd.ms-powerpoint" ||
        filenameLower.endsWith(".docx") ||
        filenameLower.endsWith(".doc") ||
        filenameLower.endsWith(".pptx") ||
        filenameLower.endsWith(".ppt")
      ) {
        console.log(`[PARSER] Parsing Office document: ${filename || "unnamed.office"}`);
        // @ts-ignore
        const officeParserModule: any = await import("officeparser");
        const officeParser = officeParserModule.default || officeParserModule;
        
        let parseOfficeFn = officeParser.parseOffice;
        if (!parseOfficeFn && officeParser.default) {
          parseOfficeFn = officeParser.default.parseOffice;
        }
        if (!parseOfficeFn) {
          parseOfficeFn = officeParser;
        }

        extractedText = await new Promise<string>((resolve, reject) => {
          parseOfficeFn(buffer, (data: any, err: any) => {
            if (err) {
              reject(err);
            } else {
              resolve(data || "");
            }
          });
        });
      } else {
        return res.status(400).json({ error: "Format file tidak didukung oleh pendeteksi server." });
      }

      // Clean up extractedText slightly (remove excessive newlines)
      extractedText = extractedText.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

      if (!extractedText) {
        return res.status(400).json({ error: "Sistem tidak mendeteksi teks apa pun dalam file ini. Pastikan file bukan berupa scan gambar kosong." });
      }

      return res.status(200).json({ text: extractedText });
    } catch (error: any) {
      console.error("[PARSER ERROR]", error);
      return res.status(500).json({ error: `Gagal memproses file dokumen: ${error.message || error}` });
    }
  });

  // Serve static assets or configure Vite middleware for React/Vanilla JS integration
  if (process.env.NODE_ENV !== "production") {
    console.log("[SERVER] Starting in DEVELOPMENT mode with Vite Middleware");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[SERVER] Starting in PRODUCTION mode with static file delivery");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
