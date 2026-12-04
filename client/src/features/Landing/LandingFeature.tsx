import { Card } from "@/ui";

type LandingFeatureProps = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  title: string;
  description: string;
};

/** One feature on the landing page: an icon, a short title and a sentence about it. */
export function LandingFeature({
  icon: Icon,
  title,
  description,
}: LandingFeatureProps) {
  return (
    <Card className="h-full">
      <div className="flex flex-col gap-3">
        <span className="flex size-10 items-center justify-center rounded-sm bg-accent-soft text-accent">
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-muted">{description}</p>
      </div>
    </Card>
  );
}
