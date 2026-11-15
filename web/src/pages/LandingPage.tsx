import React from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Compass,
  Clock,
  Coins,
  Network,
  Route,
  ArrowRight,
  ShieldCheck,
  Zap,
  Users,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { CampusMap } from '../components/map/CampusMap.js';
import { siteConfig } from '../config/site.js';
import { useAuth } from '../context/AuthContext.js';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <>
      <SEO
        title="CampusConnect | Student Transit &amp; Carpool Synchronizer"
        description="Real-time carpooling and campus transit synchronizer for VIT Pune students. Features D&amp;C closest-pair clustering, greedy schedule sync, and DP cost allocation."
        canonicalPath="/"
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
        {/* Subtle background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-primary/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            {/* Academic Project Badge */}
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-surface text-brand-text text-xs font-bold mb-6 shadow-sm border border-brand-border">
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              <span>DAA Course Academic Project &bull; VIT Pune</span>
            </div>

            <h1 className="text-brand-text mb-6">
              Real-Time Carpool &amp; Transit{' '}
              <span className="text-brand-primary underline decoration-brand-surface decoration-wavy">
                Synchronizer
              </span>
            </h1>

            <p className="text-base sm:text-lg text-brand-text-muted leading-relaxed mb-8">
              Empowering students and faculty across Pune to synchronize shared commutes, eliminate
              campus gate bottlenecks, and split fuel costs transparently using rigorous Design &amp;
              Analysis of Algorithms techniques.
            </p>

            {/* Hero CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/find-pool"
                className="px-6 py-3 rounded-xl bg-brand-primary text-brand-text font-bold shadow-lg hover:bg-brand-primary-hover hover:shadow-xl transition-all flex items-center space-x-2 min-h-[48px]"
              >
                <span>Find a Ride</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/algo-lab"
                className="px-6 py-3 rounded-xl bg-brand-card text-brand-text font-bold border border-brand-border hover:bg-brand-surface/60 transition-colors flex items-center space-x-2 min-h-[48px]"
              >
                <Compass className="w-4 h-4 text-brand-primary" />
                <span>Interactive Algorithm Lab</span>
              </Link>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-12 pt-8 border-t border-brand-border">
              <div className="p-3 bg-brand-card rounded-xl border border-brand-border shadow-sm">
                <div className="text-2xl font-extrabold text-brand-primary">42+</div>
                <div className="text-xs text-brand-text-muted mt-1">Pune Commuters</div>
              </div>
              <div className="p-3 bg-brand-card rounded-xl border border-brand-border shadow-sm">
                <div className="text-2xl font-extrabold text-brand-primary">O(n log n)</div>
                <div className="text-xs text-brand-text-muted mt-1">D&amp;C Clustering</div>
              </div>
              <div className="p-3 bg-brand-card rounded-xl border border-brand-border shadow-sm">
                <div className="text-2xl font-extrabold text-brand-primary">100%</div>
                <div className="text-xs text-brand-text-muted mt-1">Zero Rounding Drift</div>
              </div>
              <div className="p-3 bg-brand-card rounded-xl border border-brand-border shadow-sm">
                <div className="text-2xl font-extrabold text-brand-primary">48 veh/m</div>
                <div className="text-xs text-brand-text-muted mt-1">Campus Gate Max Flow</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Campus Map Section */}
      <section className="py-12 bg-brand-surface/20 border-y border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-brand-primary uppercase tracking-wider mb-2">
                <NavigationIcon className="w-4 h-4" />
                <span>Live Geospatial Visualization</span>
              </div>
              <h2 className="text-brand-text">Active Commuter Corridors in Pune</h2>
              <p className="text-sm text-brand-text-muted mt-1 max-w-xl">
                Observe live driver and rider locations synced via Supabase Realtime across Kothrud,
                Hinjewadi, Kharadi, Hadapsar, Baner, and Kondhwa.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-xl bg-brand-primary text-brand-text text-sm font-bold shadow hover:bg-brand-primary-hover transition-colors flex items-center space-x-1 w-fit min-h-[44px]"
            >
              <span>Open Full Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <CampusMap height="460px" />
        </div>
      </section>

      {/* DAA Algorithmic Foundation Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              DAA Course Syllabus Mapping
            </span>
            <h2 className="text-brand-text mt-2">Core Algorithmic Engines</h2>
            <p className="text-sm text-brand-text-muted mt-3">
              Each algorithm is implemented twice with identical JSON interfaces: first in C++17
              for peak native efficiency, and ported to TypeScript for seamless browser and serverless
              execution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Unit II: Divide & Conquer */}
            <div className="p-6 bg-brand-card rounded-2xl border border-brand-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-brand-primary/20 flex items-center justify-center text-brand-primary mb-4 font-bold">
                <Compass className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                Unit II &bull; Divide &amp; Conquer
              </span>
              <h3 className="text-lg font-bold text-brand-text mt-1 mb-2">
                Closest Pair &amp; Proximity Clustering
              </h3>
              <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                Reduces pair checking from quadratic brute force $O(n^2)$ down to $O(n \log n)$ via
                equirectangular Pune projection and geometric strip examination.
              </p>
              <div className="text-xs font-mono bg-brand-surface/40 p-2 rounded text-brand-text">
                Complexity: O(n log n) &bull; Sweep-Line: O(n log n)
              </div>
            </div>

            {/* Unit IV: Greedy Interval Scheduling */}
            <div className="p-6 bg-brand-card rounded-2xl border border-brand-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-brand-surface flex items-center justify-center text-brand-text mb-4 font-bold">
                <Clock className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                Unit IV &bull; Greedy Strategy
              </span>
              <h3 className="text-lg font-bold text-brand-text mt-1 mb-2">
                Timetable Synchronization
              </h3>
              <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                Selects optimal carpool departure times sorting by earliest finish time, maximizing
                the number of compatible riders within driver schedule windows.
              </p>
              <div className="text-xs font-mono bg-brand-surface/40 p-2 rounded text-brand-text">
                Complexity: O(m log m) &bull; Greedy Choice Property
              </div>
            </div>

            {/* Unit III: Dynamic Programming */}
            <div className="p-6 bg-brand-card rounded-2xl border border-brand-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center text-amber-600 mb-4 font-bold">
                <Coins className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                Unit III &bull; Dynamic Programming
              </span>
              <h3 className="text-lg font-bold text-brand-text mt-1 mb-2">
                Fair Knapsack Cost Allocation
              </h3>
              <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                Discrete bounded quota formulation using Hare-Niemeyer largest-remainder method.
                Guarantees zero rounding drift with 100% exact cost balance.
              </p>
              <div className="text-xs font-mono bg-brand-surface/40 p-2 rounded text-brand-text">
                Guarantee: Sum(Share_i) == Total_Cost &bull; Simulated
              </div>
            </div>

            {/* Unit V: Network Flows */}
            <div className="p-6 bg-brand-card rounded-2xl border border-brand-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 mb-4 font-bold">
                <Network className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                Unit V &bull; Network Flows
              </span>
              <h3 className="text-lg font-bold text-brand-text mt-1 mb-2">
                Campus Gate Flow &amp; Min-Cut
              </h3>
              <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                Models VIT Pune Upper Indira Nagar and Kondhwa gate avenues. Edmonds-Karp (BFS) and
                Ford-Fulkerson (DFS) identify exact saturated bottleneck edges.
              </p>
              <div className="text-xs font-mono bg-brand-surface/40 p-2 rounded text-brand-text">
                Edmonds-Karp: O(V * E^2) &bull; Min-Cut Bottlenecks
              </div>
            </div>

            {/* Unit VI: NP-Completeness & TSP */}
            <div className="p-6 bg-brand-card rounded-2xl border border-brand-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-950/40 flex items-center justify-center text-brand-danger mb-4 font-bold">
                <Route className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                Unit VI &bull; NP-Completeness &amp; ILP
              </span>
              <h3 className="text-lg font-bold text-brand-text mt-1 mb-2">
                Multi-Stop Route Sequencing
              </h3>
              <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                Exact Held-Karp dynamic programming for stops $\le 12$, complemented by greedy
                nearest-neighbor and iterative 2-opt local search with approximation ratio tracking.
              </p>
              <div className="text-xs font-mono bg-brand-surface/40 p-2 rounded text-brand-text">
                Held-Karp: O(n^2 * 2^n) &bull; 2-Opt Approximation
              </div>
            </div>

            {/* Benchmark Lab Card */}
            <div className="p-6 bg-gradient-to-br from-brand-primary/20 via-brand-surface/30 to-brand-card rounded-2xl border border-brand-primary/30 shadow-sm flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-brand-primary flex items-center justify-center text-brand-text mb-4 font-bold">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-brand-text mb-2">
                  Interactive Algorithm Lab
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Step through animated divide-and-conquer split lines, tweak gate capacities, and
                  observe runtime curves comparing C++ native vs TypeScript performance in real-time.
                </p>
              </div>
              <Link
                to="/algo-lab"
                className="px-4 py-2 bg-brand-primary text-brand-text text-xs font-bold rounded-xl shadow hover:bg-brand-primary-hover transition-colors flex items-center justify-center space-x-1 w-full min-h-[44px]"
              >
                <span>Launch Algorithm Lab</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* University Commuter Testimonials / Pune Suburbs */}
      <section className="py-16 bg-brand-surface/30 border-t border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-brand-text">Built for Pune Commuters</h2>
            <p className="text-xs text-brand-text-muted mt-2">
              Designed around actual Pune traffic corridors leading to the Kondhwa and Bibwewadi campuses.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 bg-brand-card rounded-xl border border-brand-border">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-brand-primary/30 flex items-center justify-center font-bold text-brand-text text-sm">
                  AR
                </div>
                <div>
                  <div className="font-bold text-sm text-brand-text">Aarav Ranade</div>
                  <div className="text-xs text-brand-text-muted">Kothrud &bull; IT Dept</div>
                </div>
              </div>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                "Sharing a ride from Paud Road to VIT Kondhwa saves 45 minutes of bus switching daily.
                The DP fair cost split keeps simulated fuel shares completely transparent."
              </p>
            </div>

            <div className="p-5 bg-brand-card rounded-xl border border-brand-border">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-brand-surface flex items-center justify-center font-bold text-brand-text text-sm">
                  PK
                </div>
                <div>
                  <div className="font-bold text-sm text-brand-text">Pooja Kulkarni</div>
                  <div className="text-xs text-brand-text-muted">Hinjewadi &bull; Computer Engg</div>
                </div>
              </div>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                "Finding peers along the Hinjewadi tech corridor with matching timetable windows
                used to be difficult. The greedy synchronization algorithm solved it automatically."
              </p>
            </div>

            <div className="p-5 bg-brand-card rounded-xl border border-brand-border">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-rose-100 flex items-center justify-center font-bold text-brand-danger text-sm">
                  SD
                </div>
                <div>
                  <div className="font-bold text-sm text-brand-text">Siddharth Deshmukh</div>
                  <div className="text-xs text-brand-text-muted">Kharadi &bull; Mechanical Engg</div>
                </div>
              </div>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                "The gate flow visualizer accurately spotted the morning rush bottleneck at Gate 1
                Indira Nagar, allowing drivers to reroute into the South parking deck."
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

function NavigationIcon(props: any) {
  return <Compass {...props} />;
}

export default LandingPage;

