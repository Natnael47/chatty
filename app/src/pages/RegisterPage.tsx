import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import RegisterForm from '@/components/Auth/RegisterForm';

export default function RegisterPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-muted border-t-foreground" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/chat" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted/30 to-muted/50 p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-8">
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight">chatty</h1>
        </div>
        <RegisterForm />
        <p className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Chatty
        </p>
      </div>
    </div>
  );
}
