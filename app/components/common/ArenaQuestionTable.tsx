"use client";

import { Clock3, ListChecks, Star } from "lucide-react";
import { ArenaInput } from "./ArenaInput";
import { ArenaSelect } from "./ArenaSelect";
import { ArenaTextarea } from "./ArenaTextarea";

export type EditableArenaQuestion = {
  id?: number;
  prompt_text: string;
  time_limit_seconds: number;
  point_value: number;
  type: string;
  options: string[];
  correct_option_index: number | null;
  correct_answers: number[];
  correct_answer_string: string | null;
  explanation?: string | null;
  skill_tags?: string[];
  status?: string;
  is_ai_generated?: boolean;
  ai_tokens_cost?: number;
};

export function ArenaQuestionTable({
  questions,
  onChange,
  editable = false,
  selectedIndex,
  onSelect,
}: {
  questions: EditableArenaQuestion[];
  onChange?: (questions: EditableArenaQuestion[]) => void;
  editable?: boolean;
  selectedIndex?: number;
  onSelect?: (index: number) => void;
}) {
  const updateQuestion = (
    index: number,
    patch: Partial<EditableArenaQuestion>,
  ) => {
    if (!onChange) return;
    onChange(
      questions.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question,
      ),
    );
  };

  const updateOptions = (index: number, value: string) => {
    updateQuestion(index, {
      options: value
        .split(",")
        .map((option) => option.trim())
        .filter(Boolean),
    });
  };

  return (
    <div className="arena-question-table">
      {questions.map((question, index) => (
        <article
          className={`arena-question-row${selectedIndex === index ? " arena-question-row--selected" : ""}${onSelect ? " arena-question-row--selectable" : ""}`}
          key={question.id || index}
          role={onSelect ? "button" : undefined}
          tabIndex={onSelect ? 0 : undefined}
          onClick={() => onSelect?.(index)}
          onKeyDown={(event) => {
            if (onSelect && (event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              onSelect(index);
            }
          }}
        >
          <div className="arena-question-row__number">
            {String(index + 1).padStart(2, "0")}
          </div>
          <div className="arena-question-row__main">
            {editable ? (
              <>
                <ArenaTextarea
                  label="Question"
                  name={`question_prompt_${question.id || index}`}
                  value={question.prompt_text}
                  rows={2}
                  onChange={(event) =>
                    updateQuestion(index, { prompt_text: event.target.value })
                  }
                />
                <div className="arena-question-row__fields">
                  <ArenaSelect
                    label="Type"
                    name={`question_type_${question.id || index}`}
                    value={question.type}
                    onChange={(value) => updateQuestion(index, { type: value })}
                    options={[
                      { value: "multiple_choice", label: "Multiple choice" },
                      { value: "multiple_select", label: "Multiple select" },
                      { value: "true_false", label: "True / false" },
                      { value: "short_answer", label: "Short answer" },
                      { value: "numeric", label: "Numeric" },
                    ]}
                  />
                  <ArenaInput
                    label="Seconds"
                    name={`question_seconds_${question.id || index}`}
                    type="number"
                    min={5}
                    max={300}
                    value={question.time_limit_seconds}
                    onChange={(event) =>
                      updateQuestion(index, {
                        time_limit_seconds: Number(event.target.value),
                      })
                    }
                  />
                  <ArenaInput
                    label="Points"
                    name={`question_points_${question.id || index}`}
                    type="number"
                    min={0}
                    value={question.point_value}
                    onChange={(event) =>
                      updateQuestion(index, {
                        point_value: Number(event.target.value),
                      })
                    }
                  />
                </div>
                {["multiple_choice", "multiple_select", "true_false"].includes(question.type) && (
                  <>
                    <ArenaInput
                      label="Answer options"
                      name={`question_options_${question.id || index}`}
                      value={question.options.join(", ")}
                      onChange={(event) => updateOptions(index, event.target.value)}
                      placeholder="London, Paris, Rome"
                    />
                    {question.type === "multiple_choice" && question.options.length > 0 && (
                      <ArenaSelect
                        label="Correct option"
                        name={`question_correct_${question.id || index}`}
                        value={
                          question.correct_option_index === null
                            ? ""
                            : String(question.correct_option_index)
                        }
                        onChange={(value) =>
                          updateQuestion(index, {
                            correct_option_index:
                              value === "" ? null : Number(value),
                          })
                        }
                        placeholder="Choose the correct answer"
                        options={[
                          { value: "", label: "Not set" },
                          ...question.options.map((option, optionIndex) => ({
                            value: String(optionIndex),
                            label: `${optionIndex + 1}. ${option}`,
                          })),
                        ]}
                      />
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                <strong>{question.prompt_text}</strong>
                <div className="arena-question-row__meta">
                  <span>
                    <ListChecks size={12} aria-hidden="true" />
                    {question.type.replaceAll("_", " ")}
                  </span>
                  <span>
                    <Clock3 size={12} aria-hidden="true" />
                    {question.time_limit_seconds}s
                  </span>
                  <span>
                    <Star size={12} aria-hidden="true" />
                    {question.point_value} pts
                  </span>
                </div>
              </>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
