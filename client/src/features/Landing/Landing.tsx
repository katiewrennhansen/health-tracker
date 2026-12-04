import {
  ClipboardDocumentListIcon,
  MoonIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useNavigate } from "react-router";
import { LandingFeature } from "@/features/Landing/LandingFeature";
import { LandingNav } from "@/components/layout/LandingNav";
import { LandingPreview } from "@/features/Landing/LandingPreview";
import { Button } from "@/ui";

const features = [
  {
    icon: ClipboardDocumentListIcon,
    title: "Log your training and your life",
    description:
      "Workouts with duration and effort, plus the things that affect them: drinks, illness, injuries and travel.",
  },
  {
    icon: MoonIcon,
    title: "A quick morning check-in",
    description:
      "Sleep, mood, energy, soreness and stress, compared with your own usual rather than someone else's.",
  },
  {
    icon: SparklesIcon,
    title: "Advice that explains itself",
    description:
      "Each day you get a readiness level, a suggested session and the reasons behind it.",
  },
];

/** The public landing page: what the app does, with ways to sign up or sign in. */
export function Landing() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-12">
      <LandingNav />

      <section className="grid items-center gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-bold md:text-5xl">
            Know how hard to train today, and why.
          </h1>
          <p className="text-lg text-muted">
            Kinevo looks at your recent training, sleep, drinks, illness and
            travel, and tells you whether today is for resting, going easy or
            pushing hard.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onPress={() => void navigate("/sign-up")}>
              Get started
            </Button>
            <Button
              variant="outline"
              size="lg"
              onPress={() => void navigate("/sign-in")}
            >
              I have an account
            </Button>
          </div>
        </div>
        <LandingPreview />
      </section>

      <section
        aria-labelledby="features-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="features-heading" className="text-2xl font-bold">
          How it works
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <LandingFeature key={feature.title} {...feature} />
          ))}
        </div>
      </section>

      <footer className="border-t border-separator pt-4 text-xs text-muted">
        Training guidance only, not medical advice. If you feel unwell, talk to
        a doctor.
      </footer>
    </div>
  );
}
