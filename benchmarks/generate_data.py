import os
import random
import json
import math

PUNE_CENTERS = [
    {"name": "Kondhwa", "lat": 18.4636, "lng": 73.8682},
    {"name": "Kothrud", "lat": 18.5074, "lng": 73.8077},
    {"name": "Hinjewadi", "lat": 18.5913, "lng": 73.7389},
    {"name": "Kharadi", "lat": 18.5515, "lng": 73.9348},
    {"name": "Hadapsar", "lat": 18.5089, "lng": 73.9260},
    {"name": "Baner", "lat": 18.5590, "lng": 73.7868},
    {"name": "Viman Nagar", "lat": 18.5679, "lng": 73.9143},
]

def generate_points(n: int, distribution: str = "clustered"):
    points = []
    for i in range(n):
        if distribution == "clustered":
            center = random.choice(PUNE_CENTERS)
            # Gaussian distribution around Pune suburb cluster
            lat = random.gauss(center["lat"], 0.015)
            lng = random.gauss(center["lng"], 0.015)
            label = f"{center['name']}_pt_{i}"
        else:
            # Uniform distribution across Pune metropolitan bounds
            lat = random.uniform(18.42, 18.62)
            lng = random.uniform(73.72, 73.96)
            label = f"Uniform_pt_{i}"

        points.append({
            "id": f"p_{i+1}",
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "label": label
        })
    return points

if __name__ == "__main__":
    os.makedirs("benchmarks/data", exist_ok=True)
    random.seed(42)

    for n in [10, 100, 1000, 10000, 100000]:
        pts = generate_points(n, "clustered")
        with open(f"benchmarks/data/points_{n}.json", "w") as f:
            json.dump(pts, f)
        print(f"Generated {n} clustered Pune coordinates -> benchmarks/data/points_{n}.json")

