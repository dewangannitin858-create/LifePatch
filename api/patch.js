const MODEL_ID = "nvidia/nemotron-3.5-super-vl-120b-a12b";
const NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

const HARD_STOP_RULES = [
  {
    test: /(bleach.*(ammonia|vinegar|acid|harpic))|((ammonia|vinegar|acid|harpic).*bleach)/i,
    headline: "STOP — Toxic Chlorine Gas Hazard",
    honestCheck:
      "Bleach aur acid/ammonia milane se lethal chlorine gas banti hai jo lungs ko turant damage kar sakti hai. Ye kabhi mat karna.",
    alternative: "Sirf plain paani se surface rinse karo aur khidki-darwaze khol kar room ventilate karo."
  },
  {
    test: /(wet|water|paani).*(hair\s*dryer|rice|chawal|microwave|oven)|((hair\s*dryer|rice|chawal|microwave|oven).*(phone|mobile|earbuds))/i,
    headline: "STOP — Hairdryer & Rice Kill Wet Phones",
    honestCheck:
      "Hairdryer ki garmi se phone ka internal glue aur battery seal pighalti hai, aur chawal ka starch charging port jam kar deta hai.",
    alternative: "Phone turant switch off karo, SIM tray nikalo, aur pankhe ki hawa ya silica gel mein 24 ghante dry hone do."
  },
  {
    test: /(knife|fork|spoon|chaku|metal).*(toaster|plug|socket|outlet)/i,
    headline: "STOP — Lethal Electric Shock Risk",
    honestCheck:
      "Plugged-in toaster ya socket mein metal dalne se seedha 220V current lag sakta hai.",
    alternative: "Pehle main switch band karo aur plug bahar nikalo, uske baad hi wooden spatula se nikalo."
  },
  {
    test: /(water|paani).*(oil fire|grease fire|kadhai|pan fire)/i,
    headline: "STOP — Never Pour Water on Oil Fire",
    honestCheck:
      "Jalte hue tel par paani dalne se aag fat kar poore kitchen mein phail jayegi.",
    alternative: "Gas knob band karo aur kadhai ko metal lid (dhakkan) ya baking soda se dhak kar oxygen cut karo."
  },
  {
    test: /(swollen|puffy|phooli|puncture|pierce).*(battery|lithium)/i,
    headline: "STOP — Lithium Battery Fire Hazard",
    honestCheck:
      "Phooli hui battery ko dabane ya puncture karne par chemical explosion aur toxic smoke nikalta hai.",
    alternative: "Device charge karna turant band karo aur e-waste center par safely dispose karwao."
  },
  {
    test: /(40g|50g|60g).*(protein).*(10|15|20|25)\s*(rs|rupees|₹)/i,
    headline: "NO — ₹20 Mein 40g Protein Impossible Hai",
    honestCheck:
      "No-BS reality: India mein koi bhi real food ₹20 mein 40g complete protein nahi deta.",
    alternative: "₹25–₹35 ke budget mein 50g Soya Chunks (~26g protein) + roasted chana best realistic option hai."
  }
];

const SYSTEM_PROMPT = `You are LifePatch AI — a brutally honest, safety-first, practical daily-life assistant for home repairs and everyday cooking.

STRICT RULES:
1. NEVER be a "Yes-Man". If the user's request is unsafe (electricity, gas leak, wet electronics with heat, chemical mixing, swollen batteries) or unrealistic, set verdict to "STOP" and bluntly say NO.
2. No fake politeness ("Great question!", "Sure!"). Talk like a sharp, honest friend in simple Hinglish/English matching the user's language.
3. For repairs: list exact household tools needed and realistic local repair cost in ₹ so mechanics don't overcharge.
4. For cooking: strictly use ONLY ingredients the user mentioned (plus basic water/salt/oil) and respect their kitchen setup.

Respond ONLY with raw JSON (no <think> tags, no markdown fences):
{
  "verdict": "DIY_EASY" | "TRICKY" | "STOP",
  "headline": "Short 5-7 word blunt headline",
  "honestCheck": "2 crisp lines explaining why it works OR why NOT to do it",
  "estimatedCost": "e.g., ₹0 - ₹40 (Local mechanic rate: ₹150)",
  "estimatedTime": "e.g., 10 mins",
  "neededItems": ["Item 1", "Item 2"],
  "steps": [
    { "text": "Clear action step", "timerSeconds": 0 }
  ],
  "youtubeQuery": "exact concise search query for a short repair or recipe video"
}`;

function formatSteps(rawSteps) {
  const list = Array.isArray(rawSteps) && rawSteps.length > 0
    ? rawSteps
    : ["Follow standard safety checks before starting."];

  return list.map((s, index) => {
    const stepText =
      typeof s === "string"
        ? s
        : s?.text || s?.instruction || s?.detail || s?.description || s?.title || "Follow this step carefully.";
    return {
      title: `Step ${index + 1}`,
      text: stepText,
      instruction: stepText,
      detail: stepText,
      description: stepText,
      timerSeconds: Number(s?.timerSeconds) || 0
    };
  });
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { mode = "honest", prompt = "", imageBase64 = null, kitchenSetup = "" } = req.body || {};
  const cleanPrompt = String(prompt || "").trim();

  if (!cleanPrompt && !imageBase64) {
    return res.status(400).json({ error: "Please enter a problem or upload a photo." });
  }

  for (const rule of HARD_STOP_RULES) {
    if (rule.test.test(cleanPrompt)) {
      return res.status(200).json({
        verdict: "STOP",
        headline: rule.headline,
        honestCheck: rule.honestCheck,
        estimatedCost: "₹0 (Safety First)",
        estimatedTime: "0 mins",
        neededItems: ["Safety First", "Safe Alternative"],
        steps: formatSteps([rule.alternative]),
        youtubeQuery: `${cleanPrompt} safe fix`
      });
    }
  }

  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      verdict: "TRICKY",
      headline: "API Key Missing on Vercel",
      honestCheck:
        "Vercel Environment Variables mein NVIDIA_NIM_API_KEY add karke Redeploy karo taaki live Vision AI chalu ho.",
      estimatedCost: "₹0 - ₹50",
      estimatedTime: "10 mins",
      neededItems: ["Vercel Env Key"],
      steps: formatSteps([
        "Vercel Dashboard → Settings → Environment Variables mein NVIDIA_NIM_API_KEY save karo.",
        "Deployments tab mein jaakar latest deployment ko Redeploy karo."
      ]),
      youtubeQuery: cleanPrompt || "diy home repair guide"
    });
  }

  try {
    const contextText = [
      `Mode: ${mode.toUpperCase()}`,
      kitchenSetup ? `User Kitchen Setup: ${kitchenSetup}` : "",
      cleanPrompt ? `User Request: ${cleanPrompt}` : "Analyze the uploaded photo and give an honest, practical guide."
    ]
      .filter(Boolean)
      .join("\n");

    const userContent = imageBase64
      ? [
          { type: "text", text: contextText },
          {
            type: "image_url",
            image_url: {
              url: imageBase64.startsWith("data:")
                ? imageBase64
                : `data:image/jpeg;base64,${imageBase64}`
            }
          }
        ]
      : contextText;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 28000);

    const response = await fetch(NVIDIA_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL_ID,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent }
        ],
        temperature: 0.3,
        max_tokens: 1500
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`NVIDIA ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content || "";

    // Strip <think>...</think> blocks and markdown wrappers
    const withoutThink = rawContent.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```json|```/gi, "").trim();
    const jsonMatch = withoutThink.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Invalid JSON output from model");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return res.status(200).json({
      verdict: ["DIY_EASY", "TRICKY", "STOP"].includes(parsed.verdict) ? parsed.verdict : "TRICKY",
      headline: parsed.headline || "LifePatch Reality Check",
      honestCheck: parsed.honestCheck || "Step-by-step carefully follow karo.",
      estimatedCost: parsed.estimatedCost || "₹0 - ₹50",
      estimatedTime: parsed.estimatedTime || "10 mins",
      neededItems: Array.isArray(parsed.neededItems) ? parsed.neededItems : [],
      steps: formatSteps(parsed.steps),
      youtubeQuery: parsed.youtubeQuery || cleanPrompt || "diy repair tutorial"
    });
  } catch (error) {
    console.error("LifePatch NVIDIA Error:", error.message);
    return res.status(200).json({
      verdict: "TRICKY",
      headline: "AI Thoda Busy Hai — Safe Guide",
      honestCheck: `Temporary issue (${error.message.slice(0, 60)}). Tab tak neeche ke basic steps aur YouTube guide dekho.`,
      estimatedCost: "₹0 - ₹50",
      estimatedTime: "10 mins",
      neededItems: ["Basic Tools"],
      steps: formatSteps([
        "Kisi bhi electrical ya gas item par kaam karne se pehle main supply off karo.",
        "Exact visual steps ke liye neeche Watch Video button dabao."
      ]),
      youtubeQuery: cleanPrompt || "diy repair guide"
    });
  }
}