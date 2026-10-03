import cv2
import numpy as np
import os
import shutil

# Ensure directories exist
os.makedirs('client/public/avatars/female', exist_ok=True)
os.makedirs('client/public/avatars/male', exist_ok=True)

def extract_avatars(image_path, output_dir, expected_count=20):
    img = cv2.imread(image_path)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Threshold to find the boxes. The boxes have borders.
    # We can detect edges or use a threshold
    blur = cv2.GaussianBlur(gray, (5,5), 0)
    edges = cv2.Canny(blur, 50, 150)
    
    # Dilate to close contours
    kernel = np.ones((5,5), np.uint8)
    dilated = cv2.dilate(edges, kernel, iterations=1)
    
    contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    # Filter contours by size
    boxes = []
    for c in contours:
        x, y, w, h = cv2.boundingRect(c)
        area = w * h
        # 1024x1024 image. 20 boxes -> each box is approx 200x200 = 40000 area.
        if 15000 < area < 80000 and 0.6 < w/h < 1.4:
            boxes.append((x, y, w, h))
            
    # Sort boxes top-to-bottom, left-to-right
    # Sort by Y first, then group into rows and sort by X
    boxes.sort(key=lambda b: b[1])
    
    rows = []
    current_row = []
    current_y = boxes[0][1] if boxes else 0
    for b in boxes:
        if abs(b[1] - current_y) < 50:
            current_row.append(b)
        else:
            current_row.sort(key=lambda x: x[0])
            rows.extend(current_row)
            current_row = [b]
            current_y = b[1]
    if current_row:
        current_row.sort(key=lambda x: x[0])
        rows.extend(current_row)
        
    print(f"Found {len(rows)} boxes for {image_path}")
    
    # If we didn't find exactly 20, let's fallback to manual offset tuning
    if len(rows) != 20:
        print("Falling back to manual tuned cropping...")
        return False
        
    for i, (x, y, w, h) in enumerate(rows):
        # Crop slightly inside to avoid border
        padding_x = int(w * 0.05)
        padding_y = int(h * 0.05)
        roi = img[y+padding_y:y+h-padding_y, x+padding_x:x+w-padding_x]
        roi_resized = cv2.resize(roi, (200, 200))
        cv2.imwrite(f"{output_dir}/{i+1}.jpg", roi_resized)
        
    return True

f_success = extract_avatars('/Users/sahil/.gemini/antigravity-cli/brain/475ca56b-af7f-4722-8605-1eb8759f5c63/female_avatars_sheet_1791000788069.jpg', 'client/public/avatars/female')
m_success = extract_avatars('/Users/sahil/.gemini/antigravity-cli/brain/475ca56b-af7f-4722-8605-1eb8759f5c63/male_avatars_sheet_1791000801680.jpg', 'client/public/avatars/male')

if not f_success or not m_success:
    print("Writing fallback...")
    
