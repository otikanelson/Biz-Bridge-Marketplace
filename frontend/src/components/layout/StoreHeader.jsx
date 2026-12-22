// AppHeader with its own search state, for pages that don't manage search themselves
// (dashboards, verify-email, about...). Searching goes to the services page.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppHeader from './AppHeader';

export default function StoreHeader({ activePage = '' }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  const onSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    if (selectedLocation) params.set('location', selectedLocation);
    navigate(`/services${params.toString() ? `?${params}` : ''}`);
  };

  return (
    <AppHeader
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      selectedCategory={selectedCategory}
      setSelectedCategory={setSelectedCategory}
      selectedLocation={selectedLocation}
      setSelectedLocation={setSelectedLocation}
      onSearch={onSearch}
      activePage={activePage}
    />
  );
}
