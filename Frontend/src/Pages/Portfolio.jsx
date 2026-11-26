import { useCallback, useEffect, useState } from 'react';
import Navbar from '../Components/Navbar';
import Footer from '../Components/Footer';
import SEOTags from '../Components/SEOTags.jsx';
import ApiStatus from '../Components/ApiStatus.jsx';
import { getPublicData } from '../api.js';

const Portfolio = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasResolvedData, setHasResolvedData] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);

  const fetchPortfolioData = useCallback(async () => {
    try {
      const result = await getPublicData('/api/public/projects', { params: { page: 'portfolio' } });
      setError('');
      setProjects(result.data);
      setStale(result.stale);
      setHasResolvedData(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load portfolio right now.');
      setStale(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const retryPortfolioData = () => {
    setLoading(true);
    setError('');
    return fetchPortfolioData();
  };

  useEffect(() => {
    const request = window.setTimeout(fetchPortfolioData, 0);
    return () => window.clearTimeout(request);
  }, [fetchPortfolioData]);

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f8fbff 0%, #eef4ff 42%, #f8fafc 100%)', color: '#0f172a' }}>
      <SEOTags page="portfolio" />
      <Navbar />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 1.5rem 5rem' }}>
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.2em', color: '#2563eb', fontWeight: 700 }}>
          Portfolio
        </p>
        <h1 style={{ fontSize: '2.2rem', margin: '0.5rem 0 1rem' }}>Selected work and case studies</h1>
        <p style={{ fontSize: '1.05rem', lineHeight: 1.8, color: '#334155', maxWidth: '760px' }}>
          Our portfolio highlights products shaped through collaboration, polished interfaces, and practical engineering.
        </p>

        <ApiStatus
          loading={loading && !hasResolvedData}
          error={error}
          stale={stale}
          onRetry={retryPortfolioData}
        />
        {!loading && !error && projects.length === 0 && (
          <p style={{ marginTop: '2rem', color: '#475569' }}>Portfolio examples will appear here as they are published.</p>
        )}
        {!error && (
          <>
            {projects.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginTop: '2rem', alignItems: 'stretch' }}>
                {projects.map((project) => (
                  <article
                    key={project._id}
                    style={{
                      background: '#ffffff',
                      borderRadius: '22px',
                      overflow: 'hidden',
                      boxShadow: '0 12px 28px rgba(15, 23, 42, 0.08)',
                      border: '1px solid #e2e8f0',
                      width: '100%',
                      maxWidth: '360px',
                      minHeight: '360px',
                      display: 'flex',
                      flexDirection: 'column',
                      margin: projects.length === 1 ? '0 auto' : '0',
                    }}
                  >
                    {project.projectimage ? (
                      <img
                        src={project.projectimage}
                        alt={project.projectname}
                        loading="lazy"
                        decoding="async"
                        style={{ width: '100%', height: '240px', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <div style={{ height: '240px', background: 'linear-gradient(135deg, #dbeafe, #eff6ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                        {project.projectname || 'Project'}
                      </div>
                    )}

                    <div style={{ padding: '1.2rem 1.1rem 1.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                      <h3 style={{
                        margin: 0,
                        fontSize: `${project.projectnameFontSize > 3 ? project.projectnameFontSize : project.projectnameFontSize || 1.2}${project.projectnameFontSize > 3 ? 'px' : 'rem'}`,
                        color: project.projectnameColor || '#0f172a',
                        fontFamily: project.projectnameFontFamily || 'Arial',
                        fontWeight: project.projectnameBold ? 700 : 400,
                        fontStyle: project.projectnameItalic ? 'italic' : 'normal',
                        textDecoration: project.projectnameUnderline ? 'underline' : 'none',
                        textAlign: 'center',
                        lineHeight: 1.5,
                      }}>
                        {project.projectlink ? (
                              <a href={project.projectlink} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'inherit' }}>
                            {project.projectname}
                          </a>
                        ) : project.projectname}
                      </h3>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Portfolio;
