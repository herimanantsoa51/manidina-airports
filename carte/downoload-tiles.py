import os
import requests
from concurrent.futures import ThreadPoolExecutor

# Configuration
TILE_SERVER = "https://tile.openstreetmap.org"
OUTPUT_DIR = "src/main/resources/public/tiles"
MAX_ZOOM = 4  # Zoom 0 à 4
USER_AGENT = "AirportProjectTileDownloader/1.0"

def download_tile(z, x, y):
    url = f"{TILE_SERVER}/{z}/{x}/{y}.png"
    output_path = f"{OUTPUT_DIR}/{z}/{x}"
    os.makedirs(output_path, exist_ok=True)
    
    tile_file = f"{output_path}/{y}.png"
    
    if os.path.exists(tile_file):
        return f"Skip {z}/{x}/{y}"
    
    try:
        headers = {"User-Agent": USER_AGENT}
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            with open(tile_file, 'wb') as f:
                f.write(response.content)
            return f"OK {z}/{x}/{y}"
        else:
            return f"ERROR {z}/{x}/{y}: {response.status_code}"
    except Exception as e:
        return f"FAILED {z}/{x}/{y}: {str(e)}"

def get_tile_range(zoom):
    max_tile = 2 ** zoom
    return range(max_tile), range(max_tile)

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    tasks = []
    for z in range(MAX_ZOOM + 1):
        x_range, y_range = get_tile_range(z)
        for x in x_range:
            for y in y_range:
                tasks.append((z, x, y))
    
    print(f"Téléchargement de {len(tasks)} tuiles...")
    
    with ThreadPoolExecutor(max_workers=8) as executor:
        results = executor.map(lambda t: download_tile(*t), tasks)
        for result in results:
            print(result)

if __name__ == "__main__":
    main()
