import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, ShieldAlert, Award, Star, ArrowRight, Heart } from 'lucide-react';
import { API_BASE_URL } from '../config';

const Home = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const navigate = useNavigate();

  // Fetch all services from Express API
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/services`);
        if (!response.ok) {
          throw new Error('Could not fetch services data');
        }
        const data = await response.json();
        setServices(data);
      } catch (err) {
        console.error('Fetch services error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const categories = [
    { name: 'All', icon: <Heart size={20} /> },
    { name: 'Physiotherapy', icon: <Award size={20} /> },
    { name: 'Senior Yoga', icon: <Star size={20} /> },
    { name: 'Mobility Assessment', icon: <ArrowRight size={20} /> },
    { name: 'Strength Training', icon: <Star size={20} /> },
    { name: 'Fall Prevention', icon: <ShieldAlert size={20} /> },
    { name: 'Home Consultation', icon: <Award size={20} /> },
    { name: 'Rehabilitation', icon: <Star size={20} /> },
    { name: 'Wellness Programs', icon: <Heart size={20} /> }
  ];

  // Filter services by search text and category card selection
  const filteredServices = services.filter(service => {
    const matchesSearch =
      service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || service.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const featuredServices = services.filter(s => s.isFeatured);
  const newServices = services.filter(s => s.isNew);

  const handleBookNow = (serviceId) => {
    navigate(`/service/${serviceId}`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
  };

  return (
    <div className="home-page container">
      {/* Hero Section */}
      <header className="hero">
        <div className="hero-content">
          <span className="hero-subtitle">Dedicated Senior Wellness & mobility</span>
          <h1 className="hero-title">Empowering seniors to live active, independent lives</h1>
          <p className="hero-desc">
            KineticAge provides specialized physiotherapy, flexibility, and fall prevention therapies
            delivered by licensed medical professionals. Book a clinic or in-home consultation today.
          </p>
          <button
            className="btn btn-primary btn-accent"
            onClick={() => {
              const el = document.getElementById('all-services');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <span>Explore Services</span>
            <ArrowRight size={20} />
          </button>
        </div>
        <div className="hero-image-container">
          <img
            className="hero-img"
            src="https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?auto=format&fit=crop&q=80&w=400"
            alt="Smiling physiotherapist assisting a senior woman with light weights"
          />
        </div>
      </header>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="search-container" aria-label="Search wellness services">
        <div className="search-input-wrapper">
          <Search size={22} className="search-icon" style={{ color: 'var(--color-primary)' }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search wellness services (e.g. Yoga, Physiotherapy)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search text"
          />
        </div>
      </form>

      {/* Categories Section */}
      <section className="section" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="category-title">Browse Wellness Categories</h2>
        <div className="category-grid">
          {categories.map((cat) => (
            <button
              key={cat.name}
              className={`category-card ${selectedCategory === cat.name ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.name)}
              aria-label={`Filter by ${cat.name}`}
            >
              <div className="category-icon-wrapper">
                {cat.icon}
              </div>
              <span className="category-name">{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', fontSize: '18px', fontWeight: 'bold' }}>
          Loading services...
        </div>
      ) : error ? (
        <div className="lock-countdown" style={{ margin: '20px auto', maxWidth: '600px' }}>
          Failed to load services. Please make sure the backend server is running. (Error: {error})
        </div>
      ) : (
        <>
          {/* Featured Services */}
          {featuredServices.length > 0 && selectedCategory === 'All' && !searchQuery && (
            <section className="section" aria-labelledby="featured-heading">
              <div className="services-section-header">
                <div>
                  <h2 id="featured-heading">Popular & Featured Services</h2>
                  <p>Our most requested wellness programs for healthy aging.</p>
                </div>
              </div>
              <div className="services-grid">
                {featuredServices.map((service) => (
                  <article key={service._id} className="service-card">
                    <div className="service-card-img-wrapper">
                      <img className="service-card-img" src={service.imageUrl} alt={service.title} />
                      <div className="service-badge">Popular</div>
                    </div>
                    <div className="service-card-content">
                      <div className="service-card-meta">
                        <span className="meta-item"><Clock size={16} /> {service.duration} mins</span>
                        <span className="meta-item">{service.category}</span>
                      </div>
                      <h3 className="service-card-title">{service.title}</h3>
                      <p className="service-card-desc">{service.description}</p>
                      <div className="service-card-footer">
                        <div className="service-price-wrapper">
                          <span className="price-label">Cost</span>
                          <span className="price-value">${service.price}</span>
                        </div>
                        <button className="btn btn-primary" onClick={() => handleBookNow(service._id)}>
                          Book Now
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* New Services */}
          {newServices.length > 0 && selectedCategory === 'All' && !searchQuery && (
            <section className="section" aria-labelledby="new-services-heading">
              <div className="services-section-header">
                <div>
                  <h2 id="new-services-heading">Newly Added Programs</h2>
                  <p>Check out our latest wellness classes designed to expand mobility.</p>
                </div>
              </div>
              <div className="services-grid">
                {newServices.map((service) => (
                  <article key={service._id} className="service-card">
                    <div className="service-card-img-wrapper">
                      <img className="service-card-img" src={service.imageUrl} alt={service.title} />
                      <div className="service-badge" style={{ backgroundColor: 'var(--color-primary)' }}>New</div>
                    </div>
                    <div className="service-card-content">
                      <div className="service-card-meta">
                        <span className="meta-item"><Clock size={16} /> {service.duration} mins</span>
                        <span className="meta-item">{service.category}</span>
                      </div>
                      <h3 className="service-card-title">{service.title}</h3>
                      <p className="service-card-desc">{service.description}</p>
                      <div className="service-card-footer">
                        <div className="service-price-wrapper">
                          <span className="price-label">Cost</span>
                          <span className="price-value">${service.price}</span>
                        </div>
                        <button className="btn btn-primary" onClick={() => handleBookNow(service._id)}>
                          Book Now
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* All Services List */}
          <section id="all-services" className="section" aria-labelledby="all-services-heading" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '60px' }}>
            <div className="services-section-header">
              <div>
                <h2 id="all-services-heading">
                  {selectedCategory === 'All' ? 'All Available Services' : `${selectedCategory} Programs`}
                </h2>
                <p>
                  {filteredServices.length} {filteredServices.length === 1 ? 'service' : 'services'} match your filters.
                </p>
              </div>
            </div>

            {filteredServices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', background: 'var(--bg-tertiary)', borderRadius: 'var(--border-radius)', color: 'var(--text-secondary)' }}>
                No services found matching your search. Try adjusting the category or search keywords.
              </div>
            ) : (
              <div className="services-grid">
                {filteredServices.map((service) => (
                  <article key={service._id} className="service-card">
                    <div className="service-card-img-wrapper">
                      <img className="service-card-img" src={service.imageUrl} alt={service.title} />
                      {service.isFeatured && <div className="service-badge">Popular</div>}
                      {service.isNew && <div className="service-badge" style={{ backgroundColor: 'var(--color-primary)' }}>New</div>}
                    </div>
                    <div className="service-card-content">
                      <div className="service-card-meta">
                        <span className="meta-item"><Clock size={16} /> {service.duration} mins</span>
                        <span className="meta-item">{service.category}</span>
                      </div>
                      <h3 className="service-card-title">{service.title}</h3>
                      <p className="service-card-desc">{service.description}</p>
                      <div className="service-card-footer">
                        <div className="service-price-wrapper">
                          <span className="price-label">Cost</span>
                          <span className="price-value">${service.price}</span>
                        </div>
                        <button className="btn btn-primary" onClick={() => handleBookNow(service._id)}>
                          Book Now
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Home;
