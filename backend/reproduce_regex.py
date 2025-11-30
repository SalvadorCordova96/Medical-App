import re

patterns = [
    r'\bbuenos dias\b', 
    r'\bbuenos días\b'
]

compiled = [re.compile(p, re.IGNORECASE) for p in patterns]

text = "buenos días"

print(f"Testing '{text}' against patterns:")
for p in compiled:
    match = p.search(text)
    print(f"  Pattern '{p.pattern}': {match}")

if any(p.search(text) for p in compiled):
    print("MATCH FOUND")
else:
    print("NO MATCH")
