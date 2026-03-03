import { Link } from 'react-router-dom';

import { Button } from '@/design-system';

import './SignUpSuccess.scss';

export const SignUpSuccess = () => (
  <div className="signup-success">
    <div className="signup-success__content">
      <h1 className="signup-success__title">Request sent</h1>
      <p className="signup-success__subtitle">
        Your account request has been sent to IT. We will email you when access is ready.
      </p>
      <Link to="/sign-in" className="signup-success__link">
        <Button>Return to Sign in</Button>
      </Link>
    </div>
  </div>
);
