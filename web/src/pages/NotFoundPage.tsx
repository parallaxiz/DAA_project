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

      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-brand-card p-6 rounded-md border border-brand-border text-center space-y-4">
          <div className="w-12 h-12 rounded-md bg-brand-surface text-brand-primary border border-brand-border mx-auto flex items-center justify-center font-bold text-base">
            404
          </div>

          <div>
            <h1 className="text-lg font-bold text-brand-text">Commuter Route Not Found</h1>
            <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">
              The page or carpool route you are attempting to reach has either been completed, rerouted,
              or moved to another address.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Link
              to="/"
              className="w-full sm:w-auto px-4 py-2 bg-brand-primary text-white font-medium text-xs rounded-md hover:bg-brand-primary-hover transition-colors flex items-center justify-center space-x-1.5 min-h-[44px]"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Return Home</span>
            </Link>
            <Link
              to="/find-pool"
              className="w-full sm:w-auto px-4 py-2 bg-brand-surface text-brand-text font-medium text-xs rounded-md border border-brand-border hover:bg-brand-surface/80 transition-colors flex items-center justify-center space-x-1.5 min-h-[44px]"
            >
              <Compass className="w-3.5 h-3.5 text-brand-text-muted" />
              <span>Browse Carpools</span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default NotFoundPage;

