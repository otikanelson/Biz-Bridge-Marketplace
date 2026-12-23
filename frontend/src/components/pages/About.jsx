import React from 'react';
import { GitBranch, Mail, Globe } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import AppHeader from '../layout/AppHeader';
import Footer from '../layout/Footer';
import useScrollToTop from '../../hooks/useScrollToTop';
import { PROJECT, TEAM, isPlaceholder, getInitials, POSITIONING_LINE } from '../../config/credits';

const About = () => {
  useScrollToTop();
  const getLinkIcon = (linkType) => {
    const baseClasses = 'w-6 h-6';
    switch (linkType) {
      case 'github':
        return <FaGithub className={baseClasses} />;
      case 'linkedin':
        return <FaLinkedin className={baseClasses} />;
      case 'portfolio':
        return <Globe className={baseClasses} />;
      case 'email':
        return <Mail className={baseClasses} />;
      default:
        return null;
    }
  };

  const renderTeamMemberLinks = (member) => {
    const links = [];
    const linkConfig = [
      { key: 'github', label: 'GitHub' },
      { key: 'linkedin', label: 'LinkedIn' },
      { key: 'portfolio', label: 'Portfolio' },
      { key: 'email', label: 'Email' },
    ];

    linkConfig.forEach(({ key, label }) => {
      const url = member.links[key];
      if (!isPlaceholder(url)) {
        const href = key === 'email' ? `mailto:${url}` : url;
        links.push(
          <a
            key={key}
            href={href}
            target={key === 'email' ? undefined : '_blank'}
            rel={key === 'email' ? undefined : 'noopener noreferrer'}
            className="inline-flex items-center gap-2 text-gray-600 hover:text-red-500 transition"
            title={label}
          >
            {getLinkIcon(key)}
          </a>
        );
      }
    });

    return links;
  };

  const getTeamMemberAvatar = (member) => {
    if (!isPlaceholder(member.avatar)) {
      return (
        <img
          src={member.avatar}
          alt={member.name}
          className="w-24 h-24 rounded-full object-cover"
        />
      );
    }

    // Show initials
    const initials = getInitials(member.name);
    return (
      <div className="w-24 h-24 rounded-full bg-red-500 text-white flex items-center justify-center text-2xl font-bold">
        {initials}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen">
      <AppHeader activePage="about" />

      <main className="flex-grow bg-white">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          {/* What BizzBridge is */}
          <section className="mb-16">
            <h1 className="text-4xl font-bold mb-6 text-gray-900">About BizzBridge</h1>
            <p className="text-lg text-gray-700 mb-6 leading-relaxed">
              {POSITIONING_LINE}
            </p>
            <div className="space-y-4 text-gray-700 leading-relaxed">
              <p>
                BizzBridge explores a specific problem: how can independent artisans in Lagos find trusted customers and manage work without the overhead of a formal business structure? The platform tests pricing models that suit craft work—where every piece is unique and pricing isn't always fixed. It provides simple service requests and auto-generated agreements to give both artisans and customers clarity before work begins.
              </p>
              <p>
                It's not a production marketplace with payment processing, insurance, or mediation. It's a working prototype that demonstrates one approach to connecting craft makers with customers locally, with real code you can read, run, and build on.
              </p>
            </div>
          </section>

          {/* What it demonstrates */}
          <section className="mb-16">
            <h2 className="text-2xl font-bold mb-6 text-gray-900">What BizzBridge demonstrates</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Pricing models</h3>
                <p className="text-gray-700">Fixed rates, negotiable pricing, and tiered pricing by service category—allowing artisans to choose the approach that fits their work.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Service requests</h3>
                <p className="text-gray-700">Customers describe what they need; artisans bid or negotiate terms. Clear communication before work starts.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Agreements</h3>
                <p className="text-gray-700">Auto-generated sample agreements that capture scope, price, timeline, and special terms—a reference point, not a legal contract.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Adverts and portfolios</h3>
                <p className="text-gray-700">Artisans create detailed service ads and showcase their work with an advert builder and portfolio upload.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Lagos location mapping</h3>
                <p className="text-gray-700">Services tagged by LGA and locality, so customers find artisans near them.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">26+ craft categories</h3>
                <p className="text-gray-700">From woodworking to traditional textile arts, covering a wide range of independent craftspeople.</p>
              </div>
            </div>
          </section>

          {/* Built by */}
          <section className="mb-16">
            <h2 className="text-2xl font-bold mb-8 text-gray-900">Built by</h2>
            <div className="grid md:grid-cols-2 gap-8">
              {TEAM.map((member, idx) => (
                <div
                  key={idx}
                  className="bg-gray-50 p-8 rounded-lg text-center border border-gray-200"
                >
                  <div className="flex justify-center mb-4">
                    {getTeamMemberAvatar(member)}
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    {isPlaceholder(member.name) ? 'Team Member' : member.name}
                  </h3>

                  {!isPlaceholder(member.role) && (
                    <p className="text-sm text-red-500 font-semibold mb-3">{member.role}</p>
                  )}

                  {!isPlaceholder(member.bio) && (
                    <p className="text-gray-700 text-sm mb-4 leading-relaxed">{member.bio}</p>
                  )}

                  <div className="flex justify-center gap-3">
                    {renderTeamMemberLinks(member).length > 0 ? (
                      renderTeamMemberLinks(member)
                    ) : (
                      <span className="text-gray-400 text-sm italic">Links coming soon</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Demo & data notice */}
          <section className="mb-16 bg-blue-50 border border-blue-200 p-6 rounded-lg">
            <h2 className="text-lg font-bold text-blue-900 mb-3">Demo & data notice</h2>
            <ul className="space-y-2 text-gray-800 text-sm">
              <li>
                <strong>This is a demo.</strong> BizzBridge does not process payments, handle money, or provide insurance.
              </li>
              <li>
                <strong>Sample data:</strong> The database may be reset at any time.
              </li>
              <li>
                <strong>Generated agreements</strong> are templates, not legal documents. Always consult a lawyer for binding contracts.
              </li>
              <li>
                <strong>Don't enter real personal information.</strong> This is a working prototype for demonstration.
              </li>
            </ul>
          </section>

          {/* Tech stack & source */}
          <section className="mb-16 bg-gray-50 p-8 rounded-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Tech stack & source</h2>
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">Built with</h3>
              <p className="text-gray-700">
                <strong>Frontend:</strong> React 19, Vite, Tailwind CSS, React Router
              </p>
              <p className="text-gray-700">
                <strong>Backend:</strong> Express.js, MongoDB, Mongoose, JWT authentication
              </p>
            </div>

            {!isPlaceholder(PROJECT.repoUrl) && (
              <div>
                <p className="text-gray-700 mb-4">
                  All code is open source and available on GitHub. Read it, run it, modify it.
                </p>
                <a
                  href={PROJECT.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition font-semibold"
                >
                  <GitBranch className="w-5 h-5" />
                  View on GitHub
                </a>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default About;
