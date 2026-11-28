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
  GraduationCap,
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
      <section className="pt-12 pb-16 md:pt-16 md:pb-24 border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            {/* Academic Project Badge */}
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-md bg-brand-surface text-brand-text text-xs font-medium mb-6 border border-brand-border">
              <GraduationCap className="w-3.5 h-3.5 text-brand-primary" />
              <span>DAA Academic Project &bull; VIT Pune</span>
            </div>

            <h1 className="text-brand-text mb-4">
              Real-Time Transit &amp; Carpool{' '}
              <span className="text-brand-primary">Synchronizer</span>
            </h1>

            <p className="text-sm sm:text-base text-brand-text-muted leading-relaxed mb-8 max-w-2xl mx-auto">
              A synchronized commuting and route optimization system for students and faculty at
              VIT Pune. Coordinates shared rides, models campus gate bottlenecks, and distributes fuel
              costs using core algorithmic paradigms.
            </p>

            {/* Hero CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/find-pool"
                className="px-5 py-2.5 rounded-md bg-brand-primary text-white text-sm font-medium hover:bg-brand-primary-hover transition-colors flex items-center space-x-2 min-h-[44px]"
              >
                <span>Find a Ride</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/algo-lab"
                className="px-5 py-2.5 rounded-md bg-brand-card text-brand-text text-sm font-medium border border-brand-border hover:bg-brand-surface transition-colors flex items-center space-x-2 min-h-[44px]"
              >
                <Compass className="w-4 h-4 text-brand-text-muted" />
                <span>Algorithm Laboratory</span>
              </Link>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-12 pt-8 border-t border-brand-border">
              <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
                <div className="text-xl font-bold tracking-tight text-brand-text">42+</div>
                <div className="text-[11px] font-medium text-brand-text-muted mt-0.5">Commuters Seeded</div>
              </div>
              <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
                <div className="text-xl font-bold tracking-tight text-brand-text">O(n log n)</div>
                <div className="text-[11px] font-medium text-brand-text-muted mt-0.5">D&amp;C Clustering</div>
              </div>
              <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
                <div className="text-xl font-bold tracking-tight text-brand-text">100%</div>
                <div className="text-[11px] font-medium text-brand-text-muted mt-0.5">Discrete Quota Balance</div>
              </div>
              <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
                <div className="text-xl font-bold tracking-tight text-brand-text">48 veh/m</div>
                <div className="text-[11px] font-medium text-brand-text-muted mt-0.5">Gate Max Flow</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Campus Map Section */}
      <section className="py-12 bg-brand-surface/30 border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
            <div>
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-brand-primary uppercase tracking-wider mb-1">
                <NavigationIcon className="w-3.5 h-3.5" />
                <span>Geospatial Transit Map</span>
              </div>
              <h2 className="text-brand-text">Active Commuter Corridors in Pune</h2>
              <p className="text-xs text-brand-text-muted mt-1 max-w-xl">
                Real-time commuter locations and routes across Kothrud, Hinjewadi, Kharadi,
                Hadapsar, Baner, and Kondhwa campuses.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="px-3.5 py-1.5 rounded-md bg-brand-card text-brand-text text-xs font-medium border border-brand-border hover:bg-brand-surface transition-colors flex items-center space-x-1.5 w-fit min-h-[44px]"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-md border border-brand-border overflow-hidden bg-brand-card">
            <CampusMap height="440px" />
          </div>
        </div>
      </section>

      {/* DAA Algorithmic Foundation Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
              DAA Course Syllabus Mapping
            </span>
            <h2 className="text-brand-text mt-1">Core Algorithmic Engines</h2>
            <p className="text-xs text-brand-text-muted mt-2">
              Each algorithm is implemented with dual parity: C++17 native reference core for
              high-performance execution, and TypeScript for web and serverless environments.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Unit II: Divide & Conquer */}
            <div className="p-5 bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-text mb-3">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider">
                  Unit II &bull; Divide &amp; Conquer
                </span>
                <h3 className="text-sm font-semibold text-brand-text mt-1 mb-1.5">
                  Closest Pair &amp; Proximity Clustering
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Reduces pair checking from quadratic $O(n^2)$ down to $O(n \log n)$ via
                  equirectangular Pune projection and geometric strip examination.
                </p>
              </div>
              <div className="text-[11px] font-mono bg-brand-surface p-2 rounded border border-brand-border/60 text-brand-text-muted">
                Complexity: O(n log n) &bull; Sweep-Line: O(n log n)
              </div>
            </div>

            {/* Unit IV: Greedy Interval Scheduling */}
            <div className="p-5 bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-text mb-3">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider">
                  Unit IV &bull; Greedy Strategy
                </span>
                <h3 className="text-sm font-semibold text-brand-text mt-1 mb-1.5">
                  Timetable Synchronization
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Selects optimal carpool departure times sorting by earliest finish time, maximizing
                  compatible riders within driver schedule windows.
                </p>
              </div>
              <div className="text-[11px] font-mono bg-brand-surface p-2 rounded border border-brand-border/60 text-brand-text-muted">
                Complexity: O(m log m) &bull; Earliest Finish Time
              </div>
            </div>

            {/* Unit III: Dynamic Programming */}
            <div className="p-5 bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-text mb-3">
                  <Coins className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider">
                  Unit III &bull; Dynamic Programming
                </span>
                <h3 className="text-sm font-semibold text-brand-text mt-1 mb-1.5">
                  Fair Knapsack Cost Allocation
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Discrete bounded quota formulation using Hare-Niemeyer largest-remainder method.
                  Guarantees zero rounding drift with 100% exact cost balance.
                </p>
              </div>
              <div className="text-[11px] font-mono bg-brand-surface p-2 rounded border border-brand-border/60 text-brand-text-muted">
                Guarantee: Sum(Share_i) == Total_Cost
              </div>
            </div>

            {/* Unit V: Network Flows */}
            <div className="p-5 bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-text mb-3">
                  <Network className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider">
                  Unit V &bull; Network Flows
                </span>
                <h3 className="text-sm font-semibold text-brand-text mt-1 mb-1.5">
                  Campus Gate Flow &amp; Min-Cut
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Models Upper Indira Nagar and Kondhwa campus gate avenues. Edmonds-Karp (BFS) and
                  Ford-Fulkerson (DFS) isolate saturated bottleneck edges.
                </p>
              </div>
              <div className="text-[11px] font-mono bg-brand-surface p-2 rounded border border-brand-border/60 text-brand-text-muted">
                Edmonds-Karp: O(V * E^2) &bull; Min-Cut Bottlenecks
              </div>
            </div>

            {/* Unit VI: NP-Completeness & TSP */}
            <div className="p-5 bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-text mb-3">
                  <Route className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider">
                  Unit VI &bull; NP-Completeness &amp; ILP
                </span>
                <h3 className="text-sm font-semibold text-brand-text mt-1 mb-1.5">
                  Multi-Stop Route Sequencing
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Exact Held-Karp dynamic programming for stops $\le 12$, complemented by greedy
                  nearest-neighbor and iterative 2-opt local search with approximation tracking.
                </p>
              </div>
              <div className="text-[11px] font-mono bg-brand-surface p-2 rounded border border-brand-border/60 text-brand-text-muted">
                Held-Karp: O(n^2 * 2^n) &bull; 2-Opt Approximation
              </div>
            </div>

            {/* Benchmark Lab Card */}
            <div className="p-5 bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-primary mb-3">
                  <Zap className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider">
                  Interactive Sandbox
                </span>
                <h3 className="text-sm font-semibold text-brand-text mt-1 mb-1.5">
                  Interactive Algorithm Lab
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed mb-4">
                  Step through divide-and-conquer partition lines, adjust gate capacities, and
                  inspect runtime performance curves comparing C++ native vs TypeScript.
                </p>
              </div>
              <Link
                to="/algo-lab"
                className="px-3.5 py-1.5 bg-brand-primary text-white text-xs font-medium rounded-md hover:bg-brand-primary-hover transition-colors flex items-center justify-center space-x-1.5 w-full min-h-[44px]"
              >
                <span>Launch Algorithm Lab</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* University Commuter Testimonials / Pune Suburbs */}
      <section className="py-14 bg-brand-surface/30 border-t border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-brand-text">Commuter Corridors in Pune</h2>
            <p className="text-xs text-brand-text-muted mt-1.5">
              Designed around traffic routes connecting Pune suburban corridors to the Kondhwa and Bibwewadi campuses.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-4 bg-brand-card rounded-md border border-brand-border">
              <div className="flex items-center space-x-3 mb-2.5">
                <div className="w-8 h-8 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center font-medium text-brand-text text-xs">
                  AR
                </div>
                <div>
                  <div className="font-semibold text-xs text-brand-text">Aarav Ranade</div>
                  <div className="text-[11px] text-brand-text-muted">Kothrud &bull; IT Dept</div>
                </div>
              </div>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                "Sharing rides from Paud Road to VIT Kondhwa reduces transit time significantly.
                The DP fair cost split keeps simulated fuel shares completely transparent."
              </p>
            </div>

            <div className="p-4 bg-brand-card rounded-md border border-brand-border">
              <div className="flex items-center space-x-3 mb-2.5">
                <div className="w-8 h-8 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center font-medium text-brand-text text-xs">
                  PK
                </div>
                <div>
                  <div className="font-semibold text-xs text-brand-text">Pooja Kulkarni</div>
                  <div className="text-[11px] text-brand-text-muted">Hinjewadi &bull; Computer Engg</div>
                </div>
              </div>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                "Finding peers along the Hinjewadi tech corridor with matching timetable windows
                used to be difficult. The greedy synchronization algorithm solved it automatically."
              </p>
            </div>

            <div className="p-4 bg-brand-card rounded-md border border-brand-border">
              <div className="flex items-center space-x-3 mb-2.5">
                <div className="w-8 h-8 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center font-medium text-brand-text text-xs">
                  SD
                </div>
                <div>
                  <div className="font-semibold text-xs text-brand-text">Siddharth Deshmukh</div>
                  <div className="text-[11px] text-brand-text-muted">Kharadi &bull; Mechanical Engg</div>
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

