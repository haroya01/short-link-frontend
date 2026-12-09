import { messagesScopeLayout } from "@/i18n/messages-scope";
import { blogScreenTitle } from "@/modules/blog/lib/blog-screen-title";

export const generateMetadata = blogScreenTitle("postEditor", "myPosts");

export default messagesScopeLayout("blog/write");
