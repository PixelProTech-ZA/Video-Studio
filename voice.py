import json, time, getpass, urllib.request, urllib.error
API = "https://api.json2video.com/v2/movies"
VIDEO = "https://pixelprotech-video-studio.lindokuhlerojasmabika.workers.dev/lab.mp4"
VOICE = "en-ZA-LeahNeural"  # or en-ZA-LukeNeural
LINES = [
    (0.3, "Tech trouble? Talk to Pixel Pro Tech."),
    (4.3, "Monday morning, and one computer is stuck."),
    (8.3, "Call Pixel Pro Tech. We come to you."),
    (13.2, "We repair and upgrade, only with your approval."),
    (18.3, "And just like that, the lab is back!"),
    (22.2, "WhatsApp oh six four, oh six three, oh five seven five."),
]
key = getpass.getpass("JSON2Video API key (hidden): ").strip()

def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                 headers={"x-api-key": key, "Content-Type": "application/json", "User-Agent": "pixelprotech"})
    try:
        with urllib.request.urlopen(req) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"JSON2Video error {e.code}: {e.read().decode()[:300]}")

elements = [{"type": "video", "src": VIDEO, "duration": 27}]
elements += [{"type": "voice", "text": t, "voice": VOICE, "start": s} for s, t in LINES]
END = {"duration": 4, "background-color": "#0d0b16", "elements": [
    {"type": "image", "src": VIDEO.replace("lab.mp4", "icon-512.png"), "position": "custom", "x": 297, "y": 420, "width": 486, "height": 486, "duration": -2},
    {"type": "text", "text": "PixelProTech Solutions\npixelprotechsolutions.co.za", "duration": -2, "position": "custom", "x": 0, "y": 960, "width": 1080, "height": 400,
     "settings": {"font-family": "Space Grotesk", "font-size": "56px", "font-weight": "700", "color": "#ffffff", "vertical-position": "center"}},
]}
job = call(API, {"resolution": "custom", "width": 1080, "height": 1920, "quality": "high",
                 "scenes": [{"duration": 27, "elements": elements}, END]})
print("Rendering, please wait...")
for _ in range(90):
    time.sleep(8)
    movie = call(API + "?project=" + job["project"])["movie"]
    if movie["status"] == "done":
        print("\nDONE. Download here:\n" + movie["url"]); break
    if movie["status"] == "error":
        raise SystemExit("Render failed: " + str(movie.get("message")))
else:
    print("Still rendering. Project ID:", job["project"])
