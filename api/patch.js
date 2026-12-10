const MODEL_ID = "nvidia/nemotron-3.5-super-vl-120b-a12b";
const NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

const HARD_STOP_RULES = [
  {
    test: /(bleach.*(ammonia|vinegar|acid|harpic))|((ammonia|vinegar|acid|harpic).*bleach)/i,
    title: "Toxic Chlorine Gas Hazard",
    summary: "Bleach aur acid/ammonia ko kabhi ek saath mix mat karna.",
    why: "In dono ke milne se lethal chlorine/chloramine gas banti hai jo aankhon aur lungs ko turant damage kar sakti hai.",
    safetyNote: "Agar galti se mix kar diya hai toh turant bathroom/room se bahar niklo aur khidki-darwaze khol do.",
    alternative: "Sirf plain paani se surface rinse karo aur 15 minute baad alag se cleaner use karo.",
    toolsOrIngredients: ["Plain Water", "Fresh Air Ventilation"],
    steps: [
      {
        title: "Leave & Ventilate Immediately",
        instruction: "Saare darwaze aur khidkiyan khol kar kamre se bahar aa jao taaki fumes bahar nikal sakein.",
        warning: "Fumes ko bilkul inhale mat karna.",
        durationSec: 300
      },
      {
        title: "Flush With Plain Water",
        instruction: "Hawa saaf hone ke baad sirf thande saaf paani se surface ko achhi tarah dho do.",
        warning: "",
        durationSec: 0
      }
    ]
  },
  {
    test: /(wet|water|paani|bheeg).*(hair\s*dryer|rice|chawal|microwave|oven)|((hair\s*dryer|rice|chawal|microwave|oven).*(phone|mobile|earbuds))/i,
    title: "Hairdryer & Rice Kill Wet Phones",
    summary: "Bheege phone par hairdryer bilkul mat chalao aur chawal mein mat dalo.",
    why: "Hairdryer ki garam hawa se motherboard ke seals aur battery glue pighalti hai, aur chawal ka starch charging port aur speaker mesh ko jam kar deta hai.",
    safetyNote: "Phone ko abhi charge par bilkul mat lagana—short-circuit se motherboard jal sakta hai.",
    alternative: "Phone turant switch off karo, SIM tray nikalo, aur pankhe ki hawa ya silica gel packets ke paas 24 ghante dry hone do.",
    toolsOrIngredients: ["Dry Microfiber Cloth", "SIM Ejector Pin", "Table Fan / Silica Gel"],
    steps: [
      {
        title: "Power Off & Remove Case/SIM",
        instruction: "Phone ko turant switch off karo, cover utaro, aur SIM tray bahar nikal do taaki andar ki nami nikal sake.",
        warning: "Buttons baar-baar mat dabao aur charger mat lagao.",
        durationSec: 0
      },
      {
        title: "Tap Gently & Air Dry",
        instruction: "Charging port niche ki taraf rakh kar halka sa jhatko, sukhe kapde se pocho, aur pankhe ki hawa mein sookhne do.",
        warning: "Koi bhi garam hawa ya dhoop mat lagao.",
        durationSec: 1800
      }
    ]
  },
  {
    test: /(knife|fork|spoon|chaku|metal).*(toaster|plug|socket|outlet)/i,
    title: "Lethal 220V Electric Shock Risk",
    summary: "Plugged-in toaster ya socket mein metal (chaku/spoon) kabhi mat dalo.",
    why: "Toaster ke heating coils mein direct live current hota hai. Metal touch hote hi seedha 220V electric shock lagega.",
    safetyNote: "Pehle wall switch band karo aur plug socket se bahar nikalo.",
    alternative: "Plug nikalne ke baad hi wooden spatula ya dry chopstick se toast nikalo.",
    toolsOrIngredients: ["Dry Wooden Spatula"],
    steps: [
      {
        title: "Unplug From Wall Socket",
        instruction: "Switch off karo aur toaster ka plug wall socket se poori tarah bahar nikalo.",
        warning: "Gele haathon se plug mat chhuna.",
        durationSec: 0
      },
      {
        title: "Use Wooden Tool Only",
        instruction: "Ab sukhe lakdi ke spatula se fansa hua bread safely bahar nikal lo.",
        warning: "",
        durationSec: 0
      }
    ]
  },
  {
    test: /(water|paani).*(oil fire|grease fire|kadhai|pan fire)/i,
    title: "Never Pour Water on Oil Fire",
    summary: "Jalte hue tel par paani dalne se aag fat kar poore kitchen mein phail jayegi.",
    why: "Paani tel se bhari hota hai aur 100°C par turant steam ban kar jalte hue tel ko hawa mein uchaal deta hai.",
    safetyNote: "Kadhai ko utha kar sink tak le jaane ki koshish mat karna.",
    alternative: "Gas knob band karo aur kadhai ko metal lid (dhakkan) ya baking soda se dhak kar oxygen cut karo.",
    toolsOrIngredients: ["Metal Lid / Thali", "Baking Soda"],
    steps: [
      {
        title: "Turn Off Gas & Cover Pan",
        instruction: "Gas burner turant band karo aur ek bade metal dhakkan ya thali se kadhai ko poori tarah dhak do.",
        warning: "Glass ka dhakkan mat use karna, wo toot sakta hai.",
        durationSec: 60
      },
      {
        title: "Let It Cool Completely",
        instruction: "Dhakkan ko tab tak mat hatao jab tak kadhai poori tarah thandi na ho jaye.",
        warning: "",
        durationSec: 300
      }
    ]
  },
  {
    test: /(swollen|puffy|phooli|puncture|pierce).*(battery|lithium)/i,
    title: "Lithium Battery Fire Hazard",
    summary: "Phooli hui battery ko dabana, chhedna ya charge karna extreme fire hazard hai.",
    why: "Swollen battery ke andar flammable gas bhari hoti hai. Halka sa pressure padte hi chemical explosion aur toxic smoke nikalta hai.",
    safetyNote: "Ise dustbin mein mat phenkna—garbage truck mein dabne se aag lag sakti hai.",
    alternative: "Device ko non-flammable jagah (jaise mitti ke gamla ya balcony tile) par rakho aur e-waste center par handover karo.",
    toolsOrIngredients: ["Safe Open Area", "E-Waste Drop Center"],
    steps: [
      {
        title: "Disconnect & Isolate Device",
        instruction: "Charger turant hatao aur device ko bed, sofa ya kapdon se door thandi tile par rakh do.",
        warning: "Battery ko bilkul press ya bend mat karna.",
        durationSec: 0
      },
      {
        title: "Dispose at E-Waste Center",
        instruction: "Nazdeeki mobile repair shop ya authorized e-waste collection point par safely jama karwao.",
        warning: "",
        durationSec: 0
      }
    ]
  },
  {
    test: /(40g|50g|60g).*(protein).*(10|15|20|25)\s*(rs|rupees|₹)/i,
    title: "₹20 Mein 40g Protein Impossible Hai",
    summary: "No-BS reality: India mein koi bhi real food ₹20 mein 40g complete protein nahi deta.",
    why: "40g protein ke liye kam se kam 80g soya chunks, 7 ande, ya 1.5 scoop whey chahiye—jinki asli cost ₹20 se zyada hoti hai.",
    safetyNote: "Saste fake protein powders se bacho, unmein sirf sugar aur fillers hote hain.",
    alternative: "₹25–₹35 ke budget mein 50g Soya Chunks (~26g protein) + 30g Roasted Chana (~6g protein) sabse high-protein combo hai.",
    toolsOrIngredients: ["50g Soya Chunks (~₹12)", "30g Roasted Chana (~₹8)", "Salt & Masala"],
    steps: [
      {
        title: "Boil Soya Chunks",
        instruction: "50g soya chunks ko namak wale garam paani mein 5 minute ubalo, phir thande paani se dho kar nichod lo.",
        warning: "",
        durationSec: 300
      },
      {
        title: "Toss & Eat With Roasted Chana",
        instruction: "Soya chunks mein nimbu, chaat masala aur pyaaz milao aur saath mein 30g roasted chana khao (~32g total protein).",
        warning: "",
        durationSec: 0
      }
    ]
  }
];

const SYSTEM_PROMPT = `You are LifePatch AI — a brutally honest, safety-first, practical daily-life assistant for DIY home repairs and everyday/hostel cooking.

STRICT RULES:
1. NEVER be a "Yes-Man". If the user's request is unsafe (live electricity, gas leak, wet electronics with heat, chemical mixing, swollen batteries) or physically/financially impossible, set verdict to "STOP" and bluntly say NO.
2. Talk like a sharp, honest Indian friend in natural Hinglish/English matching the user's language. No fake corporate fluff.
3. For repairs: list exact household tools needed and realistic local repair cost in ₹ so mechanics don't overcharge.
4. For cooking: strictly use ONLY ingredients the user mentioned (plus basic water/salt/oil) and respect their kitchen setup.
5. Set "durationSec" to realistic seconds (e.g., 180 for 3 mins) ONLY on steps that require waiting/boiling/setting, otherwise 0.

Output ONLY valid JSON matching this exact schema (no markdown, no explanation outside JSON):
{
  "verdict": "DIY_EASY" | "TRICKY" | "STOP",
  "title": "Short 4-7 word punchy title",
  "summary": "1-2 sentence direct, clear answer",
  "why": "Brutally honest reality check explaining why this works OR why NOT to do it",
  "estTime": "e.g., 10 mins",
  "estCost": "e.g., ₹0 - ₹40 (Local mechanic rate: ₹150)",
  "safetyNote": "Important safety warning if needed, else empty string",
  "alternative": "Safer or more realistic alternative if verdict is STOP or TRICKY, else empty string",
  "toolsOrIngredients": ["Item 1", "Item 2"],
  "steps": [
    {
      "title": "Short step title",
      "instruction": "Clear, detailed action instruction",
      "warning": "Optional step-specific caution or empty string",
      "durationSec": 0
    }
  ]
}`;

function normalizeSteps(rawSteps) {
  const list = Array.isArray(rawSteps) && rawSteps.length > 0
    ? rawSteps
    : [
        {
          title: "Check Safety First",
          instruction: "Kaam shuru karne se pehle main power/gas supply band karke area safe check karo.",
          warning: "",
          durationSec: 0
        }
      ];

  return list.map((s, idx) => {
    if (typeof s === "string") {
      return {
        title: `Step ${idx + 1}`,
        instruction: s.trim() || "Follow this step carefully.",
        warning: "",
        durationSec: 0
      };
    }
    const durationSec = Number(s?.durationSec ?? s?.timerSeconds ?? 0);
    return {
      title: firstText(s?.title, s?.headline) || `Step ${idx + 1}`,
      instruction: firstText(s?.instruction, s?.text, s?.detail) || "Follow this step carefully.",
      warning: firstText(s?.warning),
      durationSec: Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0
    };
  });
}

function firstText(...values) {
  return values.find((value) => typeof value === "string" && value.trim())?.trim() || "";
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { mode = "honest", prompt = "", imageBase64 = null, kitchenSetup = "" } = req.body || {};
  const cleanPrompt = String(prompt || "").trim();
  const category = mode === "cook" ? "cook" : "fix";

  if (!cleanPrompt && !imageBase64) {
    return res.status(400).json({ error: "Please enter a problem or upload a photo." });
  }

  // 1. Instant Anti-Yes-Man Safety Guard
  for (const rule of HARD_STOP_RULES) {
    if (rule.test.test(cleanPrompt)) {
      return res.status(200).json({
        verdict: "STOP",
        provider: "safety-guard",
        category,
        title: rule.title,
        summary: rule.summary,
        why: rule.why,
        estTime: "0 mins",
        estCost: "₹0 (Safety First)",
        safetyNote: rule.safetyNote,
        alternative: rule.alternative,
        toolsOrIngredients: rule.toolsOrIngredients,
        steps: normalizeSteps(rule.steps)
      });
    }
  }

  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      verdict: "TRICKY",
      provider: "demo-fallback",
      category,
      title: "NVIDIA API Key Not Active Yet",
      summary: "Vercel par NVIDIA_NIM_API_KEY add karke Redeploy karo taaki live Vision AI chalu ho.",
      why: "Abhi server ko API key nahi mil rahi hai, isliye safe fallback card dikh raha hai.",
      estTime: "2 mins",
      estCost: "₹0",
      safetyNote: "",
      alternative: "Vercel Dashboard → Settings → Environment Variables mein NVIDIA_NIM_API_KEY save karke Redeploy karo.",
      toolsOrIngredients: ["Vercel Dashboard", "NVIDIA API Key"],
      steps: normalizeSteps([
        {
          title: "Add Key in Vercel",
          instruction: "Vercel project settings mein Environment Variables khol kar NVIDIA_NIM_API_KEY paste karo.",
          warning: "",
          durationSec: 0
        },
        {
          title: "Trigger Redeploy",
          instruction: "Deployments tab mein latest build ke saamne Redeploy par click karo.",
          warning: "",
          durationSec: 0
        }
      ])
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
        max_tokens: 2048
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

    // Remove <think> blocks (closed or unclosed) and markdown code fences
    const cleaned = rawContent
      .replace(/<think\b[^>]*>[\s\S]*?<\/think\s*>/gi, "")
      .replace(/<think\b[^>]*>[\s\S]*/gi, "")
      .replace(/```json|```/gi, "")
      .trim();

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Could not parse JSON from model output");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return res.status(200).json({
      verdict: ["DIY_EASY", "TRICKY", "STOP"].includes(parsed.verdict) ? parsed.verdict : "TRICKY",
      provider: "nvidia-nim",
      category,
      title: firstText(parsed.title, parsed.headline, parsed.text) || "LifePatch Verdict",
      summary: firstText(parsed.summary, parsed.honestCheck, parsed.detail, parsed.text) || "Here is the honest breakdown.",
      why: firstText(parsed.why, parsed.honestCheck, parsed.detail),
      estTime: firstText(parsed.estTime, parsed.estimatedTime) || "10 mins",
      estCost: firstText(parsed.estCost, parsed.estimatedCost) || "₹0 - ₹50",
      safetyNote: firstText(parsed.safetyNote),
      alternative: firstText(parsed.alternative),
      toolsOrIngredients: Array.isArray(parsed.toolsOrIngredients)
        ? parsed.toolsOrIngredients
        : Array.isArray(parsed.neededItems)
        ? parsed.neededItems
        : [],
      steps: normalizeSteps(parsed.steps)
    });
  } catch (error) {
    console.error("LifePatch NVIDIA Error:", error.message);
    return res.status(200).json({
      verdict: "TRICKY",
      provider: "demo-fallback",
      category,
      title: "AI Busy — Safe Quick Guide",
      summary: "NVIDIA free tier abhi thoda slow/busy hai. Tab tak basic safety steps follow karo.",
      why: `Server response delayed (${error.message.slice(0, 60)}). 10 second baad dobara try kar sakte ho.`,
      estTime: "5-10 mins",
      estCost: "₹0 - ₹50",
      safetyNote: "Electrical ya gas equipment par kaam karne se pehle main supply zaroor band karo.",
      alternative: "Fix ya Cook tab ke 24 instant offline guides bina internet ke bhi khul jayenge.",
      toolsOrIngredients: ["Basic Home Tools"],
      steps: normalizeSteps([
        {
          title: "Turn Off Main Power / Gas",
          instruction: "Kisi bhi repair se pehle switch off karo aur area ko dry aur safe check karo.",
          warning: "Live wire ya gas leak par khud experiment mat karo.",
          durationSec: 0
        },
        {
          title: "Retry or Check Offline Guides",
          instruction: "10 second baad dobara Get Verdict dabao ya neeche Fix/Cook tab se offline guide kholo.",
          warning: "",
          durationSec: 0
        }
      ])
    });
  }
}