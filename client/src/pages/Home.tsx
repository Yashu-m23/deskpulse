import { Link } from 'react-router-dom';

import { Button } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import './Home.scss';

export const Home = () => {
  const email = useAuthStore(state => state.email);

  return (
    <div className="home">
      <div className="home__content">
        <p className="home__eyebrow">DeskPulse</p>
        <h1 className="home__title">Welcome{email ? `, ${email}` : ''}</h1>
        <p className="home__subtitle">
          Track tickets, manage SLAs, and stay ahead of support demand.
        </p>
        <Link to="/sign-in" className="home__link">
          <Button>Go to Sign in</Button>
        </Link>
      </div>
    </div>
  );
};
