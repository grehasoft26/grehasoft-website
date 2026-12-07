import type { Metadata } from "next";
import { getPage } from "@/lib/backend-api";
import { buildPageMetadata } from "@/lib/seo";
import React from "react";

async function getPageData() {
  const data = await getPage("products");
  return data;
}

export async function generateMetadata(): Promise<Metadata> {
  try {
    const page = await getPageData();

    if (!page) return {};

    return buildPageMetadata({
      path: "/products",
      yoast: page?.yoast_head_json,
    });
  } catch {
    return {};
  }
}

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // `/products` JSON-LD is rendered in app/products/page.tsx so child routes (e.g. /products/pms)
  // do not inherit the /products CollectionPage or its /products#breadcrumb reference.
  return <>{children}</>;
}