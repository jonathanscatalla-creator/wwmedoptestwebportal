'use client';

import React, { Component, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  friendlyMessage: string;
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      friendlyMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendly =
      'We encountered a temporary issue connecting with the community database. Please refresh or sign in again.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error?.toLowerCase().includes('quota exceeded')) {
        friendly =
          'The portal has reached its daily free-tier database quota for today. Access will automatically reset tomorrow.';
      } else if (parsed?.error?.toLowerCase().includes('permission')) {
        friendly =
          'Your current portal role does not have permission to view or update that restricted record.';
      }
    } catch {
      // Non-JSON runtime error
    }
    return { hasError: true, friendlyMessage: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('Portal ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] p-6">
          <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-[#1F2937]">
              WWME DOP Portal Notice
            </h2>
            <p className="text-sm leading-relaxed text-[#53565A]">
              {this.state.friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, friendlyMessage: '' });
                if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#CB333B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a8262d]"
            >
              <RefreshCw className="h-4 w-4" />
              Reload Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
