"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ExamType } from "@/types";
import { Button } from "@/components/ui/buttons/Button";

type Question = {
  id: number;
  text: string;
  options: string[];
  correctOption: number;
};

export default function NewExamPage() {
  const router = useRouter();
  const { addExam } = useAuth();

  const [title, setTitle] = useState("");
  const [type, setType] = useState<ExamType>("TEKNIK");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingScore, setPassingScore] = useState(70);

  const [questions, setQuestions] = useState<Question[]>([
    {
      id: 1,
      text: "Örnek Soru: İlişkisel veritabanlarında birincil anahtarın (Primary Key) temel özelliği nedir?",
      options: [
        "Tekil (benzersiz) ve null olamaz",
        "Birden fazla satırda aynı değeri alabilir",
        "Sadece yabancı anahtar referansıyla tanımlanır",
        "İsteğe bağlı olarak boş bırakılabilir",
      ],
      correctOption: 0,
    },
  ]);

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: Date.now(),
        text: "",
        options: ["Seçenek A", "Seçenek B", "Seçenek C", "Seçenek D"],
        correctOption: 0,
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestionText = (index: number, text: string) => {
    const updated = [...questions];
    updated[index].text = text;
    setQuestions(updated);
  };

  const updateOptionText = (qIndex: number, oIndex: number, text: string) => {
    const updated = [...questions];
    updated[qIndex].options[oIndex] = text;
    setQuestions(updated);
  };

  const updateCorrectOption = (qIndex: number, oIndex: number) => {
    const updated = [...questions];
    updated[qIndex].correctOption = oIndex;
    setQuestions(updated);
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
    });

    alert("Sınav başarıyla oluşturuldu!");
    router.push("/exams");
  };

  return (
    <main className="flex-1 p-6 overflow-y-auto">
      <div className="w-full max-w-4xl mx-auto mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-200 rounded text-gray-700 cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-black">Yeni Sınav Oluştur</h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4 bg-gray-50 p-4 rounded border border-gray-200">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1">Sınav Başlığı *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: SQL & Veritabanı Mimarisi Değerlendirme Testi"
                  className="w-full border rounded px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0d428c]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1">Açıklama</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Sınavın amacı ve adaya yönelik yönergeler..."
                  className="w-full border rounded px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0d428c]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1">Sınav Türü *</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ExamType)}
                    className="w-full border rounded px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0d428c]"
                  >
                    <option value="KARAKTER">Karakter Analizi</option>
                    <option value="TEKNIK">Teknik Sınav</option>
                    <option value="INGILIZCE">İngilizce Testi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1">Sınav Süresi (Dakika) *</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full border rounded px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0d428c]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1">Baraj Puanı (%) *</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={passingScore}
                    onChange={(e) => setPassingScore(Number(e.target.value))}
                    className="w-full border rounded px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0d428c]"
                  />
                </div>
              </div>
            </div>

            {/* Sorular Başlığı */}
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-black">Test Soruları ({questions.length})</h2>
                <Button type="button" variant="secondary" size="sm" onClick={addQuestion}>
                  + Soru Ekle
                </Button>
              </div>

              <div className="space-y-6">
                {questions.map((q, qIndex) => (
                  <div
                    key={q.id || qIndex}
                    className="border-2 border-blue-400 rounded-lg bg-white shadow-sm overflow-hidden"
                  >
                    <div className="flex justify-between items-center bg-gray-100 px-4 py-2 font-semibold text-sm">
                      <span>{qIndex + 1}. Soru</span>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestion(qIndex)}
                          className="text-red-500 hover:text-red-700 font-bold text-sm cursor-pointer"
                        >
                          ✕ Soruyu Sil
                        </button>
                      )}
                    </div>

                    <div className="p-4 space-y-3">
                      <input
                        type="text"
                        required
                        value={q.text}
                        onChange={(e) => updateQuestionText(qIndex, e.target.value)}
                        placeholder="Soru metnini yazınız..."
                        className="w-full border rounded p-2 text-sm focus:outline-none focus:border-[#0d428c]"
                      />

                      <div className="space-y-2 mt-2">
                        <span className="text-xs font-semibold text-gray-500">
                          Seçenekler (Doğru seçeneği radyo butondan işaretleyiniz):
                        </span>
                        {q.options.map((opt, oIndex) => (
                          <div key={oIndex} className="flex items-center gap-2 bg-gray-50 rounded p-1.5 border">
                            <input
                              type="radio"
                              name={`correct-option-${qIndex}`}
                              checked={q.correctOption === oIndex}
                              onChange={() => updateCorrectOption(qIndex, oIndex)}
                              className="accent-[#0d428c] cursor-pointer"
                            />
                            <input
                              type="text"
                              required
                              value={opt}
                              onChange={(e) => updateOptionText(qIndex, oIndex, e.target.value)}
                              placeholder={`${oIndex + 1}. Seçenek metni`}
                              className="flex-1 border-none bg-transparent text-sm focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="cancel" size="sm" onClick={() => router.back()}>
                Vazgeç
              </Button>
              <Button type="submit" variant="save" size="sm">
                Sınavı Kaydet
              </Button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
