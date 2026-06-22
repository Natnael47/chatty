import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Eye, EyeOff, Loader2, Check, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

type Field = 'username' | 'email' | 'displayName' | 'password' | 'confirmPassword';

const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

function Requirements({ checks }: { checks: { label: string; pass: boolean }[] }) {
  return (
    <ul className="space-y-0.5">
      {checks.map((c) => (
        <li key={c.label} className={`flex items-center gap-1.5 text-xs ${c.pass ? 'text-green-600' : 'text-muted-foreground'}`}>
          {c.pass ? <Check className="size-3" /> : <X className="size-3" />}
          {c.label}
        </li>
      ))}
    </ul>
  );
}

export default function RegisterForm() {
  const { register } = useAuth();
  const [form, setForm] = useState({ username: '', email: '', displayName: '', password: '', confirmPassword: '' });
  const [show, setShow] = useState({ password: false, confirm: false });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});

  const update = (field: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setForm((p) => ({ ...p, [field]: val }));
    if (fieldErrors[field]) setFieldErrors((p) => ({ ...p, [field]: undefined }));
    if (field === 'password' && form.confirmPassword) {
      const err = form.confirmPassword !== val ? 'Passwords do not match' : undefined;
      setFieldErrors((p) => ({ ...p, confirmPassword: err }));
    }
    if (field === 'confirmPassword') {
      const err = val !== form.password && val ? 'Passwords do not match' : undefined;
      setFieldErrors((p) => ({ ...p, confirmPassword: err }));
    }
  };

  const validate = (field: Field): string | undefined => {
    const v = form[field];
    switch (field) {
      case 'username':
        if (!v.trim()) return 'Username is required';
        if (v.length < 3) return 'Username must be at least 3 characters';
        if (!/^[a-zA-Z0-9_]+$/.test(v)) return 'Only letters, numbers, and underscores';
        return undefined;
      case 'email':
        if (!v.trim()) return 'Email is required';
        if (!validateEmail(v)) return 'Please enter a valid email';
        return undefined;
      case 'displayName':
        if (!v.trim()) return 'Display name is required';
        if (v.length < 2) return 'Display name must be at least 2 characters';
        return undefined;
      case 'password':
        if (!v) return 'Password is required';
        if (v.length < 6) return 'Password must be at least 6 characters';
        if (v.length > 72) return 'Password must be less than 72 characters';
        if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(v)) return 'Must contain uppercase, lowercase, and a number';
        return undefined;
      case 'confirmPassword':
        if (!v) return 'Please confirm your password';
        if (form.password !== v) return 'Passwords do not match';
        return undefined;
    }
  };

  const handleBlur = (field: Field) => {
    setTouched((p) => ({ ...p, [field]: true }));
    setFieldErrors((p) => ({ ...p, [field]: validate(field) }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const allFields: Field[] = ['username', 'email', 'displayName', 'password', 'confirmPassword'];
    const touchedAll = Object.fromEntries(allFields.map((f) => [f, true])) as Record<Field, boolean>;
    setTouched(touchedAll);

    const errors: Partial<Record<Field, string>> = {};
    for (const f of allFields) {
      const err = validate(f);
      if (err) errors[f] = err;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await register({ username: form.username.trim(), email: form.email.trim(), displayName: form.displayName.trim(), password: form.password });
      setSuccess(true);
      setForm({ username: '', email: '', displayName: '', password: '', confirmPassword: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const pwStrength = (() => {
    const p = form.password;
    if (!p) return { score: 0, label: '', bars: 0 };
    let score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 12) score++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^a-zA-Z0-9]/.test(p)) score++;
    const levels = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
    const bars = Math.min(Math.ceil(score / 1.25), 5);
    return { score, label: levels[Math.min(bars - 1, 4)] || '', bars };
  })();

  const barColor = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500', 'bg-emerald-500'];
  const textColor = ['text-red-500', 'text-orange-500', 'text-yellow-600', 'text-green-500', 'text-emerald-600'];

  return (
    <Card className="w-full">
      <CardHeader className="items-center text-center">
        <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-primary/10">
          <UserPlus className="size-5 text-primary" />
        </div>
        <CardTitle className="text-lg">Create an account</CardTitle>
        <CardDescription>Fill in the details below to get started</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input id="username" value={form.username} onChange={update('username')} onBlur={() => handleBlur('username')} placeholder="Choose a username" disabled={loading || success} autoComplete="username" autoFocus />
            {fieldErrors.username && touched.username && <p className="text-xs text-destructive">{fieldErrors.username}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={form.email} onChange={update('email')} onBlur={() => handleBlur('email')} placeholder="name@example.com" disabled={loading || success} autoComplete="email" />
            {fieldErrors.email && touched.email && <p className="text-xs text-destructive">{fieldErrors.email}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input id="displayName" value={form.displayName} onChange={update('displayName')} onBlur={() => handleBlur('displayName')} placeholder="How others see you" disabled={loading || success} autoComplete="name" />
            {fieldErrors.displayName && touched.displayName && <p className="text-xs text-destructive">{fieldErrors.displayName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={show.password ? 'text' : 'password'} value={form.password} onChange={update('password')} onBlur={() => handleBlur('password')} placeholder="Create a password" disabled={loading || success} autoComplete="new-password" className="pr-9" />
              <button type="button" onClick={() => setShow((p) => ({ ...p, password: !p.password }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                {show.password ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {form.password && touched.password && (
              <div className="space-y-2">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < pwStrength.bars ? barColor[pwStrength.bars - 1] : 'bg-muted'}`} />
                  ))}
                  {pwStrength.label && <span className={`ml-2 text-xs font-medium ${textColor[pwStrength.bars - 1]}`}>{pwStrength.label}</span>}
                </div>
                <Requirements
                  checks={[
                    { label: 'Lowercase letter', pass: /[a-z]/.test(form.password) },
                    { label: 'Uppercase letter', pass: /[A-Z]/.test(form.password) },
                    { label: 'Number', pass: /\d/.test(form.password) },
                    { label: 'Minimum 6 characters', pass: form.password.length >= 6 },
                  ]}
                />
              </div>
            )}
            {fieldErrors.password && touched.password && <p className="text-xs text-destructive">{fieldErrors.password}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <div className="relative">
              <Input id="confirmPassword" type={show.confirm ? 'text' : 'password'} value={form.confirmPassword} onChange={update('confirmPassword')} onBlur={() => handleBlur('confirmPassword')} placeholder="Repeat your password" disabled={loading || success} autoComplete="new-password" className="pr-9" />
              <button type="button" onClick={() => setShow((p) => ({ ...p, confirm: !p.confirm }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                {show.confirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {fieldErrors.confirmPassword && touched.confirmPassword && <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>}
            {!fieldErrors.confirmPassword && form.confirmPassword && form.password === form.confirmPassword && (
              <p className="text-xs text-green-600 flex items-center gap-1"><Check className="size-3" />Passwords match</p>
            )}
          </div>

          {error && (
            <div className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>
          )}

          <Button type="submit" disabled={loading || success} className="w-full">
            {loading ? <><Loader2 className="size-4 animate-spin" /> Creating account...</>
             : success ? <><Check className="size-4" /> Account created!</>
             : <><UserPlus className="size-4" /> Create account</>}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-none bg-transparent">
        <p className="text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-foreground hover:text-foreground/80">
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
