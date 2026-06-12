import React from "react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-boundary-container">
          <div className="error-boundary-card">
            <div className="error-icon" aria-hidden="true">⚠️</div>
            <h1>Bir Hata Oluştu</h1>
            <p>Uygulama yüklenirken veya çalışırken beklenmeyen bir hata meydana geldi.</p>
            {this.state.error && (
              <pre className="error-details">
                {this.state.error.message || String(this.state.error)}
              </pre>
            )}
            <div className="error-actions">
              <button className="primary-button primary-button--dark" onClick={this.handleReset}>
                Ana Sayfaya Dön
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
