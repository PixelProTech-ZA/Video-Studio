// PixelProTech video generator (Cloudflare Worker)
// Needs: AI binding "AI", secrets JSON2VIDEO_API_KEY and ADMIN_PASSWORD
const J2V = "https://api.json2video.com/v2/movies";
const SIZE = { vertical: [1080, 1920], horizontal: [1920, 1080], squared: [1080, 1080] };
const json = (d, s = 200) => Response.json(d, { status: s });

async function script(env, b) {
  const n = Math.max(2, Math.min(8, Math.round(b.seconds / 6)));
  const r = await env.AI.run(env.MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    max_tokens: 1500,
    messages: [
      { role: "system", content: 'Write a short company video script. Reply with JSON only: {"scenes":[{"headline":"max 5 words","narration":"spoken text","visual":"photo description with no text or logos in it"}]}. Exactly ' + n + " scenes, about " + Math.round(b.seconds * 2.3) + " narration words in total. Plain South African English. Never invent prices, statistics, awards, guarantees or testimonials." },
      { role: "user", content: "Company: " + b.company + "\nVideo request: " + b.prompt }
    ]
  });
  const out = r.response ?? r.choices?.[0]?.message?.content;
  const data = typeof out === "string" ? JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)) : out;
  if (!data?.scenes?.length) throw new Error("No script returned. Try again.");
  return data;
}

function movie(b) {
  const [w, h] = SIZE[b.format] || SIZE.vertical;
  const colour = /^#[0-9a-f]{6}$/i.test(b.colour) ? b.colour : "#7b2fff";
  const text = (t, pos, px) => ({ type: "text", text: t, duration: -2, "fade-in": 0.4, settings: { "font-family": "Space Grotesk", "font-size": px + "px", "font-weight": "700", color: "#ffffff", "text-shadow": "0 3px 14px #000", "vertical-position": pos } });
  const scenes = b.scenes.slice(0, 8).map((s, i) => ({
    ...(i ? { transition: { style: "fade", duration: 0.5 } } : {}),
    "background-color": "#0d0b16",
    elements: [
      ...(b.draft ? [] : [{ type: "image", prompt: String(s.visual || s.headline) + ", professional cinematic photograph, soft natural light, sharp focus, rich colour, no text, no logos", resize: "cover", position: "center-center", zoom: i % 2 ? -2 : 2, correction: { brightness: -0.12 }, model: "flux-schnell", "aspect-ratio": b.format, duration: -2 }]),
      text(String(s.headline).slice(0, 60), "top", 72),
      { type: "voice", text: String(s.narration).slice(0, 500), voice: b.voice, "extra-time": 0.7 }
    ]
  }));
  const logo = Math.round(Math.min(w, h) * 0.45), top = Math.round(h * 0.14);
  scenes.push({ duration: 4, "background-color": "#0d0b16", elements: [
    { type: "image", src: "https://pixelprotech-video-studio.lindokuhlerojasmabika.workers.dev/icon-512.png", position: "custom", x: Math.round((w - logo) / 2), y: top, width: logo, height: logo, duration: -2 },
    { ...text([b.company, ...String(b.cta || "").split("|"), "pixelprotechsolutions.co.za"].filter(Boolean).join("\n"), "center", 56), position: "custom", x: 0, y: top + logo, width: w, height: h - top - logo }
  ] });
  return {
    resolution: "custom", width: w, height: h, quality: b.draft ? "low" : "high", scenes,
    elements: [{ type: "audio", src: "https://pixelprotech-video-studio.lindokuhlerojasmabika.workers.dev/tune.mp3", volume: 0.15, loop: -1, duration: -2, "fade-out": 2 }, { type: "subtitles", language: "en", settings: { style: "boxed-word", "font-size": 64, position: "bottom-center", "box-color": colour } }]
  };
}

async function j2v(env, url, init = {}) {
  const r = await fetch(url, { ...init, headers: { "x-api-key": env.JSON2VIDEO_API_KEY, "Content-Type": "application/json" } });
  const d = await r.json();
  if (!r.ok || d.success === false) throw new Error(d.message || "JSON2Video error " + r.status);
  return d;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (!env.ADMIN_PASSWORD || decodeURIComponent(req.headers.get("x-admin") || "") !== env.ADMIN_PASSWORD) return json({ error: "Wrong password, or ADMIN_PASSWORD is not set." }, 401);
    try {
      if (u.pathname === "/api/status") return json(await j2v(env, J2V + "?project=" + encodeURIComponent(u.searchParams.get("project"))));
      const b = await req.json();
      if (u.pathname === "/api/script") return json(await script(env, b));
      if (u.pathname === "/api/render") return json(await j2v(env, J2V, { method: "POST", body: JSON.stringify(movie(b)) }));
      return json({ error: "Not found" }, 404);
    } catch (e) { return json({ error: e.message }, 502); }
  }
};
