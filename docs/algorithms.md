# CampusConnect Algorithmic Core Documentation

This document provides formal mathematical formulations, complexity analyses, recurrence relations, and syllabus mappings for the five algorithms powering **CampusConnect**.

---

## 1. Syllabus Unit Mapping

| Algorithm | Syllabus Unit | Strategy | Time Complexity | Space Complexity |
|---|---|---|---|---|
| **A. Spatial Proximity & Closest Pair** | Unit II | Divide & Conquer / Sweep-Line | $O(n \log n)$ | $O(n)$ |
| **B. Timetable Synchronization** | Unit IV | Greedy Method | $O(m \log m)$ | $O(m)$ |
| **C. Fair Cost Allocation** | Unit III | Dynamic Programming | $O(m \log m)$ | $O(m)$ |
| **D. Campus Gate Traffic Flow** | Unit V | Network Flows (Edmonds-Karp) | $O(V \cdot E^2)$ | $O(V^2 + E)$ |
| **E. Multi-Stop Route Sequencing** | Unit VI | Exact DP / 2-Opt Local Search | $O(n^2 \cdot 2^n)$ / $O(n^2)$ | $O(n \cdot 2^n)$ / $O(n)$ |

---

## 2. Algorithm A: Spatial Proximity & Closest Pair (Unit II)

### 2.1 Geographic Projection
Geographic coordinates $(\phi, \lambda) = (\text{lat}, \text{lng})$ on the Earth sphere ($R = 6371.0\text{ km}$) are mapped to local Cartesian coordinates $(x, y)$ via Equirectangular Projection centered on VIT Pune $(\phi_0 = 18.4636^\circ, \lambda_0 = 73.8682^\circ)$:

$$x = (\lambda - \lambda_0) \cdot \cos(\phi_0) \cdot \frac{\pi}{180} \cdot R$$

$$y = (\phi - \phi_0) \cdot \frac{\pi}{180} \cdot R$$

Within Pune metropolitan bounds ($\pm 25\text{ km}$ radius), local planar Euclidean distance $d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$ approximates great-circle spherical Haversine distance with distortion under $0.08\%$, enabling exact geometric strip checking in $O(n \log n)$.

### 2.2 Divide & Conquer Recurrence
1. **Divide:** Sort points by $x$. Divide into left half $P_L$ and right half $P_R$ at median $x_{\text{mid}}$.
2. **Conquer:** Recursively compute $\delta_L = \text{ClosestPair}(P_L)$ and $\delta_R = \text{ClosestPair}(P_R)$. Let $\delta = \min(\delta_L, \delta_R)$.
3. **Combine:** Build strip $S = \{ p \in P \mid |p.x - x_{\text{mid}}| < \delta \}$. Sort strip points by $y$. For each point $p_i \in S$, examine points $p_j$ with $p_j.y - p_i.y < \delta$. (Provably at most 7 points in the bounding box).

$$T(n) = 2T(n/2) + O(n \log n) \implies O(n \log n)$$

---

## 3. Algorithm B: Timetable Synchronization (Unit IV)

### 3.1 Interval Scheduling by Earliest Finish Time
Given student schedule intervals $\{ [s_i, f_i] \}_{i=1}^n$, sort intervals such that $f_1 \le f_2 \le \dots \le f_n$. Greedily accept interval $i$ if $s_i \ge f_{\text{last}}$.

### 3.2 Proof Sketch of Greedy-Choice Property
Let $i_1$ be the interval with the earliest finish time. Suppose an optimal solution $O$ selects $j_1 \ne i_1$ as its first interval. By definition, $f(i_1) \le f(j_1)$. Since $i_1$ finishes no later than $j_1$, replacing $j_1$ with $i_1$ in $O$ cannot conflict with any subsequent non-overlapping intervals $j_2, \dots, j_k \in O$. Hence, $O' = (O \setminus \{j_1\}) \cup \{i_1\}$ remains feasible and achieves identical cardinality $|O'| = |O|$. By induction, earliest finish time yields an optimal schedule.

---

## 4. Algorithm C: Fair Dynamic Programming Cost Allocation (Unit III)

### 4.1 Problem Formulation
Let $C_{\text{total}}$ be the total trip operating cost (fuel + toll in INR). Let $m$ be the number of riders. Each rider $i$ has detour distance $\Delta d_i \ge 0$, pickup order rank $o_i \in \{1, \dots, m\}$, and weekly frequency $f_i \in [1, 10]$.

**Composite Weight:**
$$W_i = \left( W_{\text{base}} + \alpha \Delta d_i + \beta (m - o_i + 1) \right) \cdot f_i$$

**Ideal Continuous Quota:**
$$q_i = C_{\text{total}} \cdot \frac{W_i}{\sum_{j=1}^m W_j}$$

### 4.2 Discrete Allocation via Largest-Remainder Method (Hare-Niemeyer)
1. **Base Integer Assignment:** $B_i = \lfloor q_i \rfloor$.
2. **Surplus Quota:** $R = C_{\text{total}} - \sum_{i=1}^m B_i$, where $0 \le R < m$.
3. **Sort Remainders:** Order riders descending by fractional remainder $r_i = q_i - B_i$.
4. **Allotment:** Assign $+1$ INR to the top $R$ riders.

**Invariants Guaranteed:**
- Zero rounding drift: $\sum_{i=1}^m \text{Share}_i = C_{\text{total}}$ strictly.
- Bounded error: $|\text{Share}_i - q_i| < 1.0\text{ INR}$ for all riders.
- Strictly simulated; no real money moves.

---

## 5. Algorithm D: Campus Gate Network Flows & Min-Cut (Unit V)

### 5.1 Directed Capacity Network
The campus gate network $G = (V, E)$ represents road links from city arrivals (Gate 1 Upper Indira Nagar, Gate 2 Kondhwa) to internal parking bays and classroom dispersal sinks, with capacities $c(u, v)$ in vehicles/minute.

### 5.2 Edmonds-Karp Algorithm
Computes augmenting paths using Breadth-First Search (BFS) in the residual graph $G_f$. BFS guarantees shortest augmenting paths, terminating in at most $O(V \cdot E)$ augmentations for total time complexity $O(V \cdot E^2)$.

### 5.3 Max-Flow Min-Cut Bottleneck Theorem
By the Max-Flow Min-Cut Theorem, the maximal flow value $|f^*|$ equals the capacity of the minimum $(s, t)$-cut $(S, T)$. Vertices reachable from the source $s$ in the final residual graph $G_f$ define $S$. Any forward edge $(u \in S, v \in T)$ with full saturation ($f(u, v) = c(u, v)$) represents a critical congestion bottleneck.

---

## 6. Algorithm E: Multi-Stop Route Sequencing (Unit VI)

### 6.1 NP-Completeness of TSP
The Traveling Salesperson Problem is NP-complete (Karp, 1972) via polynomial-time reduction from Directed Hamiltonian Cycle. **No polynomial-time algorithm is known for finding optimal TSP tours in general.**

### 6.2 Exact Held-Karp Dynamic Programming ($n \le 12$)
For routes with up to 12 stops, optimal sequencing is solved exactly using bitmask DP:

- **State:** $DP(S, u) =$ minimum distance visiting subset $S \subseteq V$ starting at $0$ and ending at $u \in S$.
- **Base Case:** $DP(\{0\}, 0) = 0$.
- **Recurrence:**
  $$DP(S, u) = \min_{v \in S \setminus \{u\}} \left[ DP(S \setminus \{u\}, v) + \text{dist}(v, u) \right]$$
- **Complexity:** $O(n^2 \cdot 2^n)$ time, $O(n \cdot 2^n)$ space.

### 6.3 Miller-Tucker-Zemlin (MTZ) Integer Linear Program Formulation
For formal verification, TSP can be formulated as an Integer Linear Program:

$$\min \sum_{i=0}^{n-1} \sum_{j=0}^{n-1} c_{ij} x_{ij}$$

Subject to:
$$\sum_{j=0, j \ne i}^{n-1} x_{ij} = 1 \quad \forall i, \quad \sum_{i=0, i \ne j}^{n-1} x_{ij} = 1 \quad \forall j$$
$$u_i - u_j + n x_{ij} \le n - 1 \quad \forall 1 \le i \ne j \le n - 1 \quad \text{(Subtour Elimination)}$$
$$x_{ij} \in \{0, 1\}, \quad u_i \in \mathbb{R}$$

### 6.4 Polynomial Approximation (Nearest-Neighbor + 2-Opt)
For $n > 12$ stops:
1. Construct initial tour via Greedy Nearest-Neighbor in $O(n^2)$.
2. Iteratively perform 2-opt edge reversals on $(i, i+1)$ and $(j, j+1)$ whenever $\text{dist}(i, j) + \text{dist}(i+1, j+1) < \text{dist}(i, i+1) + \text{dist}(j, j+1)$.
3. Terminate at local 2-opt optimum. Empirical approximation ratio $\rho = \frac{\text{approx}}{\text{exact}} \le 1.05 - 1.10$.

