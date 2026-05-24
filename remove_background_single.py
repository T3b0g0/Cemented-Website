import sys
import os
from PIL import Image, ImageDraw

def remove_background(img_path):
    if not os.path.exists(img_path):
        print(f"Error: File not found at {img_path}")
        return
        
    try:
        img = Image.open(img_path).convert("RGBA")
        width, height = img.size
        
        # Test corners
        corners = [
            (0, 0),
            (width - 1, 0),
            (0, height - 1),
            (width - 1, height - 1)
        ]
        
        bg_removed = False
        for corner in corners:
            r, g, b, a = img.getpixel(corner)
            if a == 0:
                continue
                
            is_white = r > 230 and g > 230 and b > 230
            is_black = r < 25 and g < 25 and b < 25
            
            if is_white or is_black:
                # Convert back to transparent
                ImageDraw.floodfill(img, corner, (0, 0, 0, 0), thresh=45)
                bg_removed = True
                
        if bg_removed:
            # Overwrite the file as PNG to preserve alpha
            img.save(img_path, "PNG")
            print("Background removed successfully.")
        else:
            print("No solid background detected.")
            
    except Exception as e:
        print(f"Error removing background: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        remove_background(sys.argv[1])
    else:
        print("Error: No image path provided.")
