import { createFileRoute, redirect } from "@tanstack/react-router";

// /overview is an alias for the Overview dashboard at /.
export const Route = createFileRoute("/overview")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
