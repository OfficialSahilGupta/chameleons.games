import os
from PIL import Image

def convert_to_webp(folder):
    for f in os.listdir(folder):
        if f.endswith('.jpg'):
            path = os.path.join(folder, f)
            img = Image.open(path)
            webp_path = path.replace('.jpg', '.webp')
            img.save(webp_path, 'WEBP', quality=85)
            os.remove(path)

convert_to_webp('client/public/avatars/female')
convert_to_webp('client/public/avatars/male')
print("Done")
