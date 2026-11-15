import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldCheck, Heart } from 'lucide-react';
import { siteConfig } from '../../config/site.js';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-brand-card border-t border-brand-border text-brand-text transition-colors duration-200 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center space-x-3 group min-h-[44px] w-fit">
              <img src="/logo.svg" alt="CampusConnect Logo" className="w-8 h-8" />
              <span className="font-extrabold text-xl tracking-tight text-brand-text">
                Campus<span className="text-brand-primary">Connect</span>
              </span>
            </Link>
            <p className="text-sm text-brand-text-muted max-w-md leading-relaxed">
              {siteConfig.tagline}. Designed for Vishwakarma Institute of Technology (VIT Pune)
              students and faculty to coordinate eco-friendly carpools and analyze campus transit
              bottlenecks using Design &amp; Analysis of Algorithms principles.
            </p>
            <div className="flex items-center space-x-2 text-xs text-brand-text-muted">
              <MapPin className="w-4 h-4 text-brand-primary flex-shrink-0" />
              <span>{siteConfig.address.full}</span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-brand-text-muted">
              <Mail className="w-4 h-4 text-brand-primary flex-shrink-0" />
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="hover:underline focus:outline-none focus:ring-1 focus:ring-brand-primary"
              >
                {siteConfig.contactEmail}
              </a>
            </div>
          </div>

          {/* Core Algorithms & Pages */}
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-text mb-4">
              Explore Algorithms
            </h2>
            <ul className="space-y-2 text-sm text-brand-text-muted">
              <li>
                <Link to="/algo-lab" className="hover:text-brand-text transition-colors">
                  D&amp;C Closest-Pair (Unit II)
                </Link>
              </li>
              <li>
                <Link to="/schedules" className="hover:text-brand-text transition-colors">
                  Greedy Timetable Sync (Unit IV)
                </Link>
              </li>
              <li>
                <Link to="/find-pool" className="hover:text-brand-text transition-colors">
                  Knapsack DP Cost Split (Unit III)
                </Link>
              </li>
              <li>
                <Link to="/traffic" className="hover:text-brand-text transition-colors">
                  Campus Gate Max Flow (Unit V)
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-brand-text transition-colors">
                  TSP 2-Opt &amp; Held-Karp (Unit VI)
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal, Compliance & University Notice */}
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-text mb-4">
              Compliance &amp; Legal
            </h2>
            <ul className="space-y-2 text-sm text-brand-text-muted">
              <li>
                <Link to="/privacy" className="hover:text-brand-text transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-brand-text transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link to="/accessibility" className="hover:text-brand-text transition-colors">
                  Accessibility Statement
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-text transition-colors">
                  Contact Developer
                </Link>
              </li>
            </ul>

            {/* Social links: only render if array is non-empty per specification */}
            {siteConfig.socialLinks.length > 0 && (
              <div className="mt-4 pt-4 border-t border-brand-border">
                <span className="text-xs font-semibold text-brand-text block mb-2">Connect:</span>
                <div className="flex space-x-3">
                  {siteConfig.socialLinks.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-brand-primary hover:underline"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Academic Project Banner & Copyright */}
        <div className="mt-8 pt-8 border-t border-brand-border flex flex-col md:flex-row items-center justify-between text-xs text-brand-text-muted gap-4">
          <p className="flex items-center gap-1.5 text-center md:text-left">
            <ShieldCheck className="w-4 h-4 text-brand-primary" />
            <span>
              &copy; {currentYear} {siteConfig.legalEntity}. Built for DAA Course at VIT Pune.
              All fare calculations are simulated; no money moves.
            </span>
          </p>
          <p className="flex items-center gap-1">
            Engineered with <Heart className="w-3.5 h-3.5 text-brand-danger inline" /> in Pune, India
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

