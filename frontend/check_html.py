with open('services.html', 'r', encoding='utf-8') as f:
    html = f.read()

# The file was cut off - the button and rest of the page is missing
# Let's see what's at the end
print('Last 300 chars:')
print(repr(html[-300:]))
print()
print('Length:', len(html))
