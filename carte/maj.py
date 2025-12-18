import os
import requests
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

# Configuration
TILE_SERVER = "https://tile.openstreetmap.org"
OUTPUT_DIR = "src/main/resources/public/tiles"
MIN_ZOOM = 5
MAX_ZOOM = 8
USER_AGENT = "AirportProjectTileDownloader/1.0"

# 4 threads = 4 req/s maximum → acceptable pour OSM
THREADS = 4
DELAY = 0.25  # 250 ms entre requêtes par thread

def download_tile(task):
    z, x, y = task
    url = f"{TILE_SERVER}/{z}/{x}/{y}.png"
    output_path = f"{OUTPUT_DIR}/{z}/{x}"
    os.makedirs(output_path, exist_ok=True)

    tile_file = f"{output_path}/{y}.png"

    # Skip si existe
    if os.path.exists(tile_file):
        return True

    try:
        headers = {"User-Agent": USER_AGENT}
        time.sleep(DELAY)
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            with open(tile_file, "wb") as f:
                f.write(response.content)
            return True
        return False
    except Exception:
        return False

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    tasks = []
    for z in range(MIN_ZOOM, MAX_ZOOM + 1):
        max_tile = 2 ** z
        for x in range(max_tile):
            for y in range(max_tile):
                tasks.append((z, x, y))

    total = len(tasks)
    print(f"📥 Téléchargement de {total:,} tuiles (zoom {MIN_ZOOM}-{MAX_ZOOM})")

    done = 0
    ok = 0

    with ThreadPoolExecutor(max_workers=THREADS) as executor:
        futures = {executor.submit(download_tile, t): t for t in tasks}

        for future in as_completed(futures):
            done += 1
            if future.result():
                ok += 1

            if done % 50 == 0:
                print(f"Progression: {done}/{total} "
                      f"({done/total*100:.1f}%) - OK: {ok}")

    print("✔️ Terminé !")

if __name__ == "__main__":
    main()
