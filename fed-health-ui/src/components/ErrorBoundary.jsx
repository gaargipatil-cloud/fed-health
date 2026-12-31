import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          <div className="font-semibold">This page hit a problem.</div>
          <p className="mt-1">{String(this.state.error.message || this.state.error)}</p>
          <button onClick={() => this.setState({ error: null })} className="mt-3 rounded-lg border border-red-300 px-3 py-1.5 text-xs hover:bg-red-100">
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}