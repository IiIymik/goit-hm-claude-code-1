import { CircleAlert, RotateCw } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describeError, type ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ErrorState({
  error,
  onRetry,
  retryLabel = "Try again",
  className,
}: {
  error: ApiError;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  const { title, description } = describeError(error);
  return (
    <Alert variant="destructive" className={cn("max-w-xl", className)}>
      <CircleAlert aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{description}</p>
        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={onRetry}
          >
            <RotateCw aria-hidden />
            {retryLabel}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
