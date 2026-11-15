import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, ArrowLeft } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';

export const NotFoundPage: React.FC = () => {
  return (
    <>
      <SEO
        title="404 Page Not Found | CampusConnect"
        description="The requested commuter route or page does not exist on CampusConnect. Return to the homepage or search active carpools at VIT Pune."
        canonicalPath="/404"
      />

      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-brand-card p-8 rounded-2xl border border-brand-border shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-brand-danger/15 text-brand-danger mx-auto flex items-center justify-center font-bold text-2xl">
            404
          </div>

          <div>
            <h1 className="text-2xl font-extrabold text-brand-text">Commuter Route Not Found</h1>
            <p className="text-xs text-brand-text-muted mt-2 leading-relaxed">
              The page or carpool route you are attempting to reach has either been completed, rerouted,
              or moved to another address.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/"
              className="w-full sm:w-auto px-5 py-2.5 bg-brand-primary text-brand-text font-bold text-xs rounded-xl shadow hover:bg-brand-primary-hover transition-colors flex items-center justify-center space-x-2 min-h-[44px]"
            >
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </Link>
            <Link
              to="/find-pool"
              className="w-full sm:w-auto px-5 py-2.5 bg-brand-surface text-brand-text font-bold text-xs rounded-xl hover:bg-brand-surface/70 transition-colors flex items-center justify-center space-x-2 min-h-[44px]"
            >
              <Compass className="w-4 h-4" />
              <span>Browse Carpools</span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default NotFoundPage;

