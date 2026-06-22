import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function RegisterForm() {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    displayName: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const validate = (): string | null => {
    const { username, email, displayName, password, confirmPassword } = formData;

    if (!username.trim() || !email.trim() || !displayName.trim() || !password || !confirmPassword) {
      return 'Please fill in all fields';
    }
    if (username.length < 3) {
      return 'Username must be at least 3 characters';
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return 'Username can only contain letters, numbers, and underscores';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Please enter a valid email address';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters';
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      return 'Password must contain uppercase, lowercase, and a number';
    }
    if (password !== confirmPassword) {
      return 'Passwords do not match';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      await register({
        username: formData.username.trim(),
        email: formData.email.trim(),
        displayName: formData.displayName.trim(),
        password: formData.password,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="reg-username" className={labelClass}>Username</label>
        <input
          id="reg-username"
          type="text"
          value={formData.username}
          onChange={handleChange('username')}
          placeholder="Choose a username"
          disabled={loading}
          autoComplete="username"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="reg-email" className={labelClass}>Email</label>
        <input
          id="reg-email"
          type="email"
          value={formData.email}
          onChange={handleChange('email')}
          placeholder="Enter your email"
          disabled={loading}
          autoComplete="email"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="reg-displayName" className={labelClass}>Display Name</label>
        <input
          id="reg-displayName"
          type="text"
          value={formData.displayName}
          onChange={handleChange('displayName')}
          placeholder="Enter your display name"
          disabled={loading}
          autoComplete="name"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="reg-password" className={labelClass}>Password</label>
        <input
          id="reg-password"
          type="password"
          value={formData.password}
          onChange={handleChange('password')}
          placeholder="Create a password"
          disabled={loading}
          autoComplete="new-password"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="reg-confirmPassword" className={labelClass}>Confirm Password</label>
        <input
          id="reg-confirmPassword"
          type="password"
          value={formData.confirmPassword}
          onChange={handleChange('confirmPassword')}
          placeholder="Confirm your password"
          disabled={loading}
          autoComplete="new-password"
          className={inputClass}
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Creating account...' : 'Register'}
      </button>

      <p className="text-center text-sm text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="text-blue-600 hover:text-blue-700 font-medium">
          Login
        </Link>
      </p>
    </form>
  );
}