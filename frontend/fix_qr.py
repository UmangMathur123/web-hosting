import base64, re

# Read correct QR image
with open('public/qr-code-final.png', 'rb') as f:
    raw = f.read()

# Encode new base64
is_jpg = raw[:2] == b'\xff\xd8'
mime = 'image/jpeg' if is_jpg else 'image/png'
new_b64 = f'data:{mime};base64,' + base64.b64encode(raw).decode()

# Read services.html
with open('services.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Find the old base64 image tag using regex
pattern = r'<img src="data:image/[^;]+;base64,[^"]+"[^>]*>'
match = re.search(pattern, html)

if match:
    old_img_tag = match.group(0)
    print(f"Found old img tag of length {len(old_img_tag)}")
    
    new_img_tag = f'<img src="{new_b64}" alt="GPay QR Code" style="width:240px;height:240px;object-fit:contain;display:block;border-radius:0.75rem;"/>'
    html = html.replace(old_img_tag, new_img_tag)
    
    with open('services.html', 'w', encoding='utf-8') as f:
        f.write(html)
    print("SUCCESS: services.html updated with correct QR base64.")
else:
    print("ERROR: Could not find old base64 img tag in services.html")
