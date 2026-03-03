import { Column, Grid } from '@carbon/react';

import { SignInContainer } from '@/features/sign-in';

import './SignIn.scss';

export const SignIn = () => (
  <div className="sign-in-layout">
    <Grid fullWidth className="sign-in-layout__grid">
      <Column lg={8} md={4} sm={4} className="sign-in-layout__left">
        <div className="sign-in-layout__left-content">
          <p className="sign-in-layout__kicker">WELCOME TO DESKPULSE</p>
          <h1 className="sign-in-layout__title">Welcome to DeskPulse</h1>
          <p className="sign-in-layout__subtitle">
            Sign in to manage your workspace and keep support flowing smoothly.
          </p>
        </div>
      </Column>

      <Column lg={8} md={4} sm={4} className="sign-in-layout__right">
        <div className="sign-in-layout__form-wrapper">
          <SignInContainer />
        </div>
      </Column>
    </Grid>
  </div>
);
