import { messagesScopeLayout } from "@/i18n/messages-scope";
import { blogScreenTitle } from "@/modules/blog/lib/blog-screen-title";

export const generateMetadata = blogScreenTitle("blogWorkspace", "analyticsTitle");

export default messagesScopeLayout("blog/analytics");
