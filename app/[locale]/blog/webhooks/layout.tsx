import { messagesScopeLayout } from "@/i18n/messages-scope";
import { blogScreenTitle } from "@/modules/blog/lib/blog-screen-title";

export const generateMetadata = blogScreenTitle("blogWebhooks", "title");

export default messagesScopeLayout("blog/webhooks");
