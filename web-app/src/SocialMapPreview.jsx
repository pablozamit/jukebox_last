import SocialVenueMap from './SocialVenueMap';

export default function SocialMapPreview({ lang = 'es' }) {
  return <div className="social-venue-preview" aria-hidden="true"><SocialVenueMap compact lang={lang} /></div>;
}
