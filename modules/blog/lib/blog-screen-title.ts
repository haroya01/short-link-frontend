import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export function blogScreenTitle(namespace: string, key: string) {
  return async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace });
    return { title: `${t(key)} · kurl` };
  };
}
