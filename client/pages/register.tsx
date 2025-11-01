import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import api from '../lib/api';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    try {
      const res = await api.post('/auth/register', {
        email,
        password,
        username
      });
      
      const { token } = res.data;
      if (token) {
        localStorage.setItem('tf_token', token);
        router.push('/boards');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <>
      <nav className="nav">
        <div className="nav-content">
          <a href="/" className="logo">TaskFlow</a>
        </div>
      </nav>
      
      <div className="container">
        <div style={{maxWidth: 480, margin: '60px auto'}}>
          <div className="card">
            <h1>Create Account</h1>
            <p style={{marginBottom: 32, color: 'var(--muted)'}}>
              Sign up to start organizing with TaskFlow
            </p>
            
            <form onSubmit={submit}>
              <div className="form-group">
                <label>Username</label>
                <input 
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                  minLength={3}
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input 
                  type="password"
                  placeholder="Choose a secure password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              
              {error && <div className="error-message">{error}</div>}
              
              <div style={{marginTop: 32}}>
                <button className="btn" type="submit" style={{width: '100%'}}>
                  Create Account
                </button>
              </div>

              <div style={{
                marginTop: 24,
                textAlign: 'center',
                color: 'var(--muted)',
                fontSize: 14
              }}>
                Already have an account?{' '}
                <Link
                  href="/login"
                  style={{
                    color: 'var(--accent)',
                    textDecoration: 'none',
                    fontWeight: 500
                  }}
                >
                  Sign in
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}