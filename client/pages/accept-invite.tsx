import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import api from '@/lib/api';

export default function AcceptInvitePage() {
  const router = useRouter();
  const [status, setStatus] = useState('Checking...');

  useEffect(() => {
    const token = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('token') : null;
    if (!token) {
      setStatus('No token provided');
      return;
    }

    (async () => {
      try {
        await api.post('/invites/accept', { token });
        setStatus('Invite accepted! Redirecting to dashboard...');
        setTimeout(() => router.push('/dashboard'), 1500);
      } catch (err: any) {
        setStatus(err?.response?.data?.message || 'Failed to accept invite');
      }
    })();
  }, [router]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold mb-4">Accept Invite</h1>
      <p>{status}</p>
    </div>
  );
}
