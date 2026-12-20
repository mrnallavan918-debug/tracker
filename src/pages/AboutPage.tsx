import { useEffect, useState } from "react";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import { ProduceImage } from "../components/ProduceImage.tsx";
import { fetchBlueprintFile, fetchBlueprintFiles } from "../lib/api.ts";
import { ABOUT_LAB_IMAGE_PATH, type BlueprintFileDetail, type BlueprintFileMeta } from "../types.ts";

type AboutTab = "overview" | "architecture" | "code";

const APPLICATION_AREAS = [
  { name: "Homes", detail: "Helps families prioritize produce that should be eaten before spoilage." },
  { name: "Supermarkets", detail: "Assists floor staff during rapid shelf-quality rotation checks." },
  { name: "Grocery Stores", detail: "Improves daily incoming stock verification with standardized records." },
  { name: "Restaurants", detail: "Supports kitchen prep quality control and lower ingredient waste." },
  { name: "Warehouses", detail: "Enables batch visual inspection before cold-chain dispatch." },
];

export function AboutPage() {
  const [tab, setTab] = useState<AboutTab>("overview");
  const [files, setFiles] = useState<BlueprintFileMeta[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("app");
  const [activeFile, setActiveFile] = useState<BlueprintFileDetail | null>(null);
  const [loadingCode, setLoadingCode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (tab !== "code" || files.length > 0) return;
    fetchBlueprintFiles()
      .then((res) => {
        setFiles(res.files);
        if (res.files.length > 0) {
          setSelectedKey(res.files[0].key);
        }
      })
      .catch(() => {});
  }, [tab, files.length]);

  useEffect(() => {
    if (tab !== "code" || !selectedKey) return;
    setLoadingCode(true);
    setCopied(false);
    fetchBlueprintFile(selectedKey)
      .then((detail) => setActiveFile(detail))
      .catch(() => setActiveFile(null))
      .finally(() => setLoadingCode(false));
  }, [tab, selectedKey]);

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = activeFile.filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold text-[#122119] tracking-tight">
            About Fresh Tracker AI
          </h1>
          <p className="text-sm sm:text-base text-[#43574c] max-w-2xl">
            Smart freshness detection covering problem definition, ER schema, computer
            vision workflow, and complete Python Flask source deliverables.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#f7faf8] border border-[#dce6e0] rounded-lg w-fit">
          {(
            [
              { id: "overview", label: "Overview" },
              { id: "architecture", label: "ER & Workflow" },
              { id: "code", label: "Python Flask Code" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === item.id
                  ? "bg-white text-[#122119] shadow-xs"
                  : "text-[#43574c] hover:text-[#122119]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Overview */}
      {tab === "overview" && (
        <div className="space-y-14">
          <div className="rounded-xl overflow-hidden border border-[#dce6e0] bg-[#f7faf8] aspect-[21/9]">
            <ProduceImage
              src={ABOUT_LAB_IMAGE_PATH}
              alt="Modern produce sorting and quality control warehouse"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[#122119]">Problem Statement</h2>
              <p className="text-sm text-[#43574c] leading-relaxed">
                Checking the freshness of fruits and vegetables manually relies heavily on
                subjective judgment, experience, and time-consuming visual sorting. Misjudging
                produce ripeness leads to avoidable spoilage, financial loss in retail supply
                chains, and unsafe consumption at home.
              </p>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[#122119]">Project Objectives</h2>
              <ul className="space-y-2 text-sm text-[#43574c] list-disc pl-5 leading-relaxed">
                <li>Classify food images accurately into Fresh, Moderately Fresh, and Spoiled.</li>
                <li>Standardize image preprocessing via resizing, normalization, and edge feature analysis.</li>
                <li>Persist every prediction record with timestamps inside a relational SQLite database.</li>
                <li>Provide an intuitive web interface usable on desktop, tablet, and mobile devices.</li>
              </ul>
            </div>
          </div>

          <div className="border-y border-[#dce6e0] py-10 grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-[#122119]">Existing System Limitations</h2>
              <ul className="space-y-2 text-sm text-[#43574c] list-disc pl-5 leading-relaxed">
                <li>Manual inspection is slow, inconsistent, and prone to human fatigue.</li>
                <li>No structured digital record of inspected items or historical trends.</li>
                <li>Subtle early bruising or surface speckling is easily overlooked.</li>
                <li>Difficult to scale evenly across multi-crate supermarket or warehouse batches.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-[#15803d]">Proposed System</h2>
              <ul className="space-y-2 text-sm text-[#43574c] list-disc pl-5 leading-relaxed">
                <li>Instant upload or live webcam capture directly from the web browser.</li>
                <li>Automated 224 × 224 resizing, RGB normalization, and Sobel edge inspection.</li>
                <li>Objective classification with confidence percentage and storage guidance.</li>
                <li>Personal dashboard and searchable history backed by normalized SQLite tables.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-bold text-[#122119]">Application Areas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {APPLICATION_AREAS.map((area) => (
                <div key={area.name} className="border-t border-[#dce6e0] pt-4 space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#122119]">{area.name}</h3>
                  <p className="text-xs text-[#43574c] leading-relaxed">{area.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: ER Diagram & Workflow */}
      {tab === "architecture" && (
        <div className="space-y-12">
          <div className="bg-white border border-[#dce6e0] rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#122119]">
                Relational Database Design (ER Diagram)
              </h2>
              <p className="text-sm text-[#43574c] mt-1">
                One user can record many predictions, and each prediction links to one food item.
              </p>
            </div>

            <div className="overflow-x-auto py-4">
              <svg
                viewBox="0 0 880 260"
                className="w-full min-w-[700px] h-auto"
                role="img"
                aria-label="Entity Relationship diagram connecting USER, PREDICTION, and FOOD_ITEM tables"
              >
                {/* Connectors */}
                <line x1="230" y1="130" x2="320" y2="130" stroke="#15803d" strokeWidth="2" />
                <text x="242" y="120" fill="#15803d" fontSize="12" fontWeight="600">1</text>
                <text x="294" y="120" fill="#15803d" fontSize="12" fontWeight="600">N</text>

                <line x1="560" y1="130" x2="650" y2="130" stroke="#15803d" strokeWidth="2" />
                <text x="572" y="120" fill="#15803d" fontSize="12" fontWeight="600">N</text>
                <text x="628" y="120" fill="#15803d" fontSize="12" fontWeight="600">1</text>

                {/* USER Table */}
                <g transform="translate(20, 40)">
                  <rect width="210" height="180" rx="10" fill="#FFFFFF" stroke="#c4d4cb" strokeWidth="1.5" />
                  <path d="M 0 10 Q 0 0 10 0 L 200 0 Q 210 0 210 10 L 210 40 L 0 40 Z" fill="#15803d" />
                  <text x="105" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700">USER</text>
                  <text x="16" y="68" fill="#122119" fontSize="12" fontFamily="JetBrains Mono, monospace">PK  User_ID</text>
                  <text x="16" y="96" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Name</text>
                  <text x="16" y="124" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Email (UNIQUE)</text>
                  <text x="16" y="152" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Password_Hash</text>
                </g>

                {/* PREDICTION Table */}
                <g transform="translate(320, 20)">
                  <rect width="240" height="220" rx="10" fill="#FFFFFF" stroke="#c4d4cb" strokeWidth="1.5" />
                  <path d="M 0 10 Q 0 0 10 0 L 230 0 Q 240 0 240 10 L 240 40 L 0 40 Z" fill="#122119" />
                  <text x="120" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700">PREDICTION</text>
                  <text x="16" y="68" fill="#122119" fontSize="12" fontFamily="JetBrains Mono, monospace">PK  Prediction_ID</text>
                  <text x="16" y="96" fill="#15803d" fontSize="12" fontFamily="JetBrains Mono, monospace">FK  User_ID</text>
                  <text x="16" y="124" fill="#15803d" fontSize="12" fontFamily="JetBrains Mono, monospace">FK  Item_ID</text>
                  <text x="16" y="152" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Result (3 classes)</text>
                  <text x="16" y="180" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Confidence</text>
                  <text x="16" y="206" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Date_Time</text>
                </g>

                {/* FOOD_ITEM Table */}
                <g transform="translate(650, 40)">
                  <rect width="210" height="180" rx="10" fill="#FFFFFF" stroke="#c4d4cb" strokeWidth="1.5" />
                  <path d="M 0 10 Q 0 0 10 0 L 200 0 Q 210 0 210 10 L 210 40 L 0 40 Z" fill="#15803d" />
                  <text x="105" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700">FOOD_ITEM</text>
                  <text x="16" y="68" fill="#122119" fontSize="12" fontFamily="JetBrains Mono, monospace">PK  Item_ID</text>
                  <text x="16" y="96" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Item_Name</text>
                  <text x="16" y="124" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Category</text>
                  <text x="16" y="152" fill="#43574c" fontSize="12" fontFamily="JetBrains Mono, monospace">    Image_Path</text>
                </g>
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-[#122119]">Dataset Folder Structure</h3>
              <pre className="text-xs font-mono text-[#122119] bg-white border border-[#dce6e0] rounded-lg p-4 overflow-x-auto leading-relaxed">
{`dataset/
├── train/
│   ├── Fresh/
│   ├── Moderately Fresh/
│   └── Spoiled/
└── val/
    ├── Fresh/
    ├── Moderately Fresh/
    └── Spoiled/`}
              </pre>
            </div>

            <div className="bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-[#122119]">9-Step System Workflow</h3>
              <ol className="text-sm text-[#43574c] space-y-1.5 list-decimal pl-5">
                <li>User uploads or captures a fruit/vegetable photo.</li>
                <li>Image input module validates format and size.</li>
                <li>OpenCV resizes and normalizes pixel values.</li>
                <li>Feature extraction captures color and edge maps.</li>
                <li>Trained vision model inspects the processed input.</li>
                <li>Predicts Fresh, Moderately Fresh, or Spoiled.</li>
                <li>Result screen displays confidence and guidance.</li>
                <li>Prediction record saves to SQLite database.</li>
                <li>User reviews analytics in Dashboard and History.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Python Flask / OpenCV / TensorFlow Source Deliverables */}
      {tab === "code" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-semibold text-[#64786d] px-1 mb-2">
              python_backend/ Deliverables
            </div>
            {files.map((file) => {
              const selected = selectedKey === file.key;
              return (
                <button
                  key={file.key}
                  type="button"
                  onClick={() => setSelectedKey(file.key)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors ${
                    selected
                      ? "bg-[#ecfdf3] border-[#15803d] text-[#122119]"
                      : "bg-white border-[#dce6e0] hover:border-[#c4d4cb] text-[#43574c]"
                  }`}
                >
                  <div className="font-mono text-xs font-semibold text-[#15803d]">
                    {file.filename}
                  </div>
                  <div className="text-sm font-semibold text-[#122119] mt-0.5">
                    {file.title}
                  </div>
                  <p className="text-xs text-[#43574c] mt-1 leading-relaxed">
                    {file.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-white border border-[#dce6e0] rounded-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#dce6e0] bg-[#f7faf8]">
              <div className="font-mono text-xs font-semibold text-[#122119]">
                python_backend/{activeFile?.filename ?? "..."}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!activeFile}
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#122119] bg-white border border-[#dce6e0] rounded-lg hover:border-[#c4d4cb] transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  disabled={!activeFile}
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            </div>

            {loadingCode ? (
              <div className="py-20 flex items-center justify-center gap-2 text-sm text-[#43574c]">
                <Loader2 className="w-4 h-4 animate-spin text-[#15803d]" />
                Loading source file...
              </div>
            ) : (
              <pre className="p-5 text-xs font-mono text-[#122119] leading-relaxed overflow-x-auto max-h-[620px] bg-white">
                {activeFile?.content ?? "Select a file from the left to inspect its source code."}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
