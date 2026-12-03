import { Component } from "react";
import { Link } from "react-router-dom";
import Card from "../ui/Card";
import { Button, Icon } from "../ui/Button";
import { buttonClass } from "../ui/styles";

const CHUNK_RELOAD_KEY = "vakeelsetu_chunk_reload_at";

function isChunkLoadError(error) {
  const msg = String(error?.message || error || "");
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Loading chunk") ||
    error?.name === "ChunkLoadError"
  );
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidMount() {
    window.addEventListener("popstate", this.handleNavigationChange);
    window.addEventListener("hashchange", this.handleNavigationChange);
  }

  componentWillUnmount() {
    window.removeEventListener("popstate", this.handleNavigationChange);
    window.removeEventListener("hashchange", this.handleNavigationChange);
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo?.componentStack);

    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (!lastReload || Date.now() - lastReload > 10000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    }
  }

  componentDidUpdate(prevProps) {
    if (
      this.state.hasError &&
      (prevProps.location?.pathname !== this.props.location?.pathname ||
        prevProps.location?.search !== this.props.location?.search)
    ) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleNavigationChange = () => {
    if (this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleGoBack = () => {
    this.handleReset();
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = this.props.fallbackUrl || "/";
    }
  };

  render() {
    if (this.state.hasError) {
      const fallbackUrl = this.props.fallbackUrl || "/";
      const fallbackLabel = this.props.fallbackLabel || "Go to Homepage";
      const isStaleChunk = isChunkLoadError(this.state.error);

      return (
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <Card className="flex w-full max-w-md flex-col items-center px-6 py-10 text-center" role="alert">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Icon name="error" className="text-[26px]" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-950">
              {isStaleChunk ? "New update available" : "Something went wrong"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isStaleChunk
                ? "The app was updated. Please reload to load the latest version."
                : "An unexpected error occurred. You can reload the page or return to safety."}
            </p>

            {!isStaleChunk && this.state.error?.message && (
              <div className="mt-3 w-full rounded-xl border border-red-100 bg-red-50/60 p-2.5 text-left text-xs font-mono text-red-700 break-words">
                {this.state.error.message}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                variant="secondary"
                icon="refresh"
                onClick={() => window.location.reload()}
              >
                Reload
              </Button>
              <Button
                variant="secondary"
                icon="arrow_back"
                onClick={this.handleGoBack}
              >
                Go Back
              </Button>
              <Link
                to={fallbackUrl}
                onClick={this.handleReset}
                className={buttonClass("primary")}
              >
                {fallbackLabel}
              </Link>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export { ErrorBoundary };
