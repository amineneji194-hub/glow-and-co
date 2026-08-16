import type { MetadataRoute } from "next";

// Démo : on interdit toute indexation tant que le contenu n'est pas validé.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  };
}
