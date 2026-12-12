import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import baskets from '../../assets/baskets.jpg';
import ceramics from '../../assets/ceramics.jpg';
import mosaic from '../../assets/mosaic.jpg';
import pottery from '../../assets/pottery.jpg';
import abstractArt from '../../assets/abstractArt.jpg';
import announcement from '../../assets/announcement.png';
import AppHeader from '../layout/AppHeader';
import Footer from '../layout/Footer';
import Rail from '../home/Rail';
import HeroCard from '../home/HeroCard';
import CategoryCard from '../home/CategoryCard';
import PromoCard from '../home/PromoCard';
import MiniCard from '../home/MiniCard';
import RailSkeleton from '../home/RailSkeleton';
import useRecentlyViewed from '../../hooks/useRecentlyViewed';
import axios from 'axios';
import { API_URL } from '../../config/api';


const heroImage =
  'https://images.unsplash.com/photo-1736143157411-0a70fe999ecb?q=80&w=1920&auto=format&fit=crop';

const HomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, userType, logout } = useAuth();
  const { recentlyViewed } = useRecentlyViewed();

  const [railsData, setRailsData] = useState(null);
  const [recentlyViewedServices, setRecentlyViewedServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const categories = [
    'Woodworking', 'Pottery & Ceramics', 'Leathercraft', 'Textile Art',
    'Jewelry Making', 'Metalwork', 'Glass Art', 'Traditional Clothing',
    'Painting & Drawing', 'Sculpture', 'Basket Weaving', 'Beadwork',
    'Paper Crafts', 'Soap & Candle Making', 'Calabash Carving',
    'Musical Instruments', 'Hair Braiding & Styling', 'Furniture Restoration',
    'Shoemaking', 'Sign Writing', 'Tie & Dye', 'Adire Textile',
    'Food Preservation', 'Batik', 'Embroidery', 'Photography', 'Other'
  ];

  const quickCategories = [
    'Woodworking', 'Pottery & Ceramics', 'Jewelry Making', 'Textile Art',
    'Metalwork', 'Hair Braiding & Styling', 'Basket Weaving', 'Embroidery'
  ];

  const locations = [
    'Agege', 'Ajeromi-Ifelodun', 'Alimosho', 'Amuwo-Odofin', 'Badagry',
    'Epe', 'Eti-Osa', 'Ibeju-Lekki', 'Ifako-Ijaiye', 'Ikeja',
    'Ikorodu', 'Kosofe', 'Lagos Island', 'Lagos Mainland', 'Mushin',
    'Ojo', 'Oshodi-Isolo', 'Shomolu', 'Surulere', 'Yaba'
  ];

  const goTo = (path) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/');
  };

  const handleGetStarted = () => {
    if (!isAuthenticated) {
      navigate('/signup');
    } else {
      navigate('/services');
    }
  };

  const handleJoinAsArtisan = () => {
    if (!isAuthenticated) {
      navigate('/signup?type=artisan');
    } else if (userType === 'artisan') {
      navigate('/ServicesManagement');
    } else {
      navigate('/signup?type=artisan');
    }
  };

  const handleQuickCategory = (category) => {
    setMobileMenuOpen(false);
    navigate(`/services?category=${encodeURIComponent(category)}`);
  };

  // Load homepage rails data
  useEffect(() => {
    const loadRailsData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await axios.get(`${API_URL}/services/home-rails`);
        
        if (response.data.success) {
          // API returns {success: true, data: {...}} not {success: true, rails: {...}}
          setRailsData(response.data.data);
        } else {
          setError('Unable to load content');
        }
      } catch (err) {
        console.error('🏠 Error loading rails:', err);
        setError('Unable to load content');
      } finally {
        setIsLoading(false);
      }
    };

    loadRailsData();
  }, []);

  // Load recently viewed services
  useEffect(() => {
    const loadRecentlyViewed = async () => {
      if (recentlyViewed.length === 0) return;

      try {
        const ids = recentlyViewed.slice(0, 10).join(',');
        const response = await axios.get(`${API_URL}/services/by-ids?ids=${ids}`);
        
        if (response.data.success) {
          setRecentlyViewedServices(response.data.services);
        }
      } catch (err) {
        console.error('Error loading recently viewed:', err);
      }
    };

    loadRecentlyViewed();
  }, [recentlyViewed]);

  const handleSearch = () => {
    const searchParams = new URLSearchParams();

    if (searchQuery && searchQuery.trim()) {
      searchParams.set('search', searchQuery.trim());
    }
    if (selectedCategory && selectedCategory !== '') {
      searchParams.set('category', selectedCategory);
    }
    if (selectedLocation && selectedLocation !== '') {
      searchParams.set('location', selectedLocation);
    }

    const queryString = searchParams.toString();
    navigate(queryString ? `/services?${queryString}` : '/services');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleViewAllServices = () => {
    navigate('/services');
  };

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className="flex flex-col min-h-screen">
      <AppHeader
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedLocation={selectedLocation}
        setSelectedLocation={setSelectedLocation}
        onSearch={handleSearch}
        activePage="home"
        activeCategory=""
      />

      <main className="flex-grow bg-white">
        {/* HERO SECTION */}
        <section className="relative h-[440px] xs:h-[480px] sm:h-[480px] md:h-[560px] overflow-hidden">
          <img
            src={heroImage}
            alt="Artisan crafting handmade pottery"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />

          <div className="relative z-10 h-full flex items-center">
            <div className="container mx-auto px-4">
              <div className="max-w-2xl text-white">
                <span className="inline-block bg-yellow-400 text-black text-[10px] sm:text-xs font-bold uppercase tracking-wide px-3 py-1 rounded mb-4">
                  Open-source project · Demo data
                </span>
                <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-extrabold mb-4 leading-tight">
                  Discover Nigeria's <span className="text-yellow-300">Finest Artisans</span>
                </h1>
                <p className="text-sm sm:text-lg mb-8 text-gray-200 max-w-lg">
                  From handwoven baskets to custom furniture — connect with skilled
                  craftsmen near you and bring authentic, handmade work into your life.
                </p>
                <div className="flex flex-wrap gap-3 sm:gap-4">
                  <button
                    onClick={handleGetStarted}
                    className="bg-yellow-400 hover:bg-yellow-300 text-black font-bold py-3 px-5 sm:px-8 rounded-lg transition shadow-lg text-sm sm:text-base"
                  >
                    Start Shopping Now
                  </button>
                  <button
                    onClick={handleJoinAsArtisan}
                    className="bg-transparent border-2 border-white hover:bg-white hover:text-black text-white font-bold py-3 px-5 sm:px-8 rounded-lg transition text-sm sm:text-base"
                  >
                    Join as Artisan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRIMARY RAIL - Featured & Promos */}
        <section className="container mx-auto px-4 py-8">
          {isLoading ? (
            <>
              <RailSkeleton variant="hero" count={3} />
              <RailSkeleton variant="category" count={4} />
            </>
          ) : error ? (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold mb-2 text-gray-900">Something went wrong</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <button
                onClick={handleRetry}
                className="bg-red-500 text-white py-2 px-6 rounded-lg hover:bg-red-600 transition"
              >
                Try Again
              </button>
            </div>
          ) : railsData ? (
            <>
              {/* Hero Rail - Featured Services (using top rated if no featured) */}
              {railsData.topRated?.length > 0 && (
                <Rail title="Featured Services">
                  {railsData.topRated.slice(0, 5).map(service => (
                    <HeroCard key={service._id} service={service} badge="FEATURED" />
                  ))}
                </Rail>
              )}

              {/* Categories Rail */}
              {railsData.categoryTiles?.length > 0 && (
                <Rail title="Browse by Category">
                  {railsData.categoryTiles.map((cat, index) => (
                    <CategoryCard
                      key={cat._id || index}
                      category={cat._id}
                      image={cat.services?.[0]?.image}
                      count={cat.count}
                    />
                  ))}
                </Rail>
              )}
            </>
          ) : null}
        </section>

        {/* SECONDARY RAILS */}
        <section className="bg-gray-50 py-8">
          <div className="container mx-auto px-4">
            {isLoading ? (
              <>
                <RailSkeleton variant="mini" count={6} />
                <RailSkeleton variant="mini" count={6} />
              </>
            ) : railsData ? (
              <>
                {/* Top Rated */}
                {railsData.topRated?.length > 0 && (
                  <Rail title="Top Rated Services" variant="compact">
                    {railsData.topRated.map(service => (
                      <MiniCard key={service._id} service={service} />
                    ))}
                  </Rail>
                )}

                {/* New This Week */}
                {railsData.newThisWeek?.length > 0 && (
                  <Rail title="New This Week" variant="compact">
                    {railsData.newThisWeek.map(service => (
                      <MiniCard key={service._id} service={service} />
                    ))}
                  </Rail>
                )}

                {/* Under Budget */}
                {railsData.underBudget?.length > 0 && (
                  <Rail title="Services Under ₦10,000" variant="compact">
                    {railsData.underBudget.map(service => (
                      <MiniCard key={service._id} service={service} />
                    ))}
                  </Rail>
                )}

                {/* Recently Viewed */}
                {recentlyViewedServices.length > 0 && (
                  <Rail title="Recently Viewed" variant="compact">
                    {recentlyViewedServices.map(service => (
                      <MiniCard key={service._id} service={service} />
                    ))}
                  </Rail>
                )}
              </>
            ) : null}
          </div>
        </section>

        {/* About This Project Section */}
        <section id="about" className="container mx-auto px-4 py-8">
          <h2 className="text-2xl sm:text-3xl font-bold mb-6">About this project</h2>
          <div className="bg-gray-50 p-6 sm:p-8 rounded-lg border border-gray-200 mb-6">
            <p className="text-gray-700 leading-relaxed mb-4">
              BizBridge is an open-source marketplace concept for Lagos artisans. It explores how flexible pricing, structured service requests and simple agreements could help independent craftspeople find and manage work. It's a working demo built in the open.
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              The platform demonstrates fixed, negotiable, and tiered pricing models; service requests and bookings with auto-generated sample agreements; detailed service portfolios; and location-based discovery by Lagos LGA.
            </p>
            <p className="text-gray-700 leading-relaxed">
              Learn more about how it works, who built it, and the thinking behind the design.
            </p>
          </div>
          <button
            onClick={() => navigate('/about')}
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-lg transition-colors inline-block"
          >
            Meet the team →
          </button>
        </section>

        {/* Call to Action Section */}
        <section className="py-4 bg-red-500 text-white">
          <div className="container mx-auto px-4 text-center">
            <div className="flex flex-col md:flex-row items-center justify-center space-y-6 md:space-y-0 md:space-x-12">
              <div className="flex-1">
                <img
                  src={announcement}
                  alt="Join BizBridge"
                  className="w-32 h-32 xs:w-40 xs:h-40 sm:w-52 sm:h-52 md:w-64 md:h-64 mx-auto object-contain"
                />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-bold mb-4">Ready to Join BizBridge?</h2>
                <p className="text-sm sm:text-lg md:text-xl mb-6">
                  Whether you're looking to discover amazing crafts or showcase your own skills,
                  BizBridge is the perfect platform to connect with the artisan community.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Join Us Section */}
      <section className="py-12 sm:py-16 bg-black text-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-12">
            {/* For Customers */}
            <div className="text-center lg:text-left">
              <h3 className="text-2xl sm:text-3xl font-bold mb-6">For Customers</h3>
              <div className="space-y-4 mb-8">
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-lg">Discover Authentic Crafts</h4>
                    <p className="text-gray-300">Find unique, handcrafted items that tell a story</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-lg">Support Local Artisans</h4>
                    <p className="text-gray-300">Your purchase directly supports skilled craftspeople</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-lg">Custom Orders Available</h4>
                    <p className="text-gray-300">Work directly with artisans for personalized pieces</p>
                  </div>
                </div>
              </div>
              <button
                onClick={handleGetStarted}
                className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-lg transition-colors w-full sm:w-auto"
              >
                Start Shopping Now
              </button>
            </div>

            {/* For Artisans */}
            <div className="text-center lg:text-left">
              <h3 className="text-2xl sm:text-3xl font-bold mb-6">For Artisans</h3>
              <div className="space-y-4 mb-8">
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-lg">Reach More Customers</h4>
                    <p className="text-gray-300">Expand your market beyond your local community</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-lg">Your Pricing Models</h4>
                    <p className="text-gray-300">Choose fixed rates, negotiable pricing, or tiered pricing based on what fits your work</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-lg">Build Your Brand</h4>
                    <p className="text-gray-300">Showcase your skills and build a loyal customer base</p>
                  </div>
                </div>
              </div>
              <button
                onClick={handleJoinAsArtisan}
                className="bg-white text-black hover:bg-gray-100 font-bold py-3 px-8 rounded-lg transition-colors w-full sm:w-auto"
              >
                Join as Artisan
              </button>
            </div>
          </div>
        </div>
      </section>

      <Footer variant="full" />
    </div>
  );
};

export default HomePage;