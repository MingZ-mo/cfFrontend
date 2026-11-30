import { Component } from "react";

/**
 * Top-level React error boundary to prevent white-screen crashes on unexpected render errors.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Unhandled UI error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
          <div className="max-w-md w-full rounded-2xl bg-white border border-stone-200 shadow-sm p-8 text-center">
            <h1 className="text-xl font-bold text-stone-900">
              Đã xảy ra lỗi hiển thị
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Trang gặp sự cố không mong muốn. Vui lòng thử tải lại hoặc quay lại sau.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 rounded-lg border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors"
              >
                Thử lại
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-lg bg-amber-700 text-sm font-medium text-white hover:bg-amber-800 transition-colors"
              >
                Tải lại trang
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
