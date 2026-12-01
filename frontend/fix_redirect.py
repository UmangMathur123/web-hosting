import sys
sys.stdout.reconfigure(encoding='utf-8')

files = ['about.html', 'contact.html']

for fname in files:
    with open(fname, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Fix the redirect
    old = "window.location.href='dashboard.html'"
    new = "document.getElementById('authModal').classList.remove('open');document.body.style.overflow=''"
    
    if old in content:
        content = content.replace(old, new)
        content = content.replace('>?</button>', '>\u2715</button>')
        with open(fname, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f'FIXED: {fname}')
    else:
        print(f'NOT FOUND in {fname}')
        idx = content.find('modal-close')
        if idx >= 0:
            ctx = content[idx:idx+200]
            # Show ascii only
            safe = ''.join(c if ord(c) < 128 else '?' for c in ctx)
            print(f'  Context: {safe}')
