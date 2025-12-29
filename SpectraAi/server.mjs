import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(bodyParser.json());

// Serwowanie frontendu
app.use(express.static(path.join(__dirname, "public")));

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.post("/api/chat", async (req, res) => {
  try {
    const userMessage = req.body.message || "";

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: userMessage
    });

    const reply =
      response.output_text ||
      response.output?.[0]?.content?.[0]?.text ||
      "Brak odpowiedzi";

    res.json({ reply });
  } catch (err) {
    console.error("SpectraAI ERROR:", err);
    res.status(500).json({ reply: "Błąd serwera SpectraAI." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("SpectraAI działa na Railway"));
