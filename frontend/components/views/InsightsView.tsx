import { useState, useEffect } from "react";
import backend from "@/lib/backend-client";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  TrendingUp,
  CheckCircle,
  Award,
  Lightbulb,
  Sun,
  Moon,
  Apple,
  Pill,
  Heart,
  Activity,
  Zap,
  ChevronRight,
  Star,
} from "lucide-react";
import { logErrorSilently } from "@/lib/silent-error-handler";

interface UserInsight {
  id: number;
  insight_type: string;
  insight_category: string;
  title: string;
  description: string;
  recommendations: string[];
  data_points: Record<string, any>;
  generated_at: Date;
  acknowledged: boolean;
}

interface Recommendation {
  id: string;
  category: string;
  title: string;
  description: string;
  action?: string;
  priority: "high" | "medium" | "low";
  reasoning: string;
}

interface DetectedInsight {
  id: string;
  intentType: string;
  extractedData: Record<string, any>;
  confidence: number;
  emmaSuggestionText?: string;
  status: string;
  createdAt: Date;
}

const INTENT_CONFIG: Record<string, {
  label: string;
  icon: React.ElementType;
  gradient: string;
  iconBg: string;
  iconColor: string;
  accentColor: string;
  emoji: string;
}> = {
  morning_routine: {
    label: "Morning Routine",
    icon: Sun,
    gradient: "from-amber-400 via-orange-400 to-rose-400",
    iconBg: "bg-amber-100 dark:bg-amber-900/40",
    iconColor: "text-amber-600 dark:text-amber-400",
    accentColor: "border-amber-300 dark:border-amber-700",
    emoji: "🌅",
  },
  evening_routine: {
    label: "Evening Routine",
    icon: Moon,
    gradient: "from-indigo-400 via-purple-400 to-violet-500",
    iconBg: "bg-indigo-100 dark:bg-indigo-900/40",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    accentColor: "border-indigo-300 dark:border-indigo-700",
    emoji: "🌙",
  },
  diet_nutrition: {
    label: "Diet & Nutrition",
    icon: Apple,
    gradient: "from-emerald-400 via-teal-400 to-cyan-400",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    accentColor: "border-emerald-300 dark:border-emerald-700",
    emoji: "🥗",
  },
  doctors_orders: {
    label: "Health Tracker",
    icon: Pill,
    gradient: "from-blue-400 via-sky-400 to-cyan-400",
    iconBg: "bg-blue-100 dark:bg-blue-900/40",
    iconColor: "text-blue-600 dark:text-blue-400",
    accentColor: "border-blue-300 dark:border-blue-700",
    emoji: "💊",
  },
  mood: {
    label: "Mood",
    icon: Heart,
    gradient: "from-pink-400 via-rose-400 to-red-400",
    iconBg: "bg-pink-100 dark:bg-pink-900/40",
    iconColor: "text-pink-600 dark:text-pink-400",
    accentColor: "border-pink-300 dark:border-pink-700",
    emoji: "💖",
  },
  symptoms: {
    label: "Health Note",
    icon: Activity,
    gradient: "from-purple-400 via-violet-400 to-indigo-400",
    iconBg: "bg-purple-100 dark:bg-purple-900/40",
    iconColor: "text-purple-600 dark:text-purple-400",
    accentColor: "border-purple-300 dark:border-purple-700",
    emoji: "🩺",
  },
  wellness_general: {
    label: "Wellness",
    icon: Sparkles,
    gradient: "from-violet-400 via-purple-400 to-pink-400",
    iconBg: "bg-violet-100 dark:bg-violet-900/40",
    iconColor: "text-violet-600 dark:text-violet-400",
    accentColor: "border-violet-300 dark:border-violet-700",
    emoji: "✨",
  },
};

const FALLBACK_CONFIG = {
  label: "Insight",
  icon: Sparkles,
  gradient: "from-purple-400 to-pink-400",
  iconBg: "bg-purple-100 dark:bg-purple-900/40",
  iconColor: "text-purple-600 dark:text-purple-400",
  accentColor: "border-purple-300 dark:border-purple-700",
  emoji: "💡",
};

function ConfidenceDots({ confidence }: { confidence: number }) {
  const filled = Math.round(confidence * 5);
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 h-1.5 rounded-full transition-colors ${
            i < filled ? "bg-current opacity-100" : "bg-current opacity-20"
          }`}
        />
      ))}
      <span className="text-xs ml-1 opacity-70">{Math.round(confidence * 100)}% match</span>
    </div>
  );
}

function InsightCard({
  insight,
  onApply,
  onDismiss,
  applying,
}: {
  insight: DetectedInsight;
  onApply: (id: string) => void;
  onDismiss: (id: string) => void;
  applying: string | null;
}) {
  const config = INTENT_CONFIG[insight.intentType] ?? FALLBACK_CONFIG;
  const Icon = config.icon;
  const isApplying = applying === insight.id;
  const isApplied = insight.status === "applied";
  const isDismissed = insight.status === "dismissed";

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-all duration-300 ${config.accentColor} ${
        isApplied || isDismissed ? "opacity-50" : ""
      }`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${config.gradient}`} />

      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${config.iconBg} flex items-center justify-center text-2xl shadow-inner`}>
            {config.emoji}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs font-semibold uppercase tracking-wide ${config.iconColor}`}>
                {config.label}
              </span>
              {insight.confidence >= 0.9 && (
                <span className="inline-flex items-center gap-0.5 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded-full font-medium">
                  <Star className="w-2.5 h-2.5" /> Top pick
                </span>
              )}
            </div>

            <p className="text-sm text-foreground font-medium leading-snug mb-3">
              {insight.emmaSuggestionText ?? "Emma detected a wellness insight from your conversation."}
            </p>

            <div className={`${config.iconColor}`}>
              <ConfidenceDots confidence={insight.confidence} />
            </div>
          </div>
        </div>

        {!isApplied && !isDismissed && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button
              size="sm"
              className={`flex-1 bg-gradient-to-r ${config.gradient} text-white border-0 hover:opacity-90 transition-opacity font-medium`}
              onClick={() => onApply(insight.id)}
              disabled={isApplying}
            >
              {isApplying ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving…
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Save insight
                </span>
              )}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => onDismiss(insight.id)}
              disabled={isApplying}
            >
              Skip
            </Button>
          </div>
        )}

        {isApplied && (
          <div className="flex items-center gap-1.5 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
            <CheckCircle className="w-4 h-4" />
            Saved to your profile
          </div>
        )}
      </div>
    </div>
  );
}

function StatsBar({ insights }: { insights: DetectedInsight[] }) {
  const applied = insights.filter((i) => i.status === "applied").length;
  const pending = insights.filter((i) => i.status === "pending").length;
  const categories = new Set(insights.map((i) => i.intentType)).size;

  return (
    <div className="grid grid-cols-3 gap-3">
      {[
        { label: "Detected", value: insights.length, icon: Zap, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/30" },
        { label: "Saved", value: applied, icon: CheckCircle, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/30" },
        { label: "Categories", value: categories, icon: Award, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/30" },
      ].map(({ label, value, icon: Icon, color, bg }) => (
        <div key={label} className={`${bg} rounded-xl p-3 text-center`}>
          <Icon className={`w-4 h-4 mx-auto mb-1 ${color}`} />
          <div className={`text-xl font-bold ${color}`}>{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      ))}
    </div>
  );
}

export function InsightsView() {
  const [insights, setInsights] = useState<UserInsight[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [detectedInsights, setDetectedInsights] = useState<DetectedInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState<string | null>(null);
  const [showAcknowledged, setShowAcknowledged] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const userId = localStorage.getItem("emma_user_id") || "";

  useEffect(() => {
    loadData();
  }, [showAcknowledged]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [insightsRes, recsRes, suggestionsRes] = await Promise.all([
        backend.profile.getInsights({
          user_id: userId,
          limit: 20,
          acknowledged: showAcknowledged ? undefined : false,
        }),
        backend.profile.getRecommendations({ user_id: userId }),
        backend.insights.getSuggestions({ userId }),
      ]);

      setInsights(insightsRes.insights);
      setRecommendations(recsRes.recommendations);
      setDetectedInsights(suggestionsRes.suggestions as unknown as DetectedInsight[]);
    } catch (error) {
      await logErrorSilently(error, {
        componentName: "InsightsView",
        errorType: "api_failure",
        severity: "low",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDemo = async () => {
    setGenerating(true);
    try {
      const res = await backend.insights.seedDemoInsights({ userId });
      setDetectedInsights(res.insights as unknown as DetectedInsight[]);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    } catch (error) {
      console.error("Failed to generate demo insights:", error);
      await logErrorSilently(error, {
        componentName: "InsightsView",
        errorType: "api_failure",
        severity: "low",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleApply = async (id: string) => {
    setApplying(id);
    try {
      await backend.insights.applySuggestion({ suggestionId: id, userId });
      setDetectedInsights((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: "applied" } : i))
      );
    } catch (error) {
      console.error("Failed to apply insight:", error);
    } finally {
      setApplying(null);
    }
  };

  const handleDismiss = async (id: string) => {
    try {
      await backend.insights.dismissSuggestion({ suggestionId: id, userId });
      setDetectedInsights((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: "dismissed" } : i))
      );
    } catch (error) {
      console.error("Failed to dismiss insight:", error);
    }
  };

  const handleAcknowledge = async (insightId: number) => {
    try {
      await backend.profile.acknowledgeInsight({ user_id: userId, insight_id: insightId });
      await loadData();
    } catch (error) {
      await logErrorSilently(error, {
        componentName: "InsightsView",
        errorType: "api_failure",
        severity: "low",
      });
    }
  };

  const pendingInsights = detectedInsights.filter((i) => i.status === "pending");
  const processedInsights = detectedInsights.filter((i) => i.status !== "pending");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 animate-pulse" />
          <p className="text-sm text-muted-foreground">Loading your insights…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-2xl mx-auto">
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 rounded-full animate-bounce"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 60}%`,
                backgroundColor: ["#a855f7", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"][i % 5],
                animationDelay: `${Math.random() * 0.5}s`,
                animationDuration: `${0.5 + Math.random() * 1}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-600 p-6 text-white shadow-lg">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Sparkles className="w-6 h-6" />
                Wellness Insights
              </h1>
              <p className="text-purple-200 text-sm mt-1">
                Emma learns from every conversation to personalize your care
              </p>
            </div>
            <Button
              onClick={handleGenerateDemo}
              disabled={generating}
              className="flex-shrink-0 bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-sm font-medium transition-all"
              size="sm"
            >
              {generating ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Generating…
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Generate Demo
                </span>
              )}
            </Button>
          </div>

          {detectedInsights.length > 0 && (
            <div className="mt-4">
              <StatsBar insights={detectedInsights} />
            </div>
          )}
        </div>
      </div>

      {pendingInsights.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
            <h2 className="text-base font-semibold text-foreground">
              New from Emma
            </h2>
            <span className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 px-2 py-0.5 rounded-full font-medium">
              {pendingInsights.length} to review
            </span>
          </div>

          <div className="space-y-3">
            {pendingInsights.map((insight) => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onApply={handleApply}
                onDismiss={handleDismiss}
                applying={applying}
              />
            ))}
          </div>
        </div>
      )}

      {pendingInsights.length === 0 && detectedInsights.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
          <div className="text-4xl mb-3">💬</div>
          <h3 className="font-semibold text-foreground mb-1">No insights yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Chat with Emma or tap <strong>Generate Demo</strong> to see how insights work
          </p>
          <Button
            onClick={handleGenerateDemo}
            disabled={generating}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0"
          >
            <Zap className="w-4 h-4 mr-1.5" />
            {generating ? "Generating…" : "Generate Demo Insights"}
          </Button>
        </div>
      )}

      {processedInsights.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Previously Reviewed
          </h2>
          <div className="space-y-3">
            {processedInsights.map((insight) => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onApply={handleApply}
                onDismiss={handleDismiss}
                applying={applying}
              />
            ))}
          </div>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            Personalized Recommendations
          </h2>
          <div className="space-y-2">
            {recommendations.map((rec) => {
              const priorityStyle =
                rec.priority === "high"
                  ? "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20"
                  : rec.priority === "medium"
                  ? "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20"
                  : "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20";

              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border p-4 ${priorityStyle}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground text-sm mb-0.5">{rec.title}</h3>
                      <p className="text-xs text-muted-foreground">{rec.description}</p>
                    </div>
                    {rec.action && (
                      <Button size="sm" variant="outline" className="flex-shrink-0 text-xs">
                        {rec.action}
                        <ChevronRight className="w-3 h-3 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {insights.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              Wellness History
            </h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={() => setShowAcknowledged(!showAcknowledged)}
            >
              {showAcknowledged ? "Show new only" : "Show all"}
            </Button>
          </div>

          <div className="space-y-2">
            {insights.map((insight) => (
              <div
                key={insight.id}
                className={`bg-white dark:bg-gray-900 rounded-xl p-4 border transition-all ${
                  insight.acknowledged
                    ? "border-gray-200 dark:border-gray-700 opacity-50"
                    : "border-purple-200 dark:border-purple-800"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {insight.insight_category === "achievement" && <Award className="w-4 h-4 text-yellow-500" />}
                      {insight.insight_category === "wellness" && <Sparkles className="w-4 h-4 text-purple-500" />}
                      {insight.insight_category === "trend" && <TrendingUp className="w-4 h-4 text-blue-500" />}
                      <h3 className="font-semibold text-foreground text-sm">{insight.title}</h3>
                      {insight.acknowledged && <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                    </div>
                    <p className="text-xs text-muted-foreground">{insight.description}</p>
                  </div>
                  {!insight.acknowledged && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAcknowledge(insight.id)}
                      className="flex-shrink-0 text-xs"
                    >
                      Got it
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
