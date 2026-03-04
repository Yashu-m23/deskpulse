import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuthStore } from '@/stores/authStore';

import { SignInView } from '../components/SignInView';
import { useSignInMutation } from '../hooks/useSignInMutation';
import type { RoleOption, SignInFormValues } from '../types';
import { mapSignInError } from '../utils';

const ROLE_OPTIONS: RoleOption[] = [
  { id: 'EMPLOYEE', label: 'Employee', value: 'EMPLOYEE' },
  { id: 'SUPPORT_AGENT', label: 'Support Agent', value: 'SUPPORT_AGENT' },
  { id: 'TEAM_LEAD', label: 'Team Lead', value: 'TEAM_LEAD' },
  { id: 'IT_ADMIN', label: 'IT Admin', value: 'IT_ADMIN' },
];

const getRoleRedirect = (role: SignInFormValues['activeRole']) => {
  if (role === 'EMPLOYEE') {
    return '/employee/tickets';
  }
  if (role === 'SUPPORT_AGENT') {
    return '/agents';
  }
  if (role === 'TEAM_LEAD') {
    return '/lead/tickets';
  }
  if (role === 'IT_ADMIN') {
    return '/admin/dashboard';
  }
  return '/';
};

export const SignInContainer = () => {
  const navigate = useNavigate();
  const setToken = useAuthStore(state => state.setToken);
  const [values, setValues] = useState<SignInFormValues>({
    email: '',
    password: '',
    activeRole: 'EMPLOYEE',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof SignInFormValues, string>>>(
    {}
  );

  const signInMutation = useSignInMutation();

  const errorMessage = useMemo(() => {
    const error = signInMutation.error;
    if (!error) {
      return null;
    }
    return mapSignInError(error);
  }, [signInMutation.error]);

  const updateField = (field: keyof SignInFormValues, value: string) => {
    setValues(prev => ({ ...prev, [field]: value }));
    setFieldErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleRoleChange = (role: RoleOption) => {
    setValues(prev => ({ ...prev, activeRole: role.value }));
  };

  const validate = () => {
    const errors: Partial<Record<keyof SignInFormValues, string>> = {};
    if (!values.email.trim()) {
      errors.email = 'Email is required.';
    }
    if (!values.password.trim()) {
      errors.password = 'Password is required.';
    }
    if (!values.activeRole) {
      errors.activeRole = 'Role is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = event => {
    event.preventDefault();
    if (!validate()) {
      return;
    }

    signInMutation.mutate(
      {
        email: values.email.trim(),
        password: values.password,
        active_role: values.activeRole,
      },
      {
        onSuccess: data => {
          setToken(data.access_token);
          navigate(getRoleRedirect(values.activeRole));
        },
      }
    );
  };

  return (
    <SignInView
      values={values}
      roleOptions={ROLE_OPTIONS}
      onChange={updateField}
      onRoleChange={handleRoleChange}
      onSubmit={handleSubmit}
      isSubmitting={signInMutation.isPending}
      error={errorMessage}
      fieldErrors={fieldErrors}
    />
  );
};
