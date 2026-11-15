import os
import subprocess
import json
import matplotlib
matplotlib.use('Agg') # Headless rendering
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

def main():
    print("==============================================================================")
    print("Running Full CampusConnect Algorithmic Benchmark Pipeline")
    print("==============================================================================\n")

    os.makedirs("benchmarks/data", exist_ok=True)
    os.makedirs("benchmarks/results", exist_ok=True)

    # 1. Run Data Generator
    print("Generating synthetic Pune geographic test datasets...")
    subprocess.run(["python", "benchmarks/generate_data.py"], check=True)

    # 2. Compile C++ Benchmark Harness
    print("\nCompiling C++ Benchmark Harness with g++ -O2 -std=c++17...")
    compile_cmd = [
        "g++", "-O2", "-std=c++17",
        "-I", "engine/include",
        "-I", "engine/src",
        "benchmarks/benchmark_harness.cpp",
        "-o", "benchmarks/benchmark_harness.exe"
    ]
    subprocess.run(compile_cmd, check=True)
    print("Compiled benchmarks/benchmark_harness.exe successfully!")

    # 3. Execute Harness
    print("\nExecuting native benchmarks...")
    subprocess.run(["benchmarks/benchmark_harness.exe"], check=True)

    # 4. Generate Visual Matplotlib Plots
    print("\nGenerating benchmark plots with matplotlib...")

    # Plot 1: Closest Pair Runtime Curves O(n^2) vs O(n log n)
    df_cp = pd.read_csv("benchmarks/results/closest_pair_benchmark.csv")
    plt.figure(figsize=(9, 5))
    
    # Filter valid brute force points
    bf_valid = df_cp[df_cp["BruteForce_ms"] > 0]
    plt.plot(bf_valid["N"], bf_valid["BruteForce_ms"], "o--", color="#FF7171", label="Brute-Force O(n²)", linewidth=2)
    plt.plot(df_cp["N"], df_cp["DC_ms"], "s-", color="#9FA0FF", label="Divide & Conquer O(n log n)", linewidth=2.5)
    plt.plot(df_cp["N"], df_cp["SweepLine_ms"], "^-.", color="#1F2040", label="Sweep-Line O(n log n)", linewidth=2)

    plt.xscale("log")
    plt.yscale("log")
    plt.xlabel("Input Size N (Points across Pune)", fontsize=11, fontweight="bold")
    plt.ylabel("Execution Time (milliseconds)", fontsize=11, fontweight="bold")
    plt.title("Closest Pair of Points: O(n²) Brute Force vs O(n log n) D&C", fontsize=13, fontweight="bold")
    plt.grid(True, which="both", ls="--", alpha=0.5)
    plt.legend(fontsize=10)
    plt.tight_layout()
    plt.savefig("benchmarks/results/closest_pair_runtime.png", dpi=200)
    plt.close()
    print("Saved benchmarks/results/closest_pair_runtime.png")

    # Plot 2: TSP Routing Held-Karp vs 2-Opt
    df_tsp = pd.read_csv("benchmarks/results/tsp_benchmark.csv")
    fig, ax1 = plt.subplots(figsize=(9, 5))

    ax1.set_xlabel("Number of Stops (Stops in Pune)", fontsize=11, fontweight="bold")
    ax1.set_ylabel("Execution Time (ms)", color="#1F2040", fontsize=11, fontweight="bold")
    ax1.plot(df_tsp["Stops"], df_tsp["HeldKarp_Exact_ms"], "o-", color="#FF7171", label="Held-Karp Exact DP O(n² 2ⁿ)", linewidth=2.5)
    ax1.plot(df_tsp["Stops"], df_tsp["TwoOpt_Approx_ms"], "s--", color="#9FA0FF", label="Nearest-Neighbor + 2-Opt", linewidth=2)
    ax1.set_yscale("log")
    ax1.tick_params(axis='y', labelcolor="#1F2040")

    ax2 = ax1.twinx()
    ax2.set_ylabel("Approximation Ratio (Approx / Exact)", color="#2E7D32", fontsize=11, fontweight="bold")
    ax2.plot(df_tsp["Stops"], df_tsp["Approx_Ratio"], "^:", color="#2E7D32", label="Approximation Ratio", linewidth=2)
    ax2.set_ylim(0.95, 1.25)
    ax2.tick_params(axis='y', labelcolor="#2E7D32")

    plt.title("TSP Route Sequencing: Held-Karp Exact DP vs 2-Opt Approximation", fontsize=13, fontweight="bold")
    fig.tight_layout()
    plt.savefig("benchmarks/results/tsp_scaling.png", dpi=200)
    plt.close()
    print("Saved benchmarks/results/tsp_scaling.png")

    print("\n==============================================================================")
    print("Benchmark execution & plotting completed successfully!")
    print("==============================================================================")

if __name__ == "__main__":
    main()

