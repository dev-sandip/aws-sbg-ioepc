import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";

import { convexAuthNextjsAccessToken } from "@/lib/ConvexAuth";
import { Dashboard } from "@/components/Dashboard";

export default async function Home() {
  const token = await convexAuthNextjsAccessToken();
  const preloaded = await preloadQuery(
    api.currentUser.loggedInUser,
    {},
    { token: token ?? undefined },
  );
  return <Dashboard preloaded={preloaded} />;
}
