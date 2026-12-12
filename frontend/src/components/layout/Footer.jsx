import { useNavigate } from 'react-router-dom';
import { GitBranch } from 'lucide-react';
import { PROJECT, TEAM, isPlaceholder } from '../../config/credits';

const Footer = ({ variant = 'full' }) => {
  const navigate = useNavigate();

  const getTeamMemberLink = (member) => {
    // Prefer portfolio, fall back to GitHub
    if (!isPlaceholder(member.links.portfolio)) {
      return { href: member.links.portfolio, label: member.name };
    }
    if (!isPlaceholder(member.links.github)) {
      return { href: member.links.github, label: member.name };
    }
    return null;
  };

  if (variant === 'simple') {
    return (
      <footer className="bg-black text-white py-8 mt-auto">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <p className="mb-4">BizBridge: an open-source project</p>
            {!isPlaceholder(PROJECT.repoUrl) && (
              <div className="mb-4">
                <a
                  href={PROJECT.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-red-400 hover:text-red-300 transition"
                >
                  <GitBranch className="w-4 h-4" />
                  View on GitHub
                </a>
              </div>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-4">
              <span onClick={() => navigate('/about')} className="text-red-400 hover:text-red-300 cursor-pointer transition">About</span>
              {!isPlaceholder(PROJECT.repoUrl) && (
                <a href={PROJECT.repoUrl} target="_blank" rel="noopener noreferrer" className="text-red-400 hover:text-red-300 transition">GitHub</a>
              )}
            </div>
            <p className="mt-4 text-gray-400 text-sm">
              © {new Date().getFullYear()} BizBridge · MIT License
            </p>
          </div>
        </div>
      </footer>
    );
  }

  // variant === 'full' — used on public-facing marketing pages
  return (
    <footer className="bg-black text-white py-12">
      <div className="container mx-auto px-4">
        {/* Main footer content */}
        <div className="mb-8 text-center">
          <div className="mb-6">
            <p className="text-lg font-semibold mb-2">BizBridge: an open-source project</p>
            {!isPlaceholder(PROJECT.repoUrl) && (
              <a
                href={PROJECT.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition"
              >
                <Github className="w-4 h-4" />
                GitHub
              </a>
            )}
          </div>

          {/* Team credits */}
          <div className="mb-6 text-sm">
            <p className="text-gray-300">
              Designed & built by{' '}
              {TEAM.map((member, idx) => {
                const link = getTeamMemberLink(member);
                if (link) {
                  return (
                    <span key={idx}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-400 hover:text-red-300 transition"
                      >
                        {link.label}
                      </a>
                      {idx < TEAM.length - 1 ? ' and ' : ''}
                    </span>
                  );
                }
                return (
                  <span key={idx}>
                    {member.name}
                    {idx < TEAM.length - 1 ? ' and ' : ''}
                  </span>
                );
              })}
            </p>
          </div>

          {/* Footer Links */}
          <div className="flex flex-wrap justify-center gap-6 mb-6">
            <span onClick={() => navigate('/about')} className="text-red-400 hover:text-red-300 cursor-pointer transition">About</span>
            {!isPlaceholder(PROJECT.repoUrl) && (
              <a href={PROJECT.repoUrl} target="_blank" rel="noopener noreferrer" className="text-red-400 hover:text-red-300 transition">GitHub</a>
            )}
          </div>

          {/* Copyright */}
          <p className="text-gray-400 text-sm">
            © {new Date().getFullYear()} BizBridge · MIT License
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
