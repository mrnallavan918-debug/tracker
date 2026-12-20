import { ArrowRight, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { ProduceImage } from "../components/ProduceImage.tsx";
import { HERO_IMAGE_PATH, SAMPLE_PRODUCE, type PageRoute, type SampleProduceItem } from "../types.ts";

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onLaunchSample: (sampleKey: SampleProduceItem["key"]) => void;
}

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Capture or Upload",
    description:
      "Select a JPG, JPEG, PNG, or WEBP photograph from your device or capture a live frame using your camera.",
  },
  {
    num: "02",
    title: "Preprocess Image",
    description:
      "Standardizes input resolution to 224 × 224 pixels, normalizes RGB values, and extracts Sobel edge and HSV texture features.",
  },
  {
    num: "03",
    title: "Extract Features & Classify",
    description:
      "Analyzes color vibrancy, skin condition, bruising, and mold indicators using real computer vision inference.",
  },
  {
    num: "04",
    title: "Deliver Guidance & Record",
    description:
      "Displays the freshness class, confidence score, shelf-life estimate, and saves the record to SQLite history.",
  },
];

const BENEFITS = [
  {
    title: "Faster Produce Inspection",
    description:
      "Replaces slow manual checks with consistent visual grading in seconds from a phone or desktop browser.",
  },
  {
    title: "Lower Food Wastage",
    description:
      "Identifies Moderately Fresh items early so households and stores prioritize items that should be used first.",
  },
  {
    title: "Traceable SQLite History",
    description:
      "Every analyzed item links back to its user profile, timestamp, visual cues, and storage recommendation.",
  },
  {
    title: "Academic Ready Architecture",
    description:
      "Includes complete Flask, OpenCV, TensorFlow CNN, and SQLite ER deliverables for VS Code demonstration.",
  },
];

const CLASS_REFERENCE_META = [
  {
    key: "sample_apple" as const,
    classLabel: "Fresh",
    description: "Vibrant natural color, firm unblemished surface, clean stem.",
    icon: CheckCircle2,
    iconColor: "text-emerald-700",
    headingColor: "text-emerald-900",
  },
  {
    key: "sample_banana" as const,
    classLabel: "Moderately Fresh",
    description: "Ripe peel with scattered brown speckles or mild softening. Consume soon.",
    icon: AlertTriangle,
    iconColor: "text-amber-700",
    headingColor: "text-amber-900",
  },
  {
    key: "sample_strawberry" as const,
    classLabel: "Spoiled",
    description: "Visible bruising, dark decayed areas, shriveled skin, or mold growth.",
    icon: XCircle,
    iconColor: "text-red-700",
    headingColor: "text-red-900",
  },
];

export function HomePage({ onNavigate, onLaunchSample }: HomePageProps) {
  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="max-w-[1200px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <div className="text-sm font-medium text-[#15803d]">
              Smart AI-Powered Freshness Detection
            </div>
            <h1 className="font-display font-bold text-[#122119] tracking-[-0.03em] leading-[1.08] text-[clamp(2.25rem,4vw,3.5rem)]">
              Fresh Tracker AI for Fruits and Vegetables
            </h1>
            <p className="text-base text-[#43574c] leading-relaxed max-w-[46ch]">
              Upload or capture a photograph of any fruit or vegetable to classify it
              into Fresh, Moderately Fresh, or Spoiled — complete with live image
              preprocessing, confidence scoring, and storage guidance.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate("scanner")}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Start Freshness Scan
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("about")}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#122119] hover:text-[#15803d] border border-[#dce6e0] hover:border-[#c4d4cb] bg-white rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                View Project Blueprint
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl overflow-hidden border border-[#dce6e0] bg-[#f7faf8] h-full min-h-[300px] lg:min-h-[420px]">
              <ProduceImage
                src={HERO_IMAGE_PATH}
                alt="Fresh green apples, broccoli florets, heirloom tomatoes, avocado, and baby spinach"
                className="w-full h-full object-cover object-right"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Classification Reference Strip (Clickable Real Samples) */}
      <section className="bg-[#f7faf8] border-y border-[#dce6e0] py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#122119] tracking-tight">
                Three-class freshness inspection
              </h2>
              <p className="text-sm sm:text-base text-[#43574c] leading-relaxed">
                Select any reference photograph below to open it inside the live scanner
                and test preprocessing and classification directly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("scanner")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803d] hover:text-[#166534] whitespace-nowrap shrink-0"
            >
              Open custom scanner
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CLASS_REFERENCE_META.map((meta) => {
              const sample = SAMPLE_PRODUCE.find((s) => s.key === meta.key)!;
              const Icon = meta.icon;
              return (
                <button
                  key={meta.key}
                  type="button"
                  onClick={() => onLaunchSample(meta.key)}
                  className="group text-left bg-white border border-[#dce6e0] hover:border-[#15803d]/50 rounded-xl overflow-hidden transition-colors flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#eff5f1]">
                    <ProduceImage
                      src={sample.imagePath}
                      alt={sample.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className={`inline-flex items-center gap-1.5 text-sm font-bold ${meta.headingColor}`}>
                        <Icon className={`w-4 h-4 ${meta.iconColor}`} />
                        {meta.classLabel}
                      </div>
                      <h3 className="text-base font-semibold text-[#122119]">
                        {sample.name}
                      </h3>
                      <p className="text-sm text-[#43574c] leading-relaxed">
                        {meta.description}
                      </p>
                    </div>
                    <div className="text-xs font-medium text-[#15803d] group-hover:underline pt-1">
                      Inspect this sample
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* How the System Works */}
      <section className="max-w-[1200px] mx-auto px-6 py-16 lg:py-24">
        <div className="space-y-2 max-w-2xl mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#122119] tracking-tight">
            How the detection pipeline works
          </h2>
          <p className="text-sm sm:text-base text-[#43574c] leading-relaxed">
            Built around the four-stage computer vision and machine learning workflow
            presented in our Review 2 system architecture.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {WORKFLOW_STEPS.map((step) => (
            <div key={step.num} className="space-y-3 border-t border-[#dce6e0] pt-5">
              <div className="font-mono text-sm font-semibold text-[#15803d] tabular-nums">
                {step.num}
              </div>
              <h3 className="text-lg font-semibold text-[#122119]">{step.title}</h3>
              <p className="text-sm text-[#43574c] leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits & Applications */}
      <section className="border-t border-[#dce6e0] bg-white py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#122119] tracking-tight">
                Practical value across the food chain
              </h2>
              <p className="text-sm sm:text-base text-[#43574c] leading-relaxed">
                Designed for everyday kitchens as well as commercial operations:
                homes, supermarkets, grocery stores, restaurants, and cold-storage warehouses.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("scanner")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
                >
                  Launch Scanner
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title} className="space-y-1.5">
                  <h3 className="text-base font-semibold text-[#122119]">{benefit.title}</h3>
                  <p className="text-sm text-[#43574c] leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
