import type { ReactNode } from "react";
import { blogScreenTitle } from "@/modules/blog/lib/blog-screen-title";

export const generateMetadata = blogScreenTitle("notifications", "followRequestsTitle");

export default function FollowRequestsLayout({ children }: { children: ReactNode }) {
  return children;
}
