import type { ReactNode } from "react";

const svg = (children: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
export const SparkIcon = () => svg(<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />);
export const CloseIcon = () => svg(<path d="M6 6l12 12M18 6L6 18" />);
export const SendIcon = () => svg(<path d="M4 12l16-8-6 16-3-7-7-1z" />);
export const PlusIcon = () => svg(<path d="M12 5v14M5 12h14" />);
export const ExpandIcon = () => svg(<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6" />);
export const MinimizeIcon = () => svg(<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />);
export const TrashIcon = () => svg(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />);
export const MenuIcon = () => svg(<path d="M4 7h16M4 12h16M4 17h16" />);
