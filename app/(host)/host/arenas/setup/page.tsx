"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Plus, Save, Sparkles, Trash2, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import ArenaInputCheck from "@/app/components/common/ArenaInputCheck";
import { ArenaSelect } from "@/app/components/common/ArenaSelect";
import { ArenaTextarea } from "@/app/components/common/ArenaTextarea";
import {
  hostApi,
  type ArenaCategory,
  type ArenaCreateQuestion,
  type ArenaQuestion,
  type ArenaQuestionType,
  type ArenaQuestionUploadPreview,
} from "@/app/lib/host-api";

type ArenaQuestionForm = {
  id: number;
  prompt_text: string;
  time_limit: string;
  options: string[];
  correct_answer: string;
  correct_answers: string[];
  point_value: string;
  is_ai_generated: boolean;
  type: ArenaQuestionType;
};

const questionTypeOptions: Array<{
  value: ArenaQuestionType;
  label: string;
}> = [
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "multiple_select", label: "Multiple select" },
  { value: "true_false", label: "True / False" },
  { value: "numeric", label: "Numeric" },
  { value: "short_answer", label: "Short answer" },
];

const languageOptions = [
  { value: "en", label: "English (Global)" },
  { value: "en-wa", label: "English - West African" },
  { value: "en-ea", label: "English - East African" },
  { value: "fr", label: "French (Global)" },
  { value: "fr-wa", label: "French - West African" },
  { value: "es", label: "Spanish" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
];

function createQuestion(id: number): ArenaQuestionForm {
  return {
    id,
    prompt_text: "",
    time_limit: "10",
    options: ["", ""],
    correct_answer: "",
    correct_answers: [],
    point_value: "100",
    is_ai_generated: false,
    type: "multiple_choice",
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ detail?: string }>(error)) {
    return error.response?.data?.detail || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function hasOptions(type: ArenaQuestionType) {
  return (
    type === "multiple_choice" ||
    type === "multiple_select" ||
    type === "true_false"
  );
}

function toQuestionForm(
  question: ArenaQuestion,
  id: number,
): ArenaQuestionForm {
  return {
    id,
    prompt_text: question.prompt_text,
    time_limit: String(question.time_limit_seconds),
    options: question.options || [],
    correct_answer:
      question.correct_option_index == null
        ? question.correct_answer_string || ""
        : String(question.correct_option_index),
    correct_answers: (question.correct_answers || []).map(String),
    point_value: String(question.point_value),
    is_ai_generated: true,
    type: question.type,
  };
}

export default function SetupArenaPage() {
  const router = useRouter();
  const nextQuestionId = useRef(1);
  const questionsSectionRef = useRef<HTMLElement | null>(null);
  const [arenaName, setArenaName] = useState("");
  const [category, setCategory] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [categories, setCategories] = useState<ArenaCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [questions, setQuestions] = useState<ArenaQuestionForm[]>([
    createQuestion(0),
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showAiGenerator, setShowAiGenerator] = useState(false);
  const [showUploadPreview, setShowUploadPreview] = useState(false);
  const [aiSubject, setAiSubject] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState("5");
  const [aiDifficulty, setAiDifficulty] = useState("medium");
  const [aiLanguage, setAiLanguage] = useState("en");
  const [isGenerating, setIsGenerating] = useState(false);
  const [questionFile, setQuestionFile] = useState<File | null>(null);
  const [useAiParse, setUseAiParse] = useState(false);
  const [uploadPreview, setUploadPreview] =
    useState<ArenaQuestionUploadPreview | null>(null);
  const [isPreviewingUpload, setIsPreviewingUpload] = useState(false);

  useEffect(() => {
    let active = true;

    hostApi
      .listArenaCategories()
      .then((items) => {
        if (active) setCategories(items);
      })
      .catch((categoryError: unknown) => {
        console.error("Failed to load arena categories", categoryError);
        if (active) {
          toast.error(
            getErrorMessage(categoryError, "Could not load arena categories."),
          );
        }
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateQuestionField = (
    id: number,
    field: "prompt_text" | "time_limit" | "correct_answer" | "point_value",
    value: string,
  ) => {
    setQuestions((current) =>
      current.map((question) =>
        question.id === id ? { ...question, [field]: value } : question,
      ),
    );
  };

  const updateQuestionType = (id: number, type: ArenaQuestionType) => {
    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== id) return question;
        const options =
          type === "true_false"
            ? ["True", "False"]
            : type === "multiple_choice" || type === "multiple_select"
              ? question.options.length >= 2
                ? question.options
                : ["", ""]
              : [];
        return {
          ...question,
          type,
          options,
          correct_answer: "",
          correct_answers: [],
        };
      }),
    );
  };

  const updateOption = (id: number, optionIndex: number, value: string) => {
    setQuestions((current) =>
      current.map((question) =>
        question.id === id
          ? {
              ...question,
              options: question.options.map((option, index) =>
                index === optionIndex ? value : option,
              ),
            }
          : question,
      ),
    );
  };

  const removeOption = (id: number, optionIndex: number) => {
    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== id || question.options.length <= 2) {
          return question;
        }

        const correctAnswer = Number(question.correct_answer);
        const nextCorrectAnswer =
          question.correct_answer === ""
            ? ""
            : correctAnswer === optionIndex
              ? ""
              : String(
                  correctAnswer > optionIndex
                    ? correctAnswer - 1
                    : correctAnswer,
                );
        const nextCorrectAnswers = question.correct_answers
          .map(Number)
          .filter((answerIndex) => answerIndex !== optionIndex)
          .map((answerIndex) =>
            String(answerIndex > optionIndex ? answerIndex - 1 : answerIndex),
          );

        return {
          ...question,
          options: question.options.filter((_, index) => index !== optionIndex),
          correct_answer: nextCorrectAnswer,
          correct_answers: nextCorrectAnswers,
        };
      }),
    );
  };

  const toggleMultipleSelectAnswer = (
    id: number,
    optionIndex: number,
    checked: boolean,
  ) => {
    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== id) return question;
        const answers = new Set(question.correct_answers);
        const answer = String(optionIndex);
        if (checked) answers.add(answer);
        else answers.delete(answer);
        return { ...question, correct_answers: Array.from(answers) };
      }),
    );
  };

  const validateArena = () => {
    if (arenaName.trim().length < 3) {
      toast.error("Arena title must be at least 3 characters.");
      return false;
    }
    if (!category) {
      toast.error("Please select a category.");
      return false;
    }
    if (questions.length === 0) {
      toast.error("Add at least one question.");
      return false;
    }

    for (const [index, question] of questions.entries()) {
      const questionNumber = index + 1;
      if (question.prompt_text.trim().length < 5) {
        toast.error(
          `Question ${questionNumber} must be at least 5 characters.`,
        );
        return false;
      }

      const timeLimit = Number(question.time_limit);
      if (!Number.isInteger(timeLimit) || timeLimit < 5 || timeLimit > 300) {
        toast.error(
          `Question ${questionNumber} time limit must be 5–300 seconds.`,
        );
        return false;
      }

      const pointValue = Number(question.point_value);
      if (!Number.isInteger(pointValue) || pointValue < 1) {
        toast.error(`Question ${questionNumber} must award at least 1 point.`);
        return false;
      }

      if (hasOptions(question.type)) {
        if (
          question.options.length < 2 ||
          question.options.some((option) => !option.trim())
        ) {
          toast.error(
            `Question ${questionNumber} needs at least 2 non-empty options.`,
          );
          return false;
        }
        if (
          (question.type === "multiple_choice" ||
            question.type === "true_false") &&
          (question.correct_answer === "" ||
            Number(question.correct_answer) >= question.options.length)
        ) {
          toast.error(
            `Select the correct answer for question ${questionNumber}.`,
          );
          return false;
        }
        if (
          question.type === "multiple_select" &&
          question.correct_answers.length === 0
        ) {
          toast.error(
            `Select at least one correct option for question ${questionNumber}.`,
          );
          return false;
        }
      } else if (!question.correct_answer.trim()) {
        toast.error(`Enter the correct answer for question ${questionNumber}.`);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!validateArena()) return;

    const formattedQuestions: ArenaCreateQuestion[] = questions.map(
      (question) => {
        const options = hasOptions(question.type) ? question.options : [];
        return {
          prompt_text: question.prompt_text.trim(),
          time_limit_seconds: Number(question.time_limit),
          point_value: Number(question.point_value),
          type: question.type,
          options: options.map((option) => option.trim()),
          correct_option_index:
            question.type === "multiple_choice" ||
            question.type === "true_false"
              ? Number(question.correct_answer)
              : null,
          correct_answers:
            question.type === "multiple_select"
              ? question.correct_answers.map(Number)
              : [],
          correct_answer_string:
            question.type === "numeric" || question.type === "short_answer"
              ? question.correct_answer.trim()
              : "",
          is_ai_generated: question.is_ai_generated,
        };
      },
    );

    setSaving(true);
    try {
      const arena = await hostApi.createArena({
        arena_name: arenaName.trim(),
        category,
        is_public: isPublic,
        questions: formattedQuestions,
      });
      toast.success("Arena created successfully.");
      router.push(
        `/host/arenas/manage?arenaId=${encodeURIComponent(arena.id)}`,
      );
    } catch (createError: unknown) {
      const message = getErrorMessage(createError, "Failed to create arena.");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateQuestions = async () => {
    if (!aiSubject.trim()) {
      toast.error("Enter a subject for question generation.");
      return;
    }

    const count = Number(aiQuestionCount);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      toast.error("Choose between 1 and 20 questions.");
      return;
    }

    setIsGenerating(true);
    try {
      const generated = await hostApi.generateArenaQuestions({
        subject: aiSubject.trim(),
        num_questions: count,
        difficulty: aiDifficulty,
        language: aiLanguage,
      });
      if (generated.length === 0) {
        toast.error("No questions were generated.");
        return;
      }

      const generatedQuestions = generated.map((question) =>
        toQuestionForm(question, nextQuestionId.current++),
      );
      setQuestions((current) => [
        ...generatedQuestions,
        ...current.filter(
          (question) =>
            question.prompt_text.trim() ||
            question.options.some((option) => option.trim()),
        ),
      ]);
      setArenaName(aiSubject.trim());
      setShowAiGenerator(false);
      toast.success(
        `Added ${generatedQuestions.length} questions below. Review and edit them before creating the arena.`,
      );
      window.requestAnimationFrame(() => {
        const questionsSection = questionsSectionRef.current;
        if (!questionsSection) return;
        questionsSection.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
          block: "start",
        });
        questionsSection.focus({ preventScroll: true });
      });
    } catch (generationError: unknown) {
      toast.error(
        getErrorMessage(generationError, "Failed to generate questions."),
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewUpload = async () => {
    if (!questionFile) {
      toast.error("Choose a question file to preview.");
      return;
    }
    if (questionFile.size > 10 * 1024 * 1024) {
      toast.error("File is too large. Maximum size is 10 MB.");
      return;
    }

    setIsPreviewingUpload(true);
    setUploadPreview(null);
    try {
      const formData = new FormData();
      formData.append("file", questionFile);
      formData.append("use_ai", String(useAiParse));
      formData.append("preview", "true");
      const preview = await hostApi.previewArenaQuestions(formData);
      setUploadPreview(preview);
      if (preview.errors.length === 0) {
        toast.success(`Previewed ${preview.parsed_count} questions.`);
      } else {
        toast(`Previewed ${preview.parsed_count} questions with errors.`, {
          icon: "⚠️",
        });
      }
    } catch (uploadError: unknown) {
      toast.error(getErrorMessage(uploadError, "Could not preview this file."));
    } finally {
      setIsPreviewingUpload(false);
    }
  };

  return (
    <main id="setup-arena" className="host-page host-page--narrow">
      <header className="host-page__header mobile-setup__header">
        <div>
          <span className="host-eyebrow">New session</span>
          <h1>Setup arena</h1>
          <p>Create an arena, add questions, or generate them with AI.</p>
        </div>
        <div className="mobile-setup__toolbar">
          <button
            type="button"
            className="mobile-setup__secondary-button"
            onClick={() => setShowUploadPreview((current) => !current)}
            aria-expanded={showUploadPreview}
          >
            <Upload aria-hidden="true" />
            Upload questions
          </button>
          <button
            type="button"
            className="mobile-setup__secondary-button"
            onClick={() => setShowAiGenerator((current) => !current)}
            aria-expanded={showAiGenerator}
          >
            <Sparkles aria-hidden="true" />
            Generate with AI
          </button>
        </div>
      </header>

      {showAiGenerator && (
        <section
          className="mobile-setup__panel"
          aria-label="Generate questions with AI"
        >
          <div className="mobile-setup__panel-heading">
            <div>
              <span>AI question generation</span>
              <h2>Build a question set</h2>
            </div>
            <button
              type="button"
              className="mobile-setup__icon-button"
              onClick={() => setShowAiGenerator(false)}
              aria-label="Close AI question generator"
            >
              <X />
            </button>
          </div>
          <ArenaInput
            label="Subject"
            name="ai_subject"
            placeholder="e.g. Product knowledge"
            value={aiSubject}
            onChange={(event) => setAiSubject(event.target.value)}
          />
          <div className="mobile-setup__fields">
            <ArenaInput
              label="Questions"
              name="ai_question_count"
              type="number"
              min={1}
              max={20}
              value={aiQuestionCount}
              onChange={(event) => setAiQuestionCount(event.target.value)}
            />
            <ArenaSelect
              label="Difficulty"
              name="ai_difficulty"
              value={aiDifficulty}
              onChange={setAiDifficulty}
              options={[
                { value: "easy", label: "Easy" },
                { value: "medium", label: "Medium" },
                { value: "hard", label: "Hard" },
              ]}
            />
            <ArenaSelect
              label="Language"
              name="ai_language"
              value={aiLanguage}
              onChange={setAiLanguage}
              options={languageOptions}
            />
          </div>
          <button
            type="button"
            className="host-primary-button"
            onClick={handleGenerateQuestions}
            disabled={isGenerating}
          >
            <Sparkles />
            {isGenerating ? "Generating..." : "Generate questions"}
          </button>
        </section>
      )}

      {showUploadPreview && (
        <section
          className="mobile-setup__panel"
          aria-label="Preview uploaded questions"
        >
          <div className="mobile-setup__panel-heading">
            <div>
              <span>Question import</span>
              <h2>Upload questions</h2>
            </div>
            <button
              type="button"
              className="mobile-setup__icon-button"
              onClick={() => setShowUploadPreview(false)}
              aria-label="Close question upload"
            >
              <X />
            </button>
          </div>
          <label className="mobile-setup__file-field">
            <span>Question file (CSV, JSON, XLSX, PDF or DOCX)</span>
            <input
              type="file"
              accept=".csv,.json,.xlsx,.xls,.pdf,.docx,text/csv"
              onChange={(event) => {
                const file = event.target.files?.[0] || null;
                setQuestionFile(file);
                setUploadPreview(null);
              }}
            />
          </label>
          {questionFile && (
            <p className="host-form__hint">
              Selected: {questionFile.name} (
              {Math.ceil(questionFile.size / 1024)} KB)
            </p>
          )}
          <ArenaInputCheck
            id="setup-use-ai-parse"
            label="Use AI parsing"
            description="May consume organization AI tokens; required for PDF and DOCX files."
            checked={useAiParse}
            onChange={setUseAiParse}
          />
          <button
            type="button"
            className="host-primary-button"
            onClick={handlePreviewUpload}
            disabled={isPreviewingUpload}
          >
            <Upload />
            {isPreviewingUpload ? "Previewing..." : "Preview file"}
          </button>

          {uploadPreview && (
            <div className="mobile-setup__preview">
              <p>
                Parsed {uploadPreview.parsed_count} questions ·{" "}
                {uploadPreview.errors.length} errors
              </p>
              {uploadPreview.token_info && (
                <p className="host-form__hint">
                  Estimated AI tokens: {uploadPreview.token_info.token_estimate}
                  {uploadPreview.token_info.can_use === false &&
                    ` — ${uploadPreview.token_info.message || "Insufficient tokens"}`}
                </p>
              )}
              {uploadPreview.errors.length > 0 && (
                <ul className="mobile-setup__error-list">
                  {uploadPreview.errors.slice(0, 5).map((item, index) => (
                    <li key={`${index}-${item}`}>{item}</li>
                  ))}
                </ul>
              )}
              {uploadPreview.sample && uploadPreview.sample.length > 0 && (
                <div className="mobile-setup__preview-table">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Question</th>
                        <th>Options</th>
                        <th>Correct</th>
                      </tr>
                    </thead>
                    <tbody>
                      {uploadPreview.sample.map((sample, index) => (
                        <tr key={`${sample.prompt_text}-${index}`}>
                          <td>{index + 1}</td>
                          <td title={sample.prompt_text}>
                            {sample.prompt_text}
                          </td>
                          <td title={sample.options?.join(", ")}>
                            {sample.options?.join(", ") || "—"}
                          </td>
                          <td>
                            {sample.correct_option_index == null
                              ? (sample.correct_answer ?? "—")
                              : `Option ${sample.correct_option_index + 1}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="host-form__hint">
                Setup preview is read-only. Save the arena first to import
                questions, matching the existing setup workflow.
              </p>
            </div>
          )}
        </section>
      )}

      <form className="mobile-setup__form" onSubmit={handleSubmit}>
        {error && (
          <p className="host-form__error" role="alert">
            {error}
          </p>
        )}
        <section className="mobile-setup__arena-settings">
          <ArenaInput
            label="Arena title"
            name="arena_name"
            placeholder="e.g. Friday Quiz Night"
            value={arenaName}
            onChange={(event) => setArenaName(event.target.value)}
            required
          />
          <ArenaSelect
            label="Category"
            name="arena_category"
            options={categories.map((item) => ({
              value: item.slug,
              label: item.name,
            }))}
            value={category}
            onChange={setCategory}
            placeholder={
              categoriesLoading ? "Loading categories..." : "Select a category"
            }
          />
          <ArenaInputCheck
            id="setup-arena-public"
            label="Make arena public"
            description="Public arenas can be accessed by anyone."
            checked={isPublic}
            onChange={setIsPublic}
          />
        </section>

        <section
          ref={questionsSectionRef}
          className="mobile-setup__questions"
          tabIndex={-1}
          aria-label="Build your quiz questions"
        >
          <div className="mobile-setup__section-heading">
            <div>
              <span>
                {questions.length} question{questions.length === 1 ? "" : "s"}
              </span>
              <h2>Build your quiz</h2>
            </div>
            <button
              type="button"
              className="mobile-setup__secondary-button"
              onClick={() =>
                setQuestions((current) => [
                  createQuestion(nextQuestionId.current++),
                  ...current,
                ])
              }
            >
              <Plus aria-hidden="true" />
              Add question
            </button>
          </div>

          {questions.map((question, questionIndex) => (
            <section
              key={question.id}
              className="mobile-setup__question"
              aria-label={`Question ${questionIndex + 1}`}
            >
              <div className="mobile-setup__question-heading">
                <strong>Question {questionIndex + 1}</strong>
                {question.is_ai_generated && (
                  <span className="mobile-setup__ai-badge">
                    <Sparkles aria-hidden="true" />
                    AI generated
                  </span>
                )}
                <button
                  type="button"
                  className="mobile-setup__icon-button mobile-setup__icon-button--danger"
                  onClick={() =>
                    setQuestions((current) =>
                      current.filter((item) => item.id !== question.id),
                    )
                  }
                  aria-label={`Delete question ${questionIndex + 1}`}
                  title="Delete question"
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>

              <ArenaTextarea
                label="Question"
                name={`question-${question.id}-prompt`}
                placeholder="Ask a clear question"
                rows={3}
                value={question.prompt_text}
                onChange={(event) =>
                  updateQuestionField(
                    question.id,
                    "prompt_text",
                    event.target.value,
                  )
                }
              />

              <div className="mobile-setup__fields">
                <ArenaInput
                  label="Points"
                  name={`question-${question.id}-points`}
                  type="number"
                  min={1}
                  value={question.point_value}
                  onChange={(event) =>
                    updateQuestionField(
                      question.id,
                      "point_value",
                      event.target.value,
                    )
                  }
                />
                <ArenaSelect
                  label="Type"
                  name={`question-${question.id}-type`}
                  value={question.type}
                  onChange={(value) =>
                    updateQuestionType(question.id, value as ArenaQuestionType)
                  }
                  options={questionTypeOptions}
                />
              </div>

              {hasOptions(question.type) && (
                <div className="mobile-setup__option-list">
                  {question.options.map((option, optionIndex) => (
                    <div
                      className="mobile-setup__option-row"
                      key={`${question.id}-option-${optionIndex}`}
                    >
                      <ArenaInput
                        label={`Option ${optionIndex + 1}`}
                        name={`question-${question.id}-option-${optionIndex}`}
                        value={option}
                        onChange={(event) =>
                          updateOption(
                            question.id,
                            optionIndex,
                            event.target.value,
                          )
                        }
                      />
                      {question.type !== "true_false" &&
                        question.options.length > 2 && (
                          <button
                            type="button"
                            className="mobile-setup__icon-button mobile-setup__icon-button--danger"
                            onClick={() =>
                              removeOption(question.id, optionIndex)
                            }
                            aria-label={`Remove option ${optionIndex + 1}`}
                          >
                            <X aria-hidden="true" />
                          </button>
                        )}
                    </div>
                  ))}
                  {question.type !== "true_false" &&
                    question.options.length < 4 && (
                      <button
                        type="button"
                        className="mobile-setup__text-button"
                        onClick={() =>
                          setQuestions((current) =>
                            current.map((item) =>
                              item.id === question.id
                                ? { ...item, options: [...item.options, ""] }
                                : item,
                            ),
                          )
                        }
                      >
                        <Plus aria-hidden="true" /> Add option
                      </button>
                    )}
                </div>
              )}

              {question.type === "multiple_choice" ||
              question.type === "true_false" ? (
                <ArenaSelect
                  label="Correct answer"
                  name={`question-${question.id}-correct`}
                  value={question.correct_answer}
                  onChange={(value) =>
                    updateQuestionField(question.id, "correct_answer", value)
                  }
                  placeholder="Select the correct option"
                  options={question.options.map((_, optionIndex) => ({
                    value: String(optionIndex),
                    label: `Option ${optionIndex + 1}`,
                  }))}
                />
              ) : question.type === "multiple_select" ? (
                <div className="mobile-setup__correct-options">
                  <span className="arena-field__label">Correct answers</span>
                  {question.options.map((option, optionIndex) => (
                    <ArenaInputCheck
                      key={`${question.id}-correct-${optionIndex}`}
                      id={`question-${question.id}-correct-${optionIndex}`}
                      label={option.trim() || `Option ${optionIndex + 1}`}
                      checked={question.correct_answers.includes(
                        String(optionIndex),
                      )}
                      onChange={(checked) =>
                        toggleMultipleSelectAnswer(
                          question.id,
                          optionIndex,
                          checked,
                        )
                      }
                    />
                  ))}
                </div>
              ) : (
                <ArenaInput
                  label={
                    question.type === "numeric"
                      ? "Correct numeric answer"
                      : "Correct short answer"
                  }
                  name={`question-${question.id}-correct-answer`}
                  type={question.type === "numeric" ? "number" : "text"}
                  placeholder={
                    question.type === "numeric"
                      ? "e.g. 42"
                      : "Enter the expected answer"
                  }
                  value={question.correct_answer}
                  onChange={(event) =>
                    updateQuestionField(
                      question.id,
                      "correct_answer",
                      event.target.value,
                    )
                  }
                />
              )}

              <ArenaInput
                label="Time limit (seconds)"
                name={`question-${question.id}-time`}
                type="number"
                min={5}
                max={300}
                value={question.time_limit}
                onChange={(event) =>
                  updateQuestionField(
                    question.id,
                    "time_limit",
                    event.target.value,
                  )
                }
              />
            </section>
          ))}
        </section>

        <button
          className="host-primary-button mobile-setup__submit"
          type="submit"
          disabled={saving}
        >
          <Save aria-hidden="true" />
          {saving ? "Creating arena..." : "Create arena"}
        </button>
      </form>
    </main>
  );
}
