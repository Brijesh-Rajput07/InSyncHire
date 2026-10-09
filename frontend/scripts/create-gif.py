
import os
import glob
from PIL import Image

frames_dir = r"C:\Users\brajput\OneDrive - Buchanan Technologies Ltd\Desktop\insynchire\frontend\e2e\screenshots\gif-frames"
out_gif_screenshots = r"C:\Users\brajput\OneDrive - Buchanan Technologies Ltd\Desktop\insynchire\frontend\e2e\screenshots\signature-approve-loop.gif"
out_gif_artifacts = r"C:\Users\brajput\.gemini\antigravity-cli\brain\eee4772c-f0fd-4837-9ace-6720f03b20ea\signature-approve-loop.gif"

frame_files = sorted(glob.glob(os.path.join(frames_dir, "frame_*.png")))
if not frame_files:
    print("No frames found!")
    exit(1)

images = [Image.open(f) for f in frame_files]

# Save as animated GIF: 150ms duration per frame, loop indefinitely
images[0].save(
    out_gif_screenshots,
    save_all=True,
    append_images=images[1:],
    duration=150,
    loop=0,
    optimize=True
)

import shutil
if os.path.exists(r"C:\Users\brajput\.gemini\antigravity-cli\brain\eee4772c-f0fd-4837-9ace-6720f03b20ea"):
    shutil.copyfile(out_gif_screenshots, out_gif_artifacts)

print("GIF created successfully at:", out_gif_screenshots)
