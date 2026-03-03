import type { FormEvent } from 'react';

import {
  AuthCard,
  Button,
  Dropdown,
  InlineLoading,
  InlineNotification,
  PasswordInput,
  TextInput,
} from '@/design-system';

import type { RoleOption, SignInFormValues } from '../types';

import './SignInView.scss';

interface SignInViewProps {
  values: SignInFormValues;
  roleOptions: RoleOption[];
  onChange: (field: keyof SignInFormValues, value: string) => void;
  onRoleChange: (value: RoleOption) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  error?: string | null;
  fieldErrors: Partial<Record<keyof SignInFormValues, string>>;
}

export const SignInView = ({
  values,
  roleOptions,
  onChange,
  onRoleChange,
  onSubmit,
  isSubmitting,
  error,
  fieldErrors,
}: SignInViewProps) => (
  <div className="sign-in">
    <div className="sign-in__content">
      <AuthCard
        title="Sign in"
        subtitle="Access your DeskPulse workspace and manage support tickets."
      >
        <form className="sign-in__form" onSubmit={onSubmit}>
          {error ? (
            <InlineNotification
              kind="error"
              title="Sign-in failed"
              subtitle={error}
              lowContrast
              hideCloseButton
            />
          ) : null}

          <TextInput
            id="sign-in-email"
            labelText="Work email"
            type="email"
            value={values.email}
            onChange={event => onChange('email', event.target.value)}
            placeholder="name@company.com"
            invalid={Boolean(fieldErrors.email)}
            invalidText={fieldErrors.email}
            autoComplete="email"
          />

          <PasswordInput
            id="sign-in-password"
            labelText="Password"
            value={values.password}
            onChange={event => onChange('password', event.target.value)}
            invalid={Boolean(fieldErrors.password)}
            invalidText={fieldErrors.password}
            autoComplete="current-password"
          />

          <Dropdown
            id="sign-in-role"
            titleText="Role"
            label="Choose a role"
            items={roleOptions}
            itemToString={item => (item ? item.label : '')}
            selectedItem={roleOptions.find(option => option.value === values.activeRole)}
            onChange={({ selectedItem }) => {
              if (selectedItem) {
                onRoleChange(selectedItem as RoleOption);
              }
            }}
            invalid={Boolean(fieldErrors.activeRole)}
            invalidText={fieldErrors.activeRole}
          />

          <div className="sign-in__actions">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
            {isSubmitting ? (
              <InlineLoading status="active" description="Verifying credentials" />
            ) : null}
          </div>
        </form>
      </AuthCard>
    </div>
  </div>
);
