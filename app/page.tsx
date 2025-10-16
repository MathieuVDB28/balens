import Link from "next/link"

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20 text-center">
        <div className="flex items-center justify-center gap-4 mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center">
            <svg
              className="w-10 h-10 text-primary-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h1 className="text-6xl font-bold bg-gradient-to-r from-primary to-chart-5 bg-clip-text text-transparent">
            Balens
          </h1>
        </div>

        <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-12">
          Take control of your finances with comprehensive budget management, household tracking, and investment portfolio monitoring.
        </p>

        <Link
          href="/auth"
          className="inline-block bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 py-4 rounded-lg text-lg transition-all duration-200 hover:scale-105 shadow-lg shadow-primary/25"
        >
          Get Started
        </Link>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">
            Everything you need to manage your finances
          </h2>
          <p className="text-xl text-muted-foreground">
            Powerful tools to track spending, manage households, and grow your wealth
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Personal Budget Card */}
          <div className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-card-foreground">Personal Budget</h3>
            <p className="text-muted-foreground">
              Track your income and expenses with intuitive categorization and detailed insights.
            </p>
          </div>

          {/* Household Management Card */}
          <div className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-card-foreground">Household Management</h3>
            <p className="text-muted-foreground">
              Collaborate with family members to manage shared finances and household budgets.
            </p>
          </div>

          {/* Investment Tracking Card */}
          <div className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-card-foreground">Investment Tracking</h3>
            <p className="text-muted-foreground">
              Monitor your portfolio including crypto, stocks, real estate, and savings with real-time updates.
            </p>
          </div>

          {/* Visual Analytics Card */}
          <div className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-card-foreground">Visual Analytics</h3>
            <p className="text-muted-foreground">
              Beautiful charts and diagrams to visualize your financial data and spending patterns.
            </p>
          </div>

          {/* Smart Categories Card */}
          <div className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-card-foreground">Smart Categories</h3>
            <p className="text-muted-foreground">
              Organize transactions with customizable categories for better financial organization.
            </p>
          </div>

          {/* PWA Ready Card */}
          <div className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-card-foreground">PWA Ready</h3>
            <p className="text-muted-foreground">
              Install as an app on your device for offline access and native-like experience.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-6 py-20">
        <div className="bg-gradient-to-r from-primary/10 via-accent to-primary/10 rounded-2xl p-12 text-center border border-primary/20">
          <h2 className="text-4xl font-bold mb-4">
            Ready to take control of your finances?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of users who are already managing their budgets smarter
          </p>
          <Link
            href="/auth"
            className="inline-block bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 py-4 rounded-lg text-lg transition-all duration-200 hover:scale-105 shadow-lg shadow-primary/25"
          >
            Start managing your money
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-8 border-t border-border">
        <div className="text-center text-muted-foreground">
          <p>&copy; 2025 Balens. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
