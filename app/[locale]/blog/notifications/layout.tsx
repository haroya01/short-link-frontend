import type { ReactNode } from "react";
import { blogScreenTitle } from "@/modules/blog/lib/blog-screen-title";

export const generateMetadata = blogScreenTitle("notifications", "title");

export default function NotificationsLayout({ children }: { children: ReactNode }) {
  return children;
}
