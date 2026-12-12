import { useNavigate, useLocation } from 'react-router-dom';
import { GitBranch } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { PROJECT, isPlaceholder } from '../../config/credits';

const Footer = ({ variant = 'full' }) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (variant === 'simple') {
    return (
      <footer className="bg-black text-white py-8 mt-auto border-t border-gray-800">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <p className="mb-4 text-sm text-gray-300">BizBridge · Open-source marketplace</p>
            {!isPlaceholder(PROJECT.repoUrl) && (
              <div className="mb-4">
                <a
                  href={PROJECT.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-red-400 hover:text-red-300 transition text-sm"
                >
                  <GitBranch className="w-4 h-4" />
                  View on GitHub
                </a>
              </div>
            )}
            <p className="mt-4 text-gray-500 text-xs">
              © {new Date().getFullYear()} BizBridge · MIT License
            </p>
          </div>
        </div>
      </footer>
    );
  }

  // variant === 'full' — used on public-facing marketing pages
  return (
    <footer className="bg-black text-white py-12 border-t border-gray-800">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* About */}
          <div>
            <h4 className="font-bold mb-4">About</h4>
            <p className="text-sm text-gray-300 mb-4">
              BizBridge is an open-source marketplace concept connecting Lagos artisans with customers seeking authentic, handcrafted services.
            </p>
            {location.pathname !== '/about' && (
              <button
                onClick={() => navigate('/about')}
                className="text-red-400 hover:text-red-300 transition text-sm font-semibold"
              >
                Learn more →
              </button>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold mb-4">Project</h4>
            <div className="space-y-2">
              {!isPlaceholder(PROJECT.repoUrl) && (
                <a
                  href={PROJECT.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-gray-300 hover:text-red-400 transition text-sm"
                >
                  <GitBranch className="w-4 h-4" />
                  GitHub Repository
                </a>
              )}
              <a
                href="https://github.com/otikanelson/Biz-Bridge-Marketplace"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-gray-300 hover:text-red-400 transition text-sm"
              >
                <GitBranch className="w-4 h-4" />
                View Source
              </a>
            </div>
          </div>

          {/* Built By */}
          <div>
            <h4 className="font-bold mb-4">Built By</h4>
            <div className="space-y-3">
              {/* Otika */}
              <div className="text-sm">
                <p className="text-gray-200 font-semibold mb-2">Otika Somto Nelson</p>
                <div className="flex gap-3">
                  <a
                    href="https://www.linkedin.com/in/otika-somtochukwu-0318622b2/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-blue-400 transition"
                    title="LinkedIn"
                  >
                    <FaLinkedin className="w-5 h-5" />
                  </a>
                  <a
                    href="https://github.com/otikanelson"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-200 transition"
                    title="GitHub"
                  >
                    <FaGithub className="w-5 h-5" />
                  </a>
                </div>
              </div>

              {/* Chukwemeka */}
              <div className="text-sm">
                <p className="text-gray-200 font-semibold mb-2">Opara Chukwemeka Victor</p>
                <div className="flex gap-3">
                  <a
                    href="https://www.linkedin.com/in/vopara/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-blue-400 transition"
                    title="LinkedIn"
                  >
                    <FaLinkedin className="w-5 h-5" />
                  </a>
                  <a
                    href="https://github.com/whitebl3ck"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-200 transition"
                    title="GitHub"
                  >
                    <FaGithub className="w-5 h-5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="border-t border-gray-800 pt-8 text-center text-gray-400 text-sm">
          <p>© {new Date().getFullYear()} BizBridge · MIT License · Open-source project</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
