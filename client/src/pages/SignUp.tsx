import { Link } from 'react-router-dom';

import { Button } from '@/design-system';

import './SignUp.scss';

export const SignUp = () => (
  <div className="signup">
    <div className="signup__content">
      <h1 className="signup__title">Sign up</h1>
      <p className="signup__subtitle">Account creation is handled by your IT admin.</p>
      <Link to="/sign-in" className="signup__link">
        <Button>Back to Sign in</Button>
      </Link>
    </div>
  </div>
);
