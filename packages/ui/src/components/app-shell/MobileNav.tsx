'use client';

import { type ReactNode, useRef } from 'react';
import { CloseIcon, MenuIcon } from '../icons.js';

// the drawer is the only part of the shell that needs the browser; the nav inside stays
// server-rendered. A native <dialog> gives focus trapping and Escape for free.
export function MobileNav({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-label="Open menu"
        className="-ml-2 rounded-md p-2 text-gray-600 hover:bg-gray-100"
      >
        <MenuIcon />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(event) => {
          if (event.target === event.currentTarget) ref.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-64 max-w-[85%] bg-brand-800 p-0 shadow-xl backdrop:bg-gray-900/50"
      >
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close menu"
          className="absolute top-3.5 right-3 rounded-md p-1.5 text-brand-200 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon />
        </button>
        {children}
      </dialog>
    </div>
  );
}
