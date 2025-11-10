import { Link } from "@tanstack/react-router";
import {
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Settings,
  Store,
  UserPlus,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/use-auth";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    setIsOpen(false);
  };

  return (
    <>
      <header className="flex items-center bg-gray-800 p-4 text-white shadow-lg">
        <button
          aria-label="Open menu"
          className="rounded-lg p-2 transition-colors hover:bg-gray-700"
          onClick={() => setIsOpen(true)}
          type="button"
        >
          <Menu size={24} />
        </button>
        <h1 className="ml-4 font-semibold text-xl">
          <Link to="/">
            <img
              alt="TanStack Logo"
              className="h-10"
              height={40}
              src="/tanstack-word-logo-white.svg"
              width={200}
            />
          </Link>
        </h1>
      </header>

      <aside
        className={`fixed top-0 left-0 z-50 flex h-full w-80 transform flex-col bg-gray-900 text-white shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-gray-700 border-b p-4">
          <h2 className="font-bold text-xl">Navigation</h2>
          <button
            aria-label="Close menu"
            className="rounded-lg p-2 transition-colors hover:bg-gray-800"
            onClick={() => setIsOpen(false)}
            type="button"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          {/* Public Links */}
          <div className="mb-4">
            <p className="mb-2 px-3 font-semibold text-gray-400 text-xs uppercase">
              Public
            </p>
            <Link
              activeProps={{
                className:
                  "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
              }}
              className="mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-800"
              onClick={() => setIsOpen(false)}
              to="/"
            >
              <Home size={20} />
              <span className="font-medium">Home</span>
            </Link>

            <Link
              activeProps={{
                className:
                  "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
              }}
              className="mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-800"
              onClick={() => setIsOpen(false)}
              to="/demo/store"
            >
              <Store size={20} />
              <span className="font-medium">Demo Store</span>
            </Link>
          </div>

          {/* Auth-based Links */}
          {isAuthenticated ? (
            <>
              <div className="mb-4">
                <p className="mb-2 px-3 font-semibold text-gray-400 text-xs uppercase">
                  Protected
                </p>
                <Link
                  activeProps={{
                    className:
                      "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
                  }}
                  className="mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-800"
                  onClick={() => setIsOpen(false)}
                  to="/dashboard"
                >
                  <LayoutDashboard size={20} />
                  <span className="font-medium">Dashboard</span>
                </Link>

                <Link
                  activeProps={{
                    className:
                      "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
                  }}
                  className="mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-800"
                  onClick={() => setIsOpen(false)}
                  to="/settings"
                >
                  <Settings size={20} />
                  <span className="font-medium">Settings</span>
                </Link>
              </div>

              <div className="border-gray-700 border-t pt-4">
                <p className="mb-2 px-3 text-gray-400 text-xs">
                  Logged in as:{" "}
                  <span className="text-white">{user?.email}</span>
                </p>
                <button
                  className="mb-2 flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-gray-800"
                  onClick={handleLogout}
                  type="button"
                >
                  <LogOut size={20} />
                  <span className="font-medium">Logout</span>
                </button>
              </div>
            </>
          ) : (
            <div>
              <p className="mb-2 px-3 font-semibold text-gray-400 text-xs uppercase">
                Account
              </p>
              <Link
                activeProps={{
                  className:
                    "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
                }}
                className="mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-800"
                onClick={() => setIsOpen(false)}
                to="/login"
              >
                <LogIn size={20} />
                <span className="font-medium">Login</span>
              </Link>

              <Link
                activeProps={{
                  className:
                    "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
                }}
                className="mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-800"
                onClick={() => setIsOpen(false)}
                to="/register"
              >
                <UserPlus size={20} />
                <span className="font-medium">Register</span>
              </Link>
            </div>
          )}
        </nav>
      </aside>
    </>
  );
}
