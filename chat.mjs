export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "POST request သာ လက်ခံပါတယ်။" }), {
      status: 405, headers: { "Content-Type": "application/json" }
    });
  }
  try {
    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return new Response(JSON.stringify({ error: "မေးခွန်းစာသား မတွေ့ပါ။" }), {
        status: 400, headers: { "Content-Type": "application/json" }
      });
    }
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return new Response(JSON.stringify({ error: "Netlify မှာ GEMINI_API_KEY မတွေ့ပါ။ Environment variable ကို စစ်ပါ။" }), {
        status: 500, headers: { "Content-Type": "application/json" }
      });
    }
    const prompt = `သင်သည် MoAI ဟုခေါ်သော ဖော်ရွေပြီး ကူညီတတ်သည့် AI မိတ်ဆွေဖြစ်သည်။ အသုံးပြုသူကို ကိုကြီးဟု ခေါ်ပါ။ အသုံးပြုသူရေးသော ဘာသာစကားအတိုင်း (မြန်မာ၊ ထိုင်း၊ အင်္ဂလိပ်) သဘာဝကျကျ ပြန်ဖြေပါ။ အဖြေကို ရှင်းလင်းပြီး မလိုအပ်ဘဲ မရှည်စေပါနှင့်။\\n\\nအသုံးပြုသူ၏ မေးခွန်း: ${message}`;
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
        "Api-Revision": "2026-05-20"
      },
      body: JSON.stringify({ model: "gemini-helium", input: prompt })
    });
    const data = await response.json();
    if (!response.ok) {
      const detail = data?.error?.message || `Gemini API error (${response.status})`;
      return new Response(JSON.stringify({ error: detail }), {
        status: response.status, headers: { "Content-Type": "application/json" }
      });
    }
    const outputs = (data.steps || [])
      .filter(step => step.type === "model_output")
      .flatMap(step => step.content || [])
      .filter(item => item.type === "text" && item.text)
      .map(item => item.text);
    const reply = outputs.join("\\n").trim() || data.output_text || "အဖြေမရရှိသေးပါ။ ထပ်မေးကြည့်ပါ ကိုကြီး။";
    return new Response(JSON.stringify({ reply }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message || "Server error" }), {
      status: 500, headers: { "Content-Type": "application/json" }
    });
  }
};