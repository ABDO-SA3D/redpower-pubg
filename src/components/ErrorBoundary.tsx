import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع أثناء تشغيل المتجر.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Red Power ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F3F5F8] px-4 text-right text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
      >
        <div className="w-full max-w-md rounded-[24px] border border-[#14171F]/10 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#141822]">
          <p className="text-xs font-extrabold text-[#14171F] dark:text-[#B4BCCB]">تنبيه النظام</p>
          <h1 className="font-display mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
            تعذر إتمام العملية مؤقتاً
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
            حدث خطأ تقني غير متوقع. يمكنك إعادة تحميل الصفحة للمتابعة بأمان.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tap-press btn-crimson-gradient mt-5 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-5 text-sm font-bold text-white"
          >
            إعادة تحميل الصفحة
          </button>
        </div>
      </div>
    );
  }
}
