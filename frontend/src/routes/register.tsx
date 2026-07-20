import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register, login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(email, username, password);
      await login(username, password);
      navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-neutral-950 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-6"
      >
        <div className="text-center">
          <h1 className="text-3xl font-light tracking-widest text-neutral-100">REISE</h1>
          <p className="mt-1 text-xs tracking-widest text-neutral-600 uppercase">Journal</p>
        </div>
        <div className="space-y-4">
          <div>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-neutral-800 bg-neutral-900/50 px-4 py-3 text-sm text-neutral-100 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-neutral-800 bg-neutral-900/50 px-4 py-3 text-sm text-neutral-100 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-neutral-800 bg-neutral-900/50 px-4 py-3 text-sm text-neutral-100 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
              required
            />
          </div>
          {error && (
            <p className="text-xs text-red-500 tracking-wide">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full border border-neutral-700 bg-neutral-800 px-4 py-3 text-sm tracking-widest text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors disabled:opacity-50"
          >
            {loading ? "CREATING..." : "CREATE ACCOUNT"}
          </button>
        </div>
        <p className="text-center text-xs text-neutral-600">
          Already have one?{" "}
          <Link to="/login" className="text-neutral-400 hover:text-white transition-colors">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
