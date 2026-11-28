import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Wand2,
  Clock,
  Palette,
  Mic,
  FileText,
  Loader2,
  AlertCircle,
  ClipboardPaste,
  FilePlus2,
  Settings2,
  Search,
  Shuffle,
  Users,
  UserCheck,
  Clapperboard,
  User,
  Image as ImageIcon,
  Film,
  Activity,
  Wrench,
  MessageSquare,
  Compass,
  Zap,
  Edit3,
  BookOpen,
  Trash2,
} from 'lucide-react';
import {
  AI_PROVIDER_PRESETS,
  ANIMATION_STYLES,
  DURATION_PRESETS,
  PRESENTER_SETUP_OPTIONS,
  SCENE_ACTION_DYNAMICS,
  TOPIC_CATEGORIES,
  buildJsonImportPrompt,
  buildMasterPrompt,
} from '../data/topics';
import {
  buildTopicKeyPointsPlan,
  computeStoryMilestones,
  extractTopicPointInfo,
  getPointSceneAllocations,
  recommendScenePlanForTopic,
  toKhmerDigits,
} from '../utils/narrativeEngine';
import type {
  AiProviderConfig,
  AnimationStyleId,
  DurationPresetId,
  GenerationRequest,
  PresenterSetupId,
  SceneActionDynamicId,
} from '../types/storyboard';

interface TopicCreatorProps {
  isGenerating: boolean;
  isImporting: boolean;
  errorMessage: string | null;
  aiConfig: AiProviderConfig;
  isAiReady: boolean;
  onGenerate: (req: GenerationRequest) => void;
  onImportPasted: (rawText: string, req: GenerationRequest) => void;
  onCreateOfflineDraft: (req: GenerationRequest) => void;
  onOpenSettings: () => void;
  onUpdateAiConfig?: (config: AiProviderConfig) => void;
}

const TOPIC_STARTER_TEMPLATES = [
  { label: '៧ វិធី...', text: '៧ វិធី' },
  { label: '៥ កំហុស...', text: '៥ កំហុសធ្ងន់ធ្ងរដែល' },
  { label: 'ហេតុអ្វី...', text: 'ហេតុអ្វីបានជា' },
  { label: 'របៀប...', text: 'របៀប' },
  { label: 'មេរៀនពី...', text: 'មេរៀនជីវិត និងបទពិសោធន៍ពី' },
  { label: 'ប្រវត្តិនៃ...', text: 'ប្រវត្តិនៃ' },
  { label: 'គន្លឹះ...', text: '៥ គន្លឹះសំខាន់ៗសម្រាប់' },
  { label: 'រឿងនិទាន...', text: 'រឿងនិទានអប់រំអំពី' },
  { label: 'រឿងខ្មោច...', text: 'រឿងខ្មោចព្រឺព្រួចអំពី' },
  { label: 'រឿងព្រេង...', text: 'រឿងព្រេងនិទានបុរាណខ្មែរអំពី' },
  { label: 'រឿងកំប្លែង...', text: 'រឿងកំប្លែងសើចចុកពោះអំពី' },
  { label: 'រឿងមន្តអាគមន៍...', text: 'រឿងមន្តអាគមន៍ យុទ្ធសិល្ប៍បង្ក្រាប' },
];

export const TopicCreator: React.FC<TopicCreatorProps> = ({
  isGenerating,
  isImporting,
  errorMessage,
  aiConfig,
  isAiReady,
  onGenerate,
  onImportPasted,
  onCreateOfflineDraft,
  onOpenSettings,
  onUpdateAiConfig,
}) => {
  const [categoryId, setCategoryId] = useState<string>('business-money');
  const [topic, setTopic] = useState<string>('៧ វិធីគ្រប់គ្រងលុយឱ្យមានប្រសិទ្ធភាព');
  const [durationPreset, setDurationPreset] = useState<DurationPresetId>('5-10');
  const [targetScenes, setTargetScenes] = useState<number>(20);
  const [endingScenes, setEndingScenes] = useState<number>(2);
  const [autoFitTopicScenes, setAutoFitTopicScenes] = useState<boolean>(true);
  const [animationStyle, setAnimationStyle] = useState<AnimationStyleId>('2d-cartoon');
  const [narratorVoice, setNarratorVoice] = useState<string>('Khmer Male Voice');
  const [presenterSetup, setPresenterSetup] = useState<PresenterSetupId>('group');
  const [actionDynamic, setActionDynamic] = useState<SceneActionDynamicId>('character-dialogue-speech');
  const [customNotes, setCustomNotes] = useState<string>('');

  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);
  const [showWebBridge, setShowWebBridge] = useState<boolean>(true);
  const [pastedJson, setPastedJson] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [copiedJsonPrompt, setCopiedJsonPrompt] = useState<boolean>(false);
  const [topicSearch, setTopicSearch] = useState<string>('');
  const [step2CategoryTab, setStep2CategoryTab] = useState<string>('business-money');
  const [step2Search, setStep2Search] = useState<string>('');
  const [showAllTabTopics, setShowAllTabTopics] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (categoryId) {
      setStep2CategoryTab(categoryId);
    }
  }, [categoryId]);

  useEffect(() => {
    let timer: any = null;
    if (isGenerating) {
      setElapsedSeconds(0);
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isGenerating]);

  const totalTopicCount = useMemo(
    () => TOPIC_CATEGORIES.reduce((sum, c) => sum + c.sampleTopics.length, 0),
    []
  );

  const filteredCategories = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    if (!q) return TOPIC_CATEGORIES;
    return TOPIC_CATEGORIES.filter(
      (c) =>
        c.nameKh.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.descriptionKh.toLowerCase().includes(q) ||
        c.sampleTopics.some((t) => t.toLowerCase().includes(q))
    );
  }, [topicSearch]);

  const matchingTopicsAcrossAll = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{ categoryId: string; categoryName: string; topic: string }> = [];
    for (const c of TOPIC_CATEGORIES) {
      for (const t of c.sampleTopics) {
        if (t.toLowerCase().includes(q)) {
          matches.push({ categoryId: c.id, categoryName: c.nameKh, topic: t });
        }
      }
    }
    return matches.slice(0, 18);
  }, [topicSearch]);

  const visibleStep2Topics = useMemo(() => {
    const q = step2Search.trim().toLowerCase();
    const list: Array<{ categoryId: string; categoryName: string; topic: string }> = [];

    const targetCategories =
      step2CategoryTab === 'all'
        ? TOPIC_CATEGORIES
        : TOPIC_CATEGORIES.filter((c) => c.id === step2CategoryTab);

    for (const cat of targetCategories) {
      for (const t of cat.sampleTopics) {
        if (!q || t.toLowerCase().includes(q) || cat.nameKh.toLowerCase().includes(q)) {
          list.push({ categoryId: cat.id, categoryName: cat.nameKh, topic: t });
        }
      }
    }

    if (step2CategoryTab === 'all' && !q && !showAllTabTopics) {
      return list.slice(0, 48);
    }

    return list;
  }, [step2CategoryTab, step2Search, showAllTabTopics]);

  const handlePickRandomTopic = () => {
    const withTopics = TOPIC_CATEGORIES.filter((c) => c.sampleTopics.length > 0);
    const randomCat = withTopics[Math.floor(Math.random() * withTopics.length)];
    const randomTopic =
      randomCat.sampleTopics[Math.floor(Math.random() * randomCat.sampleTopics.length)];
    setCategoryId(randomCat.id);
    setTopic(randomTopic);
  };

  const selectedCategory =
    TOPIC_CATEGORIES.find((c) => c.id === categoryId) || TOPIC_CATEGORIES[0];

  const selectedPresenter =
    PRESENTER_SETUP_OPTIONS.find((p) => p.id === presenterSetup) || PRESENTER_SETUP_OPTIONS[0];

  const selectedAction =
    SCENE_ACTION_DYNAMICS.find((a) => a.id === actionDynamic) || SCENE_ACTION_DYNAMICS[0];

  const activePreset =
    AI_PROVIDER_PRESETS.find((p) => p.id === aiConfig.provider) || AI_PROVIDER_PRESETS[0];

  const progressInfo = useMemo(() => {
    if (elapsedSeconds < 2) {
      return {
        percent: 25,
        title:
          presenterSetup === 'no-characters'
            ? '⚡ ដំណាក់កាលទី ១/៤៖ កំពុងរៀបចំ Outline & Visual Concepts តាម Topic...'
            : '⚡ ដំណាក់កាលទី ១/៤៖ កំពុងរៀបចំ Outline & តួអង្គជាក្រុម...',
        sub: `ដំណើរការលើ ${activePreset.name} (ម៉ូដែល ${activePreset.defaultModel || 'AI'})...`,
      };
    }
    if (elapsedSeconds < 5) {
      return {
        percent: 55,
        title: '✍️ ដំណាក់កាលទី ២/៤៖ កំពុងនិពន្ធ Khmer Narrator Script & សន្ទនា...',
        sub: `សរសេរប្រយោគនិទានជាភាសាខ្មែររលូនតាម ${targetScenes} ឈុត...`,
      };
    }
    if (elapsedSeconds < 9) {
      return {
        percent: 80,
        title: '🎬 ដំណាក់កាលទី ៣/៤៖ កំពុងបង្កើត Scene Actions & AI Image Prompts...',
        sub: 'រៀបចំប្លង់សកម្មភាព & Prompt រូបភាពអង់គ្លេសសម្រាប់ Midjourney/Flux...',
      };
    }
    return {
      percent: 94,
      title: '✨ ដំណាក់កាលទី ៤/៤៖ កំពុងផ្ទៀងផ្ទាត់ និងរៀបចំ Storyboard គម្រោង...',
      sub: 'ជិតរួចរាល់ហើយ! កំពុងត្រួតពិនិត្យទម្រង់ JSON & Timeline...',
    };
  }, [elapsedSeconds, activePreset, targetScenes]);

  const milestones = useMemo(
    () => computeStoryMilestones(targetScenes, endingScenes),
    [targetScenes, endingScenes]
  );

  const topicKeyPointsPlan = useMemo(
    () => buildTopicKeyPointsPlan(topic, categoryId, endingScenes),
    [topic, categoryId, endingScenes]
  );

  const pointAllocations = useMemo(
    () => getPointSceneAllocations(targetScenes, topicKeyPointsPlan.pointCount, endingScenes),
    [targetScenes, topicKeyPointsPlan.pointCount, endingScenes]
  );

  useEffect(() => {
    if (autoFitTopicScenes) {
      setTargetScenes(topicKeyPointsPlan.recommendedTotalScenes);
    }
  }, [autoFitTopicScenes, topicKeyPointsPlan.recommendedTotalScenes]);

  const recommendedPlan = useMemo(
    () => recommendScenePlanForTopic(topic, endingScenes, categoryId),
    [topic, endingScenes, categoryId]
  );

  const currentRequest: GenerationRequest = useMemo(
    () => ({
      categoryId,
      categoryLabelKh: `${selectedCategory.code}. ${selectedCategory.nameEn} – ${selectedCategory.nameKh}`,
      topic,
      durationPreset,
      targetScenes,
      endingScenes,
      animationStyle,
      narratorVoice,
      presenterSetup,
      presenterSetupLabel: selectedPresenter.labelKh,
      actionDynamic,
      actionDynamicLabel: selectedAction.labelKh,
      customNotes,
    }),
    [
      categoryId,
      selectedCategory,
      topic,
      durationPreset,
      targetScenes,
      endingScenes,
      animationStyle,
      narratorVoice,
      presenterSetup,
      selectedPresenter,
      actionDynamic,
      selectedAction,
      customNotes,
    ]
  );

  const generatedMasterPrompt = useMemo(
    () => buildMasterPrompt(currentRequest),
    [currentRequest]
  );

  const generatedJsonPrompt = useMemo(
    () => buildJsonImportPrompt(currentRequest),
    [currentRequest]
  );

  const handleDurationChange = (id: DurationPresetId) => {
    setDurationPreset(id);
    const preset = DURATION_PRESETS.find((d) => d.id === id);
    if (preset) {
      setAutoFitTopicScenes(false);
      setTargetScenes(preset.defaultScenes);
    }
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(generatedMasterPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleCopyJsonPrompt = async () => {
    await navigator.clipboard.writeText(generatedJsonPrompt);
    setCopiedJsonPrompt(true);
    setTimeout(() => setCopiedJsonPrompt(false), 2000);
  };

  return (
    <div className="creator-container">
      <header className="creator-hero">
        <div className="hero-badge">
          <Sparkles size={14} />
          <span>Khmer Educational Storytelling Animation System</span>
        </div>
        <h1>ជ្រើសរើសប្រធានបទ ដើម្បីបង្កើត Script & Storyboard វីដេអូថ្មី</h1>
        <p>
          បង្កើតវីដេអូអប់រំ 2D Cartoon ពេញលេញជាភាសាខ្មែរ — ប្រើបានដោយ <strong>ឥតគិតថ្លៃ មិនបាច់ API Key</strong> តាមរយៈ
          <strong> ChatGPT / Gemini Web</strong>, <strong>Ollama (Offline)</strong>, <strong>Offline Draft</strong> ឬភ្ជាប់ API (OpenRouter / Groq / Gemini / OpenAI)។
        </p>
      </header>

      {/* Step 1: Category Grid */}
      <section className="studio-card">
        <div className="card-header-row wrap">
          <div>
            <span className="step-pill">
              ជំហានទី ១ • {TOPIC_CATEGORIES.length} ប្រភេទ • {totalTopicCount}+ ប្រធានបទគំរូ
            </span>
            <h2>ជ្រើសរើសប្រភេទវីដេអូ (Topic Category)</h2>
          </div>

          <div className="toolbar-right">
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                placeholder={`ស្វែងរកក្នុង ${totalTopicCount}+ ប្រធានបទ...`}
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={handlePickRandomTopic}
              title="ជ្រើសរើសប្រធានបទចៃដន្យ"
            >
              <Shuffle size={14} />
              <span>រើសប្រធានបទចៃដន្យ</span>
            </button>
          </div>
        </div>

        {matchingTopicsAcrossAll.length > 0 && (
          <div className="search-matches-box">
            <span className="sample-label">
              រកឃើញប្រធានបទត្រូវគ្នា ({matchingTopicsAcrossAll.length}) — ចុចដើម្បីជ្រើសរើសភ្លាម៖
            </span>
            <div className="chip-row">
              {matchingTopicsAcrossAll.map((item) => (
                <button
                  key={`${item.categoryId}-${item.topic}`}
                  type="button"
                  className={`topic-chip ${topic === item.topic ? 'active' : ''}`}
                  onClick={() => {
                    setCategoryId(item.categoryId);
                    setTopic(item.topic);
                  }}
                >
                  <strong>[{item.categoryName}]</strong> {item.topic}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="category-grid">
          {filteredCategories.map((cat) => {
            const active = cat.id === categoryId;
            return (
              <button
                key={cat.id}
                type="button"
                className={`category-card ${active ? 'active' : ''}`}
                style={{ '--cat-accent': cat.accent } as React.CSSProperties}
                onClick={() => {
                  setCategoryId(cat.id);
                  setStep2CategoryTab(cat.id);
                  if (cat.sampleTopics.length > 0) {
                    setTopic(cat.sampleTopics[0]);
                  } else {
                    setTopic('');
                  }
                }}
              >
                <div className="category-top">
                  <span className="category-code">{cat.code}</span>
                  <span className="category-en">{cat.nameEn}</span>
                  {cat.sampleTopics.length > 0 && (
                    <span className="cat-count-pill">{cat.sampleTopics.length}</span>
                  )}
                </div>
                <div className="category-kh">{cat.nameKh}</div>
                <div className="category-desc">{cat.descriptionKh}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Topic Input + Custom Workspace + Quick Suggestions */}
      <section className="studio-card step2-topic-studio">
        <div className="card-header-row wrap">
          <div>
            <span className="step-pill">ជំហានទី ២ • ប្រអប់វាយ & ជ្រើសរើសប្រធានបទ</span>
            <h2>កំណត់ប្រធានបទវីដេអូ (Video Topic Workspace)</h2>
            <p className="muted-text">
              អ្នកអាច<strong>វាយបញ្ចូលប្រធានបទផ្ទាល់ខ្លួន</strong>ណាមួយដែលចង់ផលិត ឬ<strong>ជ្រើសរើសពីប្រធានបទគំរូ {totalTopicCount} ប្រធានបទ</strong> ខាងក្រោមដោយគ្រាន់តែចុចមួយដង។
            </p>
          </div>
          <div className="toolbar-right">
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={handlePickRandomTopic}
              title="ជ្រើសរើសប្រធានបទចៃដន្យពីបណ្ណាល័យ"
            >
              <Shuffle size={14} />
              <span>រើសប្រធានបទចៃដន្យ</span>
            </button>
            {topic && (
              <button
                type="button"
                className="btn-ghost btn-sm text-muted"
                onClick={() => setTopic('')}
                title="សម្អាតប្រធានបទ"
              >
                <Trash2 size={14} />
                <span>សម្អាត</span>
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Custom Topic Input & Typing Workspace */}
        <div className="custom-topic-box">
          <div className="custom-topic-box-header">
            <div className="custom-topic-title">
              <Edit3 size={16} className="text-amber" />
              <strong>ប្រអប់វាយប្រធានបទផ្ទាល់ខ្លួន (Custom Topic Input)</strong>
            </div>
            <div className="custom-topic-header-actions">
              {topic && (
                <button
                  type="button"
                  className="btn-ghost btn-xs text-muted"
                  onClick={() => setTopic('')}
                  title="សម្អាតអត្ថបទប្រធានបទ"
                >
                  <Trash2 size={13} />
                  <span>សម្អាត</span>
                </button>
              )}
              <span className="custom-topic-badge">
                {topic.trim().length > 0 ? `បានបញ្ចូល ${topic.trim().length} អក្សរ` : 'មិនទាន់វាយប្រធានបទ'}
              </span>
            </div>
          </div>

          <div className="custom-topic-textarea-wrap">
            <textarea
              className="custom-topic-textarea"
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="វាយបញ្ចូលប្រធានបទវីដេអូដែលអ្នកចង់បាននៅទីនេះ (ភាសាខ្មែរ ឬអង់គ្លេស)... ឧទាហរណ៍៖ ៧ វិធីគ្រប់គ្រងលុយឱ្យមានប្រសិទ្ធភាព, របៀបចាប់ផ្ដើមអាជីវកម្មតូច, មេរៀនជីវិតពី..."
            />
          </div>

          <div className="starter-templates-row">
            <span className="starter-label">គំរូចាប់ផ្ដើមរហ័ស (ចុចដើម្បីបន្ថែម)៖</span>
            <div className="starter-chips-wrap">
              {TOPIC_STARTER_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.label}
                  type="button"
                  className="starter-chip"
                  onClick={() => {
                    if (!topic.trim()) {
                      setTopic(tmpl.text + ' ');
                    } else if (!topic.startsWith(tmpl.text)) {
                      setTopic(tmpl.text + ' ' + topic.trim());
                    }
                  }}
                  title={`បន្ថែមពាក្យ «${tmpl.text}» នៅដើមប្រធានបទ`}
                >
                  + {tmpl.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Key Points & Complete Scene Plan for Selected Topic */}
        {topic.trim().length > 0 && (
          <div
            style={{
              marginTop: 14,
              padding: '14px 16px',
              borderRadius: 12,
              background: '#f8fafc',
              border: '1.5px solid #e2e8f0',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 10,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                  📋 ចំណុចសំខាន់ៗដែលត្រូវបង្ហាញសម្រាប់ Topic នេះ៖{' '}
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '2px 10px',
                      borderRadius: 999,
                      background: '#fef3c7',
                      color: '#92400e',
                      fontSize: '0.84rem',
                      marginLeft: 4,
                    }}
                  >
                    {toKhmerDigits(topicKeyPointsPlan.pointCount)} ចំណុច (បង្ហាញគ្រប់ ១០០%)
                  </span>
                </div>
                <div className="muted-text" style={{ fontSize: '0.82rem', marginTop: 3 }}>
                  រាល់ចំណុចទាំង {toKhmerDigits(topicKeyPointsPlan.pointCount)} ខាងក្រោមនឹងត្រូវបានលើកយកមកបង្ហាញក្នុង Storyboard ដោយមានន័យគ្រប់គ្រាន់ • <strong>១ Scene = ១០ វិនាទី (10s)</strong> • Scenes សម្រាប់បញ្ចប់ ១ Topic នេះ៖{' '}
                  <strong>
                    {targetScenes} ឈុត ({Math.floor((targetScenes * 10) / 60)} នាទី{' '}
                    {(targetScenes * 10) % 60 > 0
                      ? `${(targetScenes * 10) % 60} វិនាទី`
                      : '00 វិនាទី'}{' '}
                    | Ending {milestones.conclusionCount} ឈុត = {milestones.conclusionCount * 10}s)
                  </strong>
                </div>
              </div>

              <button
                type="button"
                className={
                  autoFitTopicScenes && targetScenes === topicKeyPointsPlan.recommendedTotalScenes
                    ? 'btn-secondary btn-sm'
                    : 'btn-primary btn-sm'
                }
                onClick={() => {
                  setAutoFitTopicScenes(true);
                  setTargetScenes(topicKeyPointsPlan.recommendedTotalScenes);
                }}
              >
                {autoFitTopicScenes && targetScenes === topicKeyPointsPlan.recommendedTotalScenes ? (
                  <>
                    <Check size={14} />
                    <span>រៀបស្វ័យប្រវត្តិ {topicKeyPointsPlan.recommendedTotalScenes} ឈុតសម្រាប់ ១ Topic</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>កំណត់ {topicKeyPointsPlan.recommendedTotalScenes} ឈុតស្វ័យប្រវត្តិ (1 Topic)</span>
                  </>
                )}
              </button>
            </div>

            <div
              style={{
                marginBottom: 10,
                padding: '6px 10px',
                borderRadius: 8,
                background: '#fffbeb',
                border: '1px solid #fde68a',
                fontSize: '0.78rem',
                color: '#92400e',
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span>A. ផ្ដើម: Scene 01–{String(milestones.introCount).padStart(2, '0')} ({milestones.introCount * 10}s)</span>
              <span>•</span>
              <span>
                B. ចំណុច ១–{toKhmerDigits(topicKeyPointsPlan.pointCount)}: Scene{' '}
                {String(milestones.introCount + 1).padStart(2, '0')}–{String(milestones.mainEnd).padStart(2, '0')} ({milestones.mainCount * 10}s)
              </span>
              <span>•</span>
              <span>
                C. មេរៀន: Scene {String(milestones.mainEnd + 1).padStart(2, '0')}–{String(milestones.lessonsEnd).padStart(2, '0')} ({milestones.lessonsCount * 10}s)
              </span>
              <span>•</span>
              <span>
                <strong>
                  D. បញ្ចប់ ១ Topic: Scene {String(milestones.lessonsEnd + 1).padStart(2, '0')}–{String(targetScenes).padStart(2, '0')} ({milestones.conclusionCount} ឈុត = {milestones.conclusionCount * 10}s)
                </strong>
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 8,
              }}
            >
              {topicKeyPointsPlan.points.map((pt, idx) => {
                const alloc = pointAllocations[idx];
                const sceneRangeLabel =
                  alloc && alloc.sceneCount > 0
                    ? alloc.startScene === alloc.endScene
                      ? `Scene ${String(alloc.startScene).padStart(2, '0')} (${alloc.durationSeconds}s)`
                      : `Scene ${String(alloc.startScene).padStart(2, '0')}–${String(alloc.endScene).padStart(2, '0')} (${alloc.durationSeconds}s)`
                    : 'គួរបង្កើនឈុត';
                return (
                  <div
                    key={pt.index}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      fontSize: '0.82rem',
                      lineHeight: 1.45,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 3,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: '#0369a1',
                          background: '#e0f2fe',
                          padding: '1px 7px',
                          borderRadius: 999,
                        }}
                      >
                        {sceneRangeLabel}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#64748b' }}>1 Scene = 10s</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#1e293b' }}>{pt.titleKh}</div>
                    <div style={{ color: '#475569', marginTop: 2 }}>{pt.meaningKh}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2 Topic Browser & Category Filter */}
        <div className="step2-browser-card">
          <div className="step2-browser-header wrap">
            <div className="step2-browser-title">
              <BookOpen size={16} className="text-amber" />
              <strong>បណ្ណាល័យប្រធានបទគំរូ ({totalTopicCount} ប្រធានបទ)</strong>
              <span className="badge-pill-light">ចុចលើប្រធានបទដើម្បីជ្រើសរើសភ្លាម</span>
            </div>

            <div className="search-box sm">
              <Search size={14} />
              <input
                type="text"
                placeholder="ស្វែងរកក្នុងបណ្ណាល័យប្រធានបទ..."
                value={step2Search}
                onChange={(e) => setStep2Search(e.target.value)}
              />
              {step2Search && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setStep2Search('')}
                  title="សម្អាតការស្វែងរក"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs for direct switching in Step 2 */}
          <div className="category-tabs-scroll">
            <button
              type="button"
              className={`cat-tab-chip ${step2CategoryTab === 'all' ? 'active' : ''}`}
              onClick={() => setStep2CategoryTab('all')}
            >
              🌐 ទាំងអស់ ({totalTopicCount})
            </button>
            {TOPIC_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`cat-tab-chip ${step2CategoryTab === cat.id ? 'active' : ''}`}
                onClick={() => {
                  setStep2CategoryTab(cat.id);
                  setCategoryId(cat.id);
                }}
              >
                <span className="cat-code-dot">{cat.code}</span>
                {cat.nameKh} ({cat.sampleTopics.length})
              </button>
            ))}
          </div>

          {/* Sample Topics Chips */}
          <div className="step2-topics-list">
            <div className="chip-row">
              {visibleStep2Topics.map((item) => {
                const isSelected = topic === item.topic;
                const itemPointInfo = extractTopicPointInfo(item.topic);
                return (
                  <button
                    key={`${item.categoryId}-${item.topic}`}
                    type="button"
                    className={`topic-chip ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setAutoFitTopicScenes(true);
                      setTopic(item.topic);
                      setCategoryId(item.categoryId);
                    }}
                    title={`ប្រភេទ៖ ${item.categoryName}`}
                  >
                    {step2CategoryTab === 'all' && (
                      <span className="topic-cat-badge">[{item.categoryName.split(' ')[0]}]</span>
                    )}
                    <span>{item.topic}</span>
                    {itemPointInfo.hasExplicitCount && itemPointInfo.pointCount && (
                      <span className="topic-cat-badge" style={{ marginLeft: 4 }}>
                        • {toKhmerDigits(itemPointInfo.pointCount)} ចំណុច
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {step2CategoryTab === 'all' && !step2Search.trim() && !showAllTabTopics && (
              <div style={{ marginTop: 10, textAlign: 'center' }}>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => setShowAllTabTopics(true)}
                >
                  បង្ហាញប្រធានបទទាំងអស់ ({totalTopicCount} ប្រធានបទ)
                </button>
              </div>
            )}
            {visibleStep2Topics.length === 0 && (
              <div className="empty-search-hint">
                <AlertCircle size={16} />
                <span>រកមិនឃើញប្រធានបទដែលត្រូវនឹង «{step2Search}» ឡើយ។ អ្នកអាចវាយប្រធានបទនេះដោយផ្ទាល់ក្នុងប្រអប់ខាងលើបាន!</span>
              </div>
            )}
          </div>
        </div>

        <div className="form-group" style={{ marginTop: 16 }}>
          <label>
            {presenterSetup === 'no-characters'
              ? 'ចំណុចបន្ថែម / រូបភាព Visual & វត្ថុដែលចង់បង្ហាញ (ជាជម្រើស)'
              : 'ចំណុចបន្ថែម / តួអង្គដែលចង់បាន (ជាជម្រើស)'}
          </label>
          <input
            type="text"
            className="input-field"
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            placeholder={
              presenterSetup === 'no-characters'
                ? 'ឧទាហរណ៍៖ ចង់ផ្តោតលើរូបភាពឯកសារ ឧបករណ៍កុំព្យូទ័រ តារាងក្រាហ្វិក ទេសភាពភ្នំពេញ...'
                : 'ឧទាហរណ៍៖ ចង់ឱ្យមានតួអង្គយុវជនខ្មែរឈ្មោះ ដារ៉ា និងគ្រូណែនាំ...'
            }
          />
        </div>
      </section>

      {/* Step 3: Presenter & Character Cast Setup */}
      <section className="studio-card">
        <div className="card-header-row">
          <div>
            <span className="step-pill">ជំហានទី ៣ • ជម្រើសតួអង្គ & រូបភាព Topic</span>
            <h2>ទម្រង់តួអង្គ ឬរូបភាពធ្វើបទបង្ហាញ (Presenter & Character Cast Setup)</h2>
            <p className="muted-text">
              ជ្រើសរើសទម្រង់តួអង្គធ្វើបទបង្ហាញក្នុងវីដេអូ — ជាក្រុមការងារច្រើននាក់ គូតួអង្គឆ្លើយឆ្លង ក្រុមតួអង្គដើរតួក្នុងសាច់រឿងជាក់ស្តែង ឬបង្ហាញតែរូបភាពតាម Topic ដោយមិនចាំបាច់ប្រើតួអង្គ។
            </p>
          </div>
        </div>

        <div className="options-grid-2x2">
          {PRESENTER_SETUP_OPTIONS.map((opt) => {
            const active = presenterSetup === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`setup-card-choice ${opt.id === 'no-characters' ? 'card-no-characters' : ''} ${active ? 'active' : ''}`}
                onClick={() => {
                  setPresenterSetup(opt.id);
                  if (opt.id === 'no-characters' && actionDynamic !== 'topic-broll') {
                    setActionDynamic('topic-broll');
                  }
                }}
              >
                <div className="setup-card-top">
                  <div className="setup-card-title">
                    {opt.id === 'group' && <Users size={18} className="text-amber" />}
                    {opt.id === 'duo' && <UserCheck size={18} className="text-amber" />}
                    {opt.id === 'drama-cast' && <Clapperboard size={18} className="text-amber" />}
                    {opt.id === 'solo' && <User size={18} className="text-amber" />}
                    {opt.id === 'no-characters' && <ImageIcon size={18} className="text-amber" />}
                    <span>{opt.labelKh.split('(')[0]}</span>
                  </div>
                  <span className="setup-card-badge">{opt.badgeKh}</span>
                </div>
                <p className="setup-card-desc">{opt.descriptionKh}</p>
                <div className="setup-card-hint">
                  <Sparkles size={12} />
                  <span>{opt.castHintKh}</span>
                </div>
              </button>
            );
          })}
        </div>

        {presenterSetup === 'no-characters' && (
          <div
            className="alert-banner-amber"
            style={{
              marginTop: 14,
              padding: '12px 16px',
              borderRadius: 10,
              background: '#fef3c7',
              border: '1.5px solid #fcd34d',
              color: '#92400e',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              fontSize: '0.88rem',
              lineHeight: 1.5,
            }}
          >
            <ImageIcon size={20} className="text-amber" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>របៀបបង្ហាញតែរូបភាពតាម Topic (Topic Visuals Only — គ្មានតួអង្គ)៖</strong>
              <div style={{ marginTop: 2, color: '#78350f' }}>
                វីដេអូនឹងផ្តោតលើរូបភាព Visual, B-roll, ឧបករណ៍, ឯកសារ, ទេសភាព និងចលនាកាមេរ៉ាដែលទាក់ទងនឹងប្រធានបទ «<strong>{topic.trim() || 'Topic របស់អ្នក'}</strong>» សុទ្ធសាធ ដោយមិនចាំបាច់មានតួអង្គមនុស្ស ឬអ្នកនិយាយឡើយ (អមដោយសំឡេងអ្នកនិទាន Khmer Voiceover ពិស្ដារ និង Subtitle ពេញលេញ)។
              </div>
            </div>
          </div>
        )}

        {presenterSetup === 'solo' && (
          <div
            className="alert-banner-amber"
            style={{
              marginTop: 14,
              padding: '12px 16px',
              borderRadius: 10,
              background: '#eff6ff',
              border: '1.5px solid #93c5fd',
              color: '#1e40af',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              fontSize: '0.88rem',
              lineHeight: 1.5,
            }}
          >
            <User size={20} style={{ flexShrink: 0, marginTop: 2, color: '#2563eb' }} />
            <div>
              <strong>របៀបអ្នកធ្វើបទបង្ហាញទោល (Solo Presenter • តួអង្គតែ ១ នាក់គត់)៖</strong>
              <div style={{ marginTop: 2, color: '#1e3a8a' }}>
                វីដេអូនឹងមានតួអង្គតែ ១ នាក់គត់ (Solo Presenter) ដឹកនាំសាច់រឿង ពន្យល់ និងធ្វើសកម្មភាពរស់រវើកពីដើមដល់ចប់ ដោយគ្មានតួអង្គដទៃទៀតមកជជែកឡើយ!
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Step 4: Scene Action Dynamics */}
      <section className="studio-card">
        <div className="card-header-row">
          <div>
            <span className="step-pill">ជំហានទី ៤ • ប្លង់សកម្មភាព & ការសម្ដែង</span>
            <h2>ស្ទីលប្លង់សកម្មភាព & ការសម្ដែងតួអង្គ (Scene Action Dynamics & Acting)</h2>
            <p className="muted-text">
              កំណត់របៀបដែលតួអង្គធ្វើសកម្មភាព និងនិយាយក្នុងឈុតនីមួយៗ — តួអង្គនិយាយផ្ទាល់តាម Script សាច់រឿងជាភាសាខ្មែរ អមដោយកាយវិការសម្ដែងរស់រវើក។
            </p>
          </div>
        </div>

        <div className="options-grid-2x2">
          {SCENE_ACTION_DYNAMICS.map((dyn) => {
            const active = actionDynamic === dyn.id;
            return (
              <button
                key={dyn.id}
                type="button"
                className={`setup-card-choice ${active ? 'active' : ''}`}
                onClick={() => setActionDynamic(dyn.id)}
              >
                <div className="setup-card-top">
                  <div className="setup-card-title">
                    {dyn.id === 'cinematic-action' && <Activity size={18} className="text-amber" />}
                    {dyn.id === 'hands-on-demo' && <Wrench size={18} className="text-amber" />}
                    {dyn.id === 'dialogue-roleplay' && <MessageSquare size={18} className="text-amber" />}
                    {dyn.id === 'field-documentary' && <Compass size={18} className="text-amber" />}
                    {dyn.id === 'topic-broll' && <Film size={18} className="text-amber" />}
                    {dyn.id === 'character-dialogue-speech' && <Mic size={18} className="text-amber" />}
                    <span>{dyn.labelKh.split('(')[0]}</span>
                  </div>
                  <span className="setup-card-badge">{dyn.badgeKh}</span>
                </div>
                <p className="setup-card-desc">{dyn.descriptionKh}</p>
                <div className="setup-card-hint">
                  <Sparkles size={12} />
                  <span>{dyn.actionHintKh}</span>
                </div>
              </button>
            );
          })}
        </div>

        {actionDynamic === 'character-dialogue-speech' && (
          <div
            className="alert-banner-amber"
            style={{
              marginTop: 14,
              padding: '12px 16px',
              borderRadius: 10,
              background: '#f0fdf4',
              border: '1.5px solid #86efac',
              color: '#166534',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              fontSize: '0.88rem',
              lineHeight: 1.5,
            }}
          >
            <Mic size={20} style={{ flexShrink: 0, marginTop: 2, color: '#16a34a' }} />
            <div>
              <strong>របៀបតួអង្គនិយាយផ្ទាល់តាម Script សាច់រឿង (Character Speaking & Story Acting)៖</strong>
              <div style={{ marginTop: 2, color: '#14532d' }}>
                គ្រប់ឈុតទាំងអស់ តួអង្គជាអ្នកនិយាយផ្ទាល់មាត់តាម Script សាច់រឿងជាភាសាខ្មែរ (មានឃ្លានិយាយ [ឈ្មោះតួអង្គ]៖ «...» ច្បាស់លាស់) អមដោយកាយវិការសម្ដែង និងអារម្មណ៍រស់រវើក ងាយស្រួលអាន ថតសំឡេង ឬកាត់តបញ្ចូលគ្នាក្នុង CapCut / Premiere ដោយមិនចាំបាច់ប្រើកម្មវិធី AI Voice/Lip-Sync ឡើយ។
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Step 5: Duration, Scene Count, Style, Voice */}
      <section className="studio-card">
        <div className="card-header-row">
          <div>
            <span className="step-pill">ជំហានទី ៥</span>
            <h2>កំណត់រយៈពេល ស្ទីល Animation និងសំឡេងអ្នកនិទាន</h2>
          </div>
        </div>

        <div className="settings-two-col">
          <div>
            <label className="icon-label">
              <Clock size={15} />
              <span>រយៈពេលវីដេអូ (Video Duration)</span>
            </label>
            <div className="pill-options">
              {DURATION_PRESETS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`option-pill ${durationPreset === d.id ? 'active' : ''}`}
                  onClick={() => handleDurationChange(d.id)}
                >
                  <strong>{d.labelKh}</strong>
                  <span>{d.sceneRange}</span>
                </button>
              ))}
            </div>

            {/* Detailed Scene Selector Box */}
            <div className="slider-box">
              <div className="slider-header" style={{ alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                    ចំនួនឈុតដែលត្រូវបង្កើត (Scene Count):
                  </span>
                  <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 2 }}>
                    ⏱️ រយៈពេលសរុបប៉ាន់ស្មាន៖{' '}
                    <strong>
                      {Math.floor((targetScenes * 10) / 60)} នាទី{' '}
                      {(targetScenes * 10) % 60 > 0 ? `${(targetScenes * 10) % 60} វិនាទី` : '00 វិនាទី'}
                    </strong>{' '}
                    (1 ឈុត = 10 វិនាទី / 1 Scene = 10s)
                  </div>
                </div>

                {/* Direct Number Input + Stepper */}
                <div className="scene-input-stepper">
                  <button
                    type="button"
                    className="btn-step"
                    onClick={() => {
                      setAutoFitTopicScenes(false);
                      setTargetScenes((v) => Math.max(4, v - 5));
                    }}
                    title="បន្ថយ ៥ ឈុត"
                  >
                    -5
                  </button>
                  <button
                    type="button"
                    className="btn-step"
                    onClick={() => {
                      setAutoFitTopicScenes(false);
                      setTargetScenes((v) => Math.max(4, v - 1));
                    }}
                    title="បន្ថយ ១ ឈុត"
                  >
                    -1
                  </button>
                  <div className="scene-number-display">
                    <input
                      type="number"
                      min={4}
                      max={180}
                      value={targetScenes}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val)) {
                          setAutoFitTopicScenes(false);
                          setTargetScenes(Math.max(4, Math.min(180, val)));
                        }
                      }}
                      className="scene-direct-input"
                    />
                    <span className="scene-input-unit">ឈុត</span>
                  </div>
                  <button
                    type="button"
                    className="btn-step"
                    onClick={() => {
                      setAutoFitTopicScenes(false);
                      setTargetScenes((v) => Math.min(180, v + 1));
                    }}
                    title="ថែម ១ ឈុត"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    className="btn-step"
                    onClick={() => {
                      setAutoFitTopicScenes(false);
                      setTargetScenes((v) => Math.min(180, v + 5));
                    }}
                    title="ថែម ៥ ឈុត"
                  >
                    +5
                  </button>
                </div>
              </div>

              {/* Range Slider 4 to 180 */}
              <input
                type="range"
                min={4}
                max={180}
                step={2}
                value={targetScenes}
                onChange={(e) => {
                  setAutoFitTopicScenes(false);
                  setTargetScenes(Number(e.target.value));
                }}
                className="range-slider"
              />

              {/* Quick Preset Scene Chips */}
              <div className="quick-scene-chips">
                <span className="quick-chip-label">រើសរហ័ស៖</span>
                <button
                  type="button"
                  className={`quick-scene-chip ${autoFitTopicScenes ? 'active' : ''}`}
                  onClick={() => {
                    setAutoFitTopicScenes(true);
                    setTargetScenes(topicKeyPointsPlan.recommendedTotalScenes);
                  }}
                >
                  ស្វ័យប្រវត្តិ ({topicKeyPointsPlan.recommendedTotalScenes} ឈុត)
                </button>
                {[6, 10, 18, 24, 30, 42, 60, 90, 120, 150].map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`quick-scene-chip ${!autoFitTopicScenes && targetScenes === num ? 'active' : ''}`}
                    onClick={() => {
                      setAutoFitTopicScenes(false);
                      setTargetScenes(num);
                    }}
                  >
                    {num} ឈុត
                  </button>
                ))}
              </div>

              <div className="slider-ticks">
                <span>4 ឈុត (40s)</span>
                <span>24–30 ឈុត (4–5m)</span>
                <span>42–60 ឈុត (7–10m)</span>
                <span>120–180 ឈុត (20–30m)</span>
              </div>

              {/* Ending / Conclusion Scenes Selector (1 Scene = 10s) */}
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1px dashed #cbd5e1',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                    🎬 កំណត់ Scenes សម្រាប់បញ្ចប់ក្នុង ១ Topic (Ending Scenes • 1 Scene = 10s):
                  </span>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    បញ្ចប់ {milestones.conclusionCount} ឈុត = {milestones.conclusionCount * 10} វិនាទី
                  </span>
                </div>
                <div className="quick-scene-chips" style={{ marginTop: 4 }}>
                  {[1, 2, 3, 4, 5].map((endNum) => (
                    <button
                      key={endNum}
                      type="button"
                      className={`quick-scene-chip ${endingScenes === endNum ? 'active' : ''}`}
                      onClick={() => setEndingScenes(endNum)}
                    >
                      {endNum} ឈុត ({endNum * 10}s)
                    </button>
                  ))}
                </div>
              </div>

              {/* Topic Points Coverage & 4-Act Breakdown */}
              <div
                style={{
                  marginTop: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  fontSize: '0.82rem',
                  lineHeight: 1.5,
                  color: '#78350f',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  {recommendedPlan.pointInfo.hasExplicitCount && recommendedPlan.pointInfo.pointCount ? (
                    <>
                      📌 រកឃើញ {toKhmerDigits(recommendedPlan.pointInfo.pointCount)}{' '}
                      {recommendedPlan.pointInfo.itemLabelKh}ក្នុង Topic — ប្រព័ន្ធនឹងលើកយកទាំង{' '}
                      {toKhmerDigits(recommendedPlan.pointInfo.pointCount)} ចំណុចមកបង្ហាញឱ្យគ្រប់ ១០០% និងមានអត្ថន័យពេញលេញ
                    </>
                  ) : (
                    <>
                      📌 ប្រព័ន្ធនឹងលើកយករាល់ចំណុចសំខាន់ៗទាំងអស់នៃ Topic មកបង្ហាញឱ្យគ្រប់ជ្រុងជ្រោយ និងមានអត្ថន័យពេញលេញ
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', color: '#92400e' }}>
                  <span>A. ផ្ដើម: {milestones.introCount} ឈុត ({milestones.introCount * 10}s)</span>
                  <span>•</span>
                  <span>B. សាច់រឿង/ចំណុច Topic: {milestones.mainCount} ឈុត ({milestones.mainCount * 10}s)</span>
                  <span>•</span>
                  <span>C. មេរៀនសំខាន់: {milestones.lessonsCount} ឈុត ({milestones.lessonsCount * 10}s)</span>
                  <span>•</span>
                  <span>
                    <strong>D. បញ្ចប់: {milestones.conclusionCount} ឈុត ({milestones.conclusionCount * 10}s)</strong>
                  </span>
                </div>
                {recommendedPlan.pointInfo.hasExplicitCount &&
                  recommendedPlan.pointInfo.pointCount &&
                  milestones.mainCount < recommendedPlan.pointInfo.pointCount && (
                    <div
                      style={{
                        marginTop: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ color: '#b45309' }}>
                        ⚠️ ចំនួនឈុតសាច់រឿង ({milestones.mainCount}) តិចជាងចំនួនចំណុច ({recommendedPlan.pointInfo.pointCount}) — គួរបង្កើនឈុតដើម្បីបង្ហាញគ្រប់ចំណុចបានលម្អិត។
                      </span>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => {
                          setAutoFitTopicScenes(true);
                          setTargetScenes(recommendedPlan.totalScenes);
                        }}
                      >
                        កំណត់ឈុតណែនាំ ({recommendedPlan.totalScenes} ឈុត = {recommendedPlan.totalSeconds}s)
                      </button>
                    </div>
                  )}
              </div>
            </div>
          </div>

          <div>
            <label className="icon-label">
              <Palette size={15} />
              <span>ស្ទីលរូបភាព & Animation (Visual & Animation Style — 3D / 2D / Live-Action)</span>
            </label>
            <div className="stack-options style-options-3d-grid">
              {ANIMATION_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`style-choice style-choice-3d ${animationStyle === s.id ? 'active' : ''}`}
                  onClick={() => setAnimationStyle(s.id)}
                >
                  <div className="style-choice-top-row">
                    <span className="style-choice-emoji">{s.icon}</span>
                    <span
                      className="style-badge-3d"
                      style={{
                        background: s.badgeColor || 'var(--amber)',
                      }}
                    >
                      {s.badge}
                    </span>
                  </div>
                  <strong className="style-choice-title">{s.labelKh}</strong>
                  <span className="style-choice-desc">{s.labelEn}</span>
                </button>
              ))}
            </div>

            <div className="form-group" style={{ marginTop: 14 }}>
              <label className="icon-label">
                <Mic size={15} />
                <span>សំឡេងអ្នកនិទាន (Narrator Voice)</span>
              </label>
              <select
                className="input-field"
                value={narratorVoice}
                onChange={(e) => setNarratorVoice(e.target.value)}
              >
                <option value="Khmer Male Voice">សំឡេងបុរសភាសាខ្មែរ (Khmer Male Voice — ណែនាំ)</option>
                <option value="Khmer Female Voice">សំឡេងស្ត្រីភាសាខ្មែរ (Khmer Female Voice)</option>
                <option value="Khmer Warm Documentary Narrator">
                  អ្នកនិទានបែបឯកសារប្រវត្តិសាស្ត្រ (Documentary Voice)
                </option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {errorMessage && (
        <div className="alert-error">
          <AlertCircle size={18} />
          <div style={{ flex: 1 }}>
            <div>
              <strong>មានបញ្ហាក្នុងការបង្កើត៖</strong> {errorMessage}
            </div>

            {/* Smart Recovery Action 1: Gemini Key entered in OpenAI or another provider */}
            {(aiConfig.provider !== 'gemini' &&
              (aiConfig.apiKey?.trim().startsWith('AQ.') ||
                aiConfig.apiKey?.trim().startsWith('AIza') ||
                errorMessage.includes('AQ.') ||
                errorMessage.includes('Incorrect API key provided: AQ.'))) &&
              onUpdateAiConfig && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '10px 14px',
                    background: '#eff6ff',
                    border: '1px solid #93c5fd',
                    borderRadius: 8,
                    color: '#1e40af',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    💡 សម្គាល់ឃើញ៖ API Key របស់អ្នក (<code>{aiConfig.apiKey?.slice(0, 8)}...</code>) គឺជា Google Gemini API Key ថ្មី មិនមែន OpenAI Key ទេ!
                  </div>
                  <div style={{ fontSize: '0.85rem', marginBottom: 8, color: '#1e3a8a' }}>
                    Google AI Studio បានប្ដូរទម្រង់ Key ទៅជា <code>AQ....</code>។ សូមចុចប៊ូតុងខាងក្រោមដើម្បីប្ដូរទៅប្រើ Google Gemini API ភ្លាមៗ៖
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: '0.84rem', padding: '6px 16px' }}
                    onClick={() => {
                      onUpdateAiConfig({
                        provider: 'gemini',
                        apiKey: aiConfig.apiKey,
                        model: 'gemini-3.8-flash',
                        baseUrl: '',
                      });
                    }}
                  >
                    ✨ ប្ដូរទៅប្រើ Google Gemini ជាមួយ Key នេះភ្លាមៗ
                  </button>
                </div>
              )}

            {/* Smart Recovery Action 2: Gemini 404 / Deprecated model */}
            {(errorMessage.includes('404') ||
              errorMessage.includes('gemini-2.5-flash') ||
              errorMessage.includes('no longer available') ||
              errorMessage.includes('update your code to use')) &&
              onUpdateAiConfig && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '10px 14px',
                    background: '#fef3c7',
                    border: '1px solid #fcd34d',
                    borderRadius: 8,
                    color: '#92400e',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    🔄 ម៉ូដែលចាស់លែងដំណើរការ៖ Google បានប្ដូរទៅប្រើ <code>gemini-3.8-flash</code>!
                  </div>
                  <div style={{ fontSize: '0.85rem', marginBottom: 8 }}>
                    សូមចុចប៊ូតុងខាងក្រោមដើម្បីធ្វើបច្ចុប្បន្នភាពទៅម៉ូដែលចុងក្រោយបង្អស់ដោយស្វ័យប្រវត្តិ៖
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: '0.84rem', padding: '6px 16px' }}
                    onClick={() => {
                      onUpdateAiConfig({
                        ...aiConfig,
                        provider: 'gemini',
                        model: 'gemini-3.8-flash',
                      });
                    }}
                  >
                    🚀 ប្ដូរទៅប្រើ Gemini 3.8 Flash ផ្លូវការភ្លាមៗ
                  </button>
                </div>
              )}

            {/* Smart Recovery Action 3: OpenRouter 429 Rate Limit */}
            {(errorMessage.includes('429') || errorMessage.includes('Rate Limit')) && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 14px',
                  background: '#fef3c7',
                  border: '1px solid #fcd34d',
                  borderRadius: 8,
                  color: '#92400e',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  ⚡ OpenRouter ជាប់ Rate Limit (កូតាឥតគិតថ្លៃកំពុងមមាញឹក)
                </div>
                <div style={{ fontSize: '0.85rem', marginBottom: 8 }}>
                  អ្នកអាចប្ដូរទៅប្រើ <strong>Google Gemini API</strong> (ឥតគិតថ្លៃ លឿនបំផុត & មិនជាប់កូតា) ឬបង្កើតជា <strong>Offline Draft</strong> ភ្លាមៗ៖
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: '0.84rem', padding: '6px 14px' }}
                    onClick={onOpenSettings}
                  >
                    🔑 ដាក់ Gemini API Key (ទទួលឥតគិតថ្លៃ)
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.84rem', padding: '6px 14px', background: '#fff' }}
                    onClick={() => onCreateOfflineDraft(currentRequest)}
                  >
                    📄 បង្កើតជា Offline Draft ភ្លាមៗ (មិនបាច់ចាំ AI)
                  </button>
                </div>
              </div>
            )}

            <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '0.82rem', padding: '5px 12px', background: '#ffffff', borderColor: '#fca5a5' }}
                onClick={onOpenSettings}
              >
                ⚙️ ប្ដូរ AI Provider / ម៉ូដែល
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '0.82rem', padding: '5px 12px', background: '#ffffff', borderColor: '#fca5a5' }}
                onClick={() => setShowWebBridge(true)}
              >
                📋 ប្រើ ChatGPT / Gemini Web (មិនបាច់ Key)
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '0.82rem', padding: '5px 12px', background: '#ffffff', borderColor: '#fca5a5' }}
                onClick={() => onCreateOfflineDraft(currentRequest)}
              >
                📄 បង្កើតជា Offline Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Speed Progress HUD */}
      {isGenerating && (
        <div className="generating-progress-card">
          <div className="progress-header-row">
            <div className="progress-title">
              <Zap size={18} className="text-amber" />
              <span>{progressInfo.title}</span>
            </div>
            <div className="progress-timer-pill">
              ⏱️ {elapsedSeconds} វិនាទី
            </div>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressInfo.percent}%` }} />
          </div>
          <p className="progress-subtext">{progressInfo.sub}</p>
        </div>
      )}

      {/* Action Bar */}
      <div className="creator-action-bar">
        <button
          type="button"
          className="btn-primary btn-xl"
          disabled={isGenerating || !topic.trim()}
          onClick={() => {
            if (!isAiReady) {
              onOpenSettings();
              return;
            }
            onGenerate(currentRequest);
          }}
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="spin" />
              <span>កំពុងបង្កើតដោយ {activePreset.name} ({targetScenes} ឈុត)...</span>
            </>
          ) : (
            <>
              <Wand2 size={18} />
              <span>
                {isAiReady
                  ? `បង្កើតដោយ AI (${activePreset.name})`
                  : `ភ្ជាប់ AI (${activePreset.name}) ដើម្បីបង្កើតស្វ័យប្រវត្តិ`}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          className="btn-outline btn-xl"
          onClick={onOpenSettings}
          title="ប្ដូរប្រភព AI (Ollama / OpenRouter / Groq / Gemini / OpenAI)"
        >
          <Settings2 size={17} />
          <span>ប្ដូរ AI: {aiConfig.provider.toUpperCase()}</span>
        </button>

        <button
          type="button"
          className="btn-secondary btn-xl"
          disabled={!topic.trim()}
          onClick={() => onCreateOfflineDraft(currentRequest)}
        >
          <FilePlus2 size={17} />
          <span>បង្កើតគម្រោងទទេ (Offline Draft)</span>
        </button>

        <button
          type="button"
          className={`btn-outline btn-xl ${showWebBridge ? 'active-toggle' : ''}`}
          onClick={() => setShowWebBridge((v) => !v)}
        >
          <ClipboardPaste size={17} />
          <span>ប្រើ ChatGPT / Gemini Web (ឥតគិតថ្លៃ)</span>
        </button>
      </div>

      <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
        <span>⚡ <strong>គន្លឹះល្បឿន៖</strong> ប្រើ <strong>Google Gemini API</strong> ឬ <strong>Groq Cloud</strong> ដើម្បីបង្កើតលឿនបំផុត (ត្រឹមតែ ២ ទៅ ៦ វិនាទីប៉ុណ្ណោះ)។</span>
      </div>

      {/* Zero-API-Key ChatGPT / Gemini Web Bridge */}
      {showWebBridge && (
        <section className="studio-card web-bridge-card">
          <div className="card-header-row wrap">
            <div>
              <span className="step-pill">ឥតគិតថ្លៃ 100% • មិនបាច់ API Key • មិនបាច់ដំឡើងអ្វី</span>
              <h3>វិធីងាយបំផុត៖ ចម្លង JSON Prompt → ដាក់ក្នុង ChatGPT / Gemini Web → បិទភ្ជាប់លទ្ធផលវិញ</h3>
              <p className="muted-text">
                គ្រាន់តែចុចចម្លង Prompt ខាងក្រោម យកទៅដាក់ក្នុង ChatGPT ឬ Gemini លើវេបសាយធម្មតា រួចចម្លងចម្លើយ JSON មកបិទភ្ជាប់នៅប្រអប់ខាងក្រោម — App នឹងបម្លែងជា Storyboard ពេញលេញ + Narrator TXT + Khmer SRT ដោយស្វ័យប្រវត្តិ!
              </p>
            </div>
            <div className="button-row">
              <button
                type="button"
                className="btn-primary"
                onClick={handleCopyJsonPrompt}
                disabled={!topic.trim()}
              >
                {copiedJsonPrompt ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedJsonPrompt ? 'បានចម្លង JSON Prompt!' : 'ជំហានទី ១៖ ចម្លង JSON Prompt'}</span>
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setShowPromptPreview((prev) => !prev)}
              >
                <FileText size={16} />
                <span>{showPromptPreview ? 'លាក់ Master Prompt' : 'មើល Master Prompt ធម្មតា'}</span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>ជំហានទី ២៖ បិទភ្ជាប់លទ្ធផល (JSON ឬចម្លើយទាំងមូល) ពី ChatGPT / Gemini Web នៅទីនេះ</label>
            <textarea
              rows={7}
              className="input-field textarea-field mono"
              value={pastedJson}
              onChange={(e) => setPastedJson(e.target.value)}
              placeholder='បិទភ្ជាប់លទ្ធផល JSON ពី ChatGPT ឬ Gemini នៅទីនេះ... (ទោះជាប់ ```json ... ``` ក៏ប្រព័ន្ធកាត់យកស្វ័យប្រវត្តិដែរ)'
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            {pastedJson && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPastedJson('')}
              >
                សម្អាតប្រអប់
              </button>
            )}
            <button
              type="button"
              className="btn-primary"
              disabled={isImporting || !pastedJson.trim()}
              onClick={() => onImportPasted(pastedJson, currentRequest)}
            >
              {isImporting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>កំពុងបម្លែង និងរក្សាទុក...</span>
                </>
              ) : (
                <>
                  <ClipboardPaste size={16} />
                  <span>បម្លែង និងបង្កើត Storyboard ភ្លាមៗ</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Live Master Prompt Preview (Text version) */}
      {showPromptPreview && (
        <section className="studio-card prompt-preview-card">
          <div className="card-header-row">
            <div>
              <h3>Master Prompt ធម្មតា (សម្រាប់អាន ឬប្រើក្នុង ChatGPT / Gemini)</h3>
              <p className="muted-text">
                Prompt នេះត្រូវបានបញ្ចូលប្រធានបទ រយៈពេល ចំនួនឈុត និងស្ទីល Animation ដែលអ្នកទើបជ្រើសរើសដោយស្វ័យប្រវត្តិ។
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={handleCopyPrompt}>
              {copiedPrompt ? <Check size={16} /> : <Copy size={16} />}
              <span>{copiedPrompt ? 'បានចម្លង!' : 'ចម្លងទាំងអស់'}</span>
            </button>
          </div>
          <pre className="prompt-code-block">{generatedMasterPrompt}</pre>
        </section>
      )}
    </div>
  );
};
