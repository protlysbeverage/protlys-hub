from pathlib import Path
from PIL import Image

SOURCE = Path("public/protlys-logo-exact.png")
OUTLINE = Path("public/protlys-glass-outline.png")
FILL = Path("public/protlys-glass-fill.png")
SPLASH = Path("public/protlys-glass-splash.png")

image = Image.open(SOURCE).convert("RGBA")
width, height = image.size
pixels = image.load()
total = width * height

green = bytearray(total)
black = bytearray(total)
min_x, min_y, max_x, max_y = width, height, -1, -1

for y in range(height):
    for x in range(width):
        r, g, b, a = pixels[x, y]
        i = y * width + x
        if not a:
            continue
        if g >= 55 and g > r * 1.10 and g > b * 1.04:
            green[i] = 1
            min_x, min_y = min(min_x, x), min(min_y, y)
            max_x, max_y = max(max_x, x), max(max_y, y)
        if max(r, g, b) < 110:
            black[i] = 1

if max_x < min_x or max_y < min_y:
    raise RuntimeError("The official logo contains no detectable green glass fill.")

# Keep only dark components intersecting the green glass: its outline and the P,
# not the separate wordmark artwork.
visited = bytearray(total)
outline = bytearray(total)
for start in range(total):
    if not black[start] or visited[start]:
        continue
    stack = [start]
    visited[start] = 1
    component = []
    cx0 = cx1 = start % width
    cy0 = cy1 = start // width
    while stack:
        i = stack.pop()
        component.append(i)
        x, y = i % width, i // width
        cx0, cx1 = min(cx0, x), max(cx1, x)
        cy0, cy1 = min(cy0, y), max(cy1, y)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dy == 0:
                    continue
                nx, ny = x + dx, y + dy
                if 0 <= nx < width and 0 <= ny < height:
                    ni = ny * width + nx
                    if black[ni] and not visited[ni]:
                        visited[ni] = 1
                        stack.append(ni)
    intersects = not (cx1 < min_x or cx0 > max_x or cy1 < min_y or cy0 > max_y)
    if intersects:
        for i in component:
            outline[i] = 1

# Preserve antialiased edges around the original logo artwork.
expanded_outline = bytearray(outline)
for i, selected in enumerate(outline):
    if not selected:
        continue
    x, y = i % width, i // width
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                r, g, b, a = pixels[nx, ny]
                if a and max(r, g, b) < 235 and max(r, g, b) - min(r, g, b) < 95:
                    expanded_outline[ny * width + nx] = 1

expanded_fill = bytearray(green)
for i, selected in enumerate(green):
    if not selected:
        continue
    x, y = i % width, i // width
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                r, g, b, a = pixels[nx, ny]
                if a and g > r * 1.02 and g > b * 1.01:
                    expanded_fill[ny * width + nx] = 1

selected_indices = [i for i, v in enumerate(expanded_outline) if v]
selected_indices.extend(i for i, v in enumerate(expanded_fill) if v)
if not selected_indices:
    raise RuntimeError("Could not isolate the official glass artwork.")

xs = [i % width for i in selected_indices]
ys = [i // width for i in selected_indices]
left, top = max(0, min(xs) - 4), max(0, min(ys) - 4)
right, bottom = min(width, max(xs) + 5), min(height, max(ys) + 5)
crop_width, crop_height = right - left, bottom - top

outline_image = Image.new("RGBA", (crop_width, crop_height), (0, 0, 0, 0))
fill_image = Image.new("RGBA", (crop_width, crop_height), (0, 0, 0, 0))
outline_pixels = outline_image.load()
fill_pixels = fill_image.load()

for y in range(top, bottom):
    for x in range(left, right):
        i = y * width + x
        r, g, b, a = pixels[x, y]
        if expanded_outline[i]:
            outline_pixels[x - left, y - top] = (r, g, b, a)
        if expanded_fill[i]:
            fill_pixels[x - left, y - top] = (r, g, b, a)

outline_image.save(OUTLINE, format="PNG", optimize=True)
fill_image.save(FILL, format="PNG", optimize=True)

glass = Image.alpha_composite(fill_image, outline_image)
glass.thumbnail((330, 410), Image.Resampling.LANCZOS)
splash = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
splash.alpha_composite(glass, ((512 - glass.width) // 2, (512 - glass.height) // 2))
splash.save(SPLASH, format="PNG", optimize=True)

if not outline_image.getbbox() or not fill_image.getbbox() or splash.size != (512, 512):
    raise RuntimeError("Generated Protlys glass assets failed validation.")

print(f"Extracted official glass from {SOURCE}: crop={crop_width}x{crop_height}; splash=512x512.")
