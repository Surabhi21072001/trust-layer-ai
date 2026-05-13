'use client';

import { useEffect } from 'react';
import RegistrationPortal from '@/components/RegistrationPortal';

export default function RegisterPage() {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'auto';
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <main style={{ minHeight: '100vh', background: '#f3f4f6', padding: '20px 16px' }}>
      <RegistrationPortal />
    </main>
  );
}
