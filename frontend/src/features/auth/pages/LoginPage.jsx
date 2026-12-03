import { LoginForm } from "../components/LoginForm";
import { LoginWelcome } from "../components/LoginWelcome";
import { LoginIllustration } from "../components/LoginIllustration";

/**
 * LoginPage - Página de autenticación.
 * Solo compone el layout con componentes de presentación y el formulario.
 */
export default function LoginPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-4xl overflow-hidden rounded-2xl border border-gray-200 shadow-lg md:flex-row">
        <section className="flex w-full flex-col justify-center gap-8 p-6 sm:p-8 md:w-1/2">
          <LoginWelcome />
          <LoginForm />
        </section>
        <LoginIllustration />
      </div>
    </div>
  );
}
