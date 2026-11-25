"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ExamQuestion, ExamType } from "@/types";

export default function NewExamPage() {
  const router = useRouter();
  const { addExam } = useAuth();

  const [title, setTitle] = useState("");
  const [type, setType] = useState<ExamType>("INGILIZCE");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingScore, setPassingScore] = useState(70);

  const [questions, setQuestions] = useState<ExamQuestion[]>([
    {
      id: "q-1",
      text: "",
      options: ["1. Seçenek", "2. Seçenek"],
      correctOptionIndex: 0,
    },
  ]);

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        text: "",
        options: ["1. Seçenek", "2. Seçenek"],
        correctOptionIndex: 0,
      },
    ]);
  };

  const removeQuestion = (qIdx: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== qIdx));
  };

  const addOption = (qIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, options: [...q.options, `${q.options.length + 1}. Seçenek`] } : q
      )
    );
  };

  const removeOption = (qIdx: number, oIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const nextOptions = q.options.filter((_, idx) => idx !== oIdx);
        return {
          ...q,
          options: nextOptions,
          correctOptionIndex: Math.min(q.correctOptionIndex, nextOptions.length - 1),
        };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Lütfen sınav başlığı giriniz.");
      return;
    }

    addExam({
      title,
      type,
      description,
      durationMinutes: Number(durationMinutes),
      questionCount: questions.length,
      passingScore: Number(passingScore),
      questions,
    });

    router.push("/exams");
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto pt-2 pb-12 space-y-6">
      {/* Üst Geri Oku ve Tür Seçici */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors cursor-pointer"
          aria-label="Geri Dön"
        >
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        <div className="flex items-center gap-3 text-xs">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ExamType)}
            className="border border-gray-300 rounded px-2.5 py-1.5 bg-white text-gray-800 outline-none focus:border-[#254e7a]"
          >
            <option value="INGILIZCE">İngilizce</option>
            <option value="TEKNIK">Teknik</option>
            <option value="KARAKTER">Karakter</option>
          </select>
          <input
            type="number"
            min={5}
            max={180}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            title="Süre (Dakika)"
            className="w-20 border border-gray-300 rounded px-2 py-1.5 bg-white text-gray-800 outline-none"
          />
          <span className="text-gray-500">dk</span>
          <input
            type="number"
            min={0}
            max={100}
            value={passingScore}
            onChange={(e) => setPassingScore(Number(e.target.value))}
            title="Baraj Puanı (%)"
            className="w-16 border border-gray-300 rounded px-2 py-1.5 bg-white text-gray-800 outline-none"
          />
          <span className="text-gray-500">% baraj</span>
        </div>
      </div>

      {/* Başlık ve Sınav Açıklaması Kartı (Mockup: exams_addexam.jpg) */}
      <div className="bg-[#F6F6F6] rounded-md overflow-hidden border border-gray-200/80">
        <div className="p-3 border-b border-gray-200">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık"
            className="w-full text-center text-sm font-bold text-black placeholder-gray-700 bg-transparent outline-none"
          />
        </div>
        <div className="p-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Sınav Açıklaması"
            className="w-full text-xs text-gray-800 placeholder-gray-600 bg-transparent outline-none"
          />
        </div>
      </div>

      {/* Sorular */}
      <div className="space-y-5">
        {questions.map((q, qIdx) => (
          <div key={q.id} className="bg-[#F6F6F6] rounded-sm overflow-hidden border border-gray-200/80">
            <div className="bg-[#E5E5E5] px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <span className="text-xs font-bold text-black">{qIdx + 1}. Soru</span>
                <input
                  type="text"
                  required
                  value={q.text}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === qIdx ? { ...item, text: e.target.value } : item))
                    )
                  }
                  placeholder="Soru metnini yazınız..."
                  className="flex-1 text-xs font-medium text-black bg-transparent outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => removeQuestion(qIdx)}
                className="text-red-600 hover:text-red-800 cursor-pointer p-1"
                title="Soruyu Sil"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div className="divide-y divide-gray-200">
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <input
                      type="radio"
                      name={`correct-option-${qIdx}`}
                      checked={q.correctOptionIndex === oIdx}
                      onChange={() =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === qIdx ? { ...item, correctOptionIndex: oIdx } : item
                          )
                        )
                      }
                      className="w-4 h-4 accent-[#254e7a] cursor-pointer"
                    />
                    <input
                      type="text"
                      required
                      value={opt}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === qIdx
                              ? {
                                  ...item,
                                  options: item.options.map((o, idx) =>
                                    idx === oIdx ? e.target.value : o
                                  ),
                                }
                              : item
                          )
                        )
                      }
                      className="flex-1 text-xs font-semibold text-gray-900 bg-transparent outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeOption(qIdx, oIdx)}
                    className="text-black hover:text-red-600 font-bold text-sm px-1 cursor-pointer"
                    title="Seçeneği Sil"
                  >
                    ✕
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => addOption(qIdx)}
                className="w-full px-4 py-2.5 text-left text-xs font-semibold text-black hover:bg-gray-200/60 flex items-center gap-3 cursor-pointer"
              >
                <span className="text-base leading-none">+</span>
                <span>Seçenek ekle</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Soru Ekle */}
      <div>
        <button
          type="button"
          onClick={addQuestion}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#EBEBEB] hover:bg-gray-200 text-xs font-bold text-black transition-colors cursor-pointer"
        >
          <span className="text-base leading-none">+</span>
          <span>Soru Ekle</span>
        </button>
      </div>

      {/* Alt Sil / Kaydet Butonları */}
      <div className="flex justify-end gap-3 pt-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-7 py-2 rounded bg-[#B30000] hover:bg-[#910000] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          Sil
        </button>
        <button
          type="submit"
          className="px-7 py-2 rounded bg-[#6A9970] hover:bg-[#56825B] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          Kaydet
        </button>
      </div>
    </form>
  );
}
