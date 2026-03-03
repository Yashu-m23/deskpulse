import type { ReactNode } from 'react';

import { Tile } from '../atoms/Tile';

import './AuthCard.scss';

interface AuthCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export const AuthCard = ({ title, subtitle, children }: AuthCardProps) => (
  <Tile className="auth-card">
    <header className="auth-card__header">
      <p className="auth-card__eyebrow">DeskPulse</p>
      <h1 className="auth-card__title">{title}</h1>
      {subtitle ? <p className="auth-card__subtitle">{subtitle}</p> : null}
    </header>
    <div className="auth-card__body">{children}</div>
  </Tile>
);
