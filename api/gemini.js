export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method tidak diizinkan' });
    }

    let apiKey = req.headers["x-gemini-api-key"] || req.headers["authorization"];
    if (typeof apiKey === "string" && apiKey.startsWith("Bearer ")) {
        apiKey = apiKey.substring(7);
    }

    if (!apiKey) {
        apiKey = process.env.GEMINI_API_KEY;
    }

    if (!apiKey) {
        return res.status(401).json({ error: "Gemini API Key tidak terdeteksi. Silakan masukkan API Key gratis Anda melalui tombol 🔑 API Key di sudut kanan atas halaman aplikasi." });
    }

    const { systemPrompt, userQuery, image, audio } = req.body;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const parts = [];
    if (image && image.data && image.mimeType) {
        parts.push({ inlineData: { mimeType: String(image.mimeType).split(";")[0].trim(), data: image.data } });
    }
    if (audio && audio.data && audio.mimeType) {
        parts.push({ inlineData: { mimeType: String(audio.mimeType).split(";")[0].trim(), data: audio.data } });
    }
    if (userQuery) {
        parts.push({ text: userQuery });
    }

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts }],
                systemInstruction: { parts: [{ text: systemPrompt || "Kamu adalah asisten AI yang cerdas dan serba bisa." }] }
            })
        });

        const data = await response.json();
        
        if (data.error) {
            return res.status(400).json({ error: data.error.message });
        }

        return res.status(200).json(data);
    } catch (error) {
        return res.status(500).json({ error: 'Gagal menghubungi server Google AI Studio' });
    }
}
