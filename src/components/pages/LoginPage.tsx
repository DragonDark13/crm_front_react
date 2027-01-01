// src/pages/LoginPage.tsx
import React, { useState } from 'react';
import { Button, TextField } from '@mui/material';

interface LoginPageProps {
  setUserRole: React.Dispatch<React.SetStateAction<string>>;
}

const LoginPage: React.FC<LoginPageProps> = ({ setUserRole }) => {
  const [role, setRole] = useState('');

  const handleLogin = () => {
    setUserRole(role);
  };

  return (
    <div>
      <h2>Вхід до системи</h2>
      <TextField
        label="Введіть роль"
        value={role}
        onChange={(e) => setRole(e.target.value)}
        variant="outlined"
      />
      <Button onClick={handleLogin} variant="contained">
        Login
      </Button>
    </div>
  );
};

export default LoginPage;
