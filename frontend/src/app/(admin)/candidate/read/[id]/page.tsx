"use client";

import React, { useState, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";
import { StatusBadge } from "@/components/common/Badge";
import Tabs, { Panel } from "@/components/tabs/Tab";
import { ApplicantStatus } from "@/types";

function CandidateDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const {
    applicants,
    updateApplicantStatus,
    addPreInterviewNotes,
    addEvaluation,
    criteria,
    currentUser,
    examAssignments,
    interviews,
  } = useAuth();

  const applicant = applicants.find((a) => a.id === resolvedParams.id);

  const [preNotesInput, setPreNotesInput] = useState(applicant?.preInterviewNotes || "");
  const [selectedCriteria, setSelectedCriteria] = useState(criteria[0]?.title || "Teknik Yeterlilik");
  const [scoreInput, setScoreInput] = useState(85);
  const [commentInput, setCommentInput] = useState("");

  if (!applicant) {
    return (
      <div className="p-8 text-center bg-white rounded shadow max-w-xl mx-auto">
        <h2 className="text-lg font-bold text-black mb-2">Aday bulunamadı</h2>
        <Button variant="secondary" size="sm" onClick={() => router.push("/candidate")}>
          ← Aday Listesine Dön
        </Button>
      </div>
    );
  }

  const handleStatusChange = (status: ApplicantStatus) => {
    updateApplicantStatus(applicant.id, status);
  };

  const handleSaveNotes = () => {
    addPreInterviewNotes(applicant.id, preNotesInput);
    alert("Ön görüşme notları güncellendi.");
  };

  const handleAddEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;

    addEvaluation(applicant.id, {
      criteriaTitle: selectedCriteria,
      score: Number(scoreInput),
      maxScore: 100,
      comment: commentInput,
    });
    setCommentInput("");
    alert("Değerlendirme kaydedildi.");
  };

  const candidateExams = examAssignments.filter((ea) => ea.applicantId === applicant.id);
  const candidateMeetings = interviews.filter((i) => i.applicantId === applicant.id);

  return (
    <main className="flex-1 flex flex-col pt-4">
      {/* Geri Butonu ve Başlık */}
      <div className="w-full max-w-6xl mx-auto px-4 mb-4">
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
          <h1 className="text-2xl font-bold tracking-tight text-black">Aday Detayları</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto w-full px-4 flex flex-col gap-4">
        {/* Candidate Summary Card */}
        <div className="p-6 bg-white rounded shadow flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-gray-200">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold text-black">
                {applicant.firstName} {applicant.lastName}
              </span>
              <StatusBadge status={applicant.status} />
            </div>
            <p className="text-sm font-medium text-[#0d428c] mt-1">{applicant.appliedPosition}</p>
            <p className="text-xs text-gray-500 mt-1">Kayıt ID: {applicant.id}</p>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <Button
              variant={applicant.status === "KABUL_EDILDI" ? "save" : "primary"}
              size="sm"
              onClick={() => handleStatusChange("KABUL_EDILDI")}
            >
              ✓ Kabul Et
            </Button>
            <Button
              variant={applicant.status === "REDDEDILDI" ? "danger" : "secondary"}
              size="sm"
              onClick={() => handleStatusChange("REDDEDILDI")}
            >
              ✕ Reddet
            </Button>
            <Button
              variant="details"
              size="sm"
              onClick={() => handleStatusChange("MULAKAT_ASAMASINDA")}
            >
              Mülakat Aşaması
            </Button>
          </div>
        </div>

        {/* Tabs Section */}
        <div className="w-full pb-12">
          <Tabs
            initialKey="general"
            tabs={[
              {
                key: "general",
                label: "Genel Bilgiler",
                content: (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white p-4 rounded shadow-sm border border-gray-200">
                        <h3 className="text-sm font-bold text-black uppercase mb-3">İletişim & Başvuru</h3>
                        <div className="space-y-2 text-sm text-gray-700">
                          <div><span className="font-semibold text-gray-900">E-posta:</span> {applicant.email}</div>
                          <div><span className="font-semibold text-gray-900">Telefon:</span> {applicant.phone}</div>
                          <div><span className="font-semibold text-gray-900">Adres:</span> {applicant.address}</div>
                          <div><span className="font-semibold text-gray-900">Başvurulan Pozisyon:</span> {applicant.appliedPosition}</div>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded shadow-sm border border-gray-200">
                        <h3 className="text-sm font-bold text-black uppercase mb-3">Durum & Değerlendirme</h3>
                        <div className="space-y-2 text-sm text-gray-700">
                          <div>
                            <span className="font-semibold text-gray-900">Genel Puan:</span>{" "}
                            {applicant.overallScore ? `${applicant.overallScore} / 100` : "Puanlanmadı"}
                          </div>
                          <div>
                            <span className="font-semibold text-gray-900">KVKK Onayı:</span>{" "}
                            {applicant.kvkkApproved ? (
                              <span className="text-green-600 font-semibold">✓ Onaylandı</span>
                            ) : (
                              <span className="text-amber-600 font-semibold">Bekliyor</span>
                            )}
                          </div>
                          <div>
                            <span className="font-semibold text-gray-900">Başvuru Durumu:</span>{" "}
                            <StatusBadge status={applicant.status} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded shadow-sm border border-gray-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-black uppercase">Ön Görüşme Notları (Admin)</h3>
                        <Button variant="save" size="sm" onClick={handleSaveNotes}>
                          Notu Kaydet
                        </Button>
                      </div>
                      <textarea
                        rows={3}
                        value={preNotesInput}
                        onChange={(e) => setPreNotesInput(e.target.value)}
                        placeholder="İlk görüşme notları, aday izlenimleri..."
                        className="w-full p-3 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c] bg-gray-50"
                      />
                    </div>
                  </div>
                ),
              },
              {
                key: "exams",
                label: "Sınavlar",
                content: (
                  <div className="bg-white p-4 rounded shadow-sm border border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-black uppercase">Atanmış Sınavlar</h3>
                      <Button variant="primary" size="sm" onClick={() => router.push("/exams")}>
                        Sınav Yönetimine Git
                      </Button>
                    </div>
                    {candidateExams.length > 0 ? (
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-100 text-xs font-semibold text-gray-600 border-b">
                          <tr>
                            <th className="p-3">Sınav Adı</th>
                            <th className="p-3">Tür</th>
                            <th className="p-3">Durum</th>
                            <th className="p-3">Puan</th>
                            <th className="p-3">Tarih</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {candidateExams.map((ex) => (
                            <tr key={ex.id}>
                              <td className="p-3 font-semibold">{ex.examTitle}</td>
                              <td className="p-3">{ex.examType}</td>
                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 text-xs rounded font-medium ${
                                    ex.status === "TAMAMLANDI"
                                      ? "bg-green-100 text-green-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {ex.status}
                                </span>
                              </td>
                              <td className="p-3 font-bold">{ex.score !== undefined ? `${ex.score}/100` : "-"}</td>
                              <td className="p-3 text-gray-500">{ex.assignedAt}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-sm text-gray-500 italic">Adaya henüz sınav atanmamış.</p>
                    )}
                  </div>
                ),
              },
              {
                key: "evaluations",
                label: "Değerlendirmeler",
                content: (
                  <div className="space-y-6">
                    <div className="bg-white p-4 rounded shadow-sm border border-gray-200 space-y-3">
                      <h3 className="text-sm font-bold text-black uppercase">
                        Değerlendirmeler ({applicant.evaluations.length})
                      </h3>
                      {applicant.evaluations.length > 0 ? (
                        <div className="space-y-3">
                          {applicant.evaluations.map((ev) => (
                            <div key={ev.id} className="p-4 bg-gray-50 rounded border border-gray-200">
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-sm text-black">{ev.criteriaTitle}</span>
                                <span className="font-bold text-xs bg-white text-[#0d428c] px-2.5 py-1 rounded border border-gray-300">
                                  {ev.score} / {ev.maxScore} Puan
                                </span>
                              </div>
                              <p className="text-xs text-gray-700">{ev.comment}</p>
                              <div className="text-[11px] text-gray-400 mt-2 flex justify-between">
                                <span>Değerlendiren: <b>{ev.evaluatedBy}</b> ({ev.evaluatorRole})</span>
                                <span>{ev.createdAt}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 italic">Henüz değerlendirme yapılmamış.</p>
                      )}
                    </div>

                    <form
                      onSubmit={handleAddEvaluation}
                      className="bg-white p-4 rounded shadow-sm border border-gray-200 space-y-4"
                    >
                      <h4 className="text-sm font-bold text-black uppercase">
                        Yeni Değerlendirme & Puan Ekle ({currentUser.name})
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Kriter</label>
                          <select
                            value={selectedCriteria}
                            onChange={(e) => setSelectedCriteria(e.target.value)}
                            className="w-full border rounded p-2 text-sm bg-white"
                          >
                            {criteria.map((c) => (
                              <option key={c.id} value={c.title}>
                                {c.title} (Max: {c.maxScore}p)
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Puan (0-100): <b>{scoreInput}</b>
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={scoreInput}
                            onChange={(e) => setScoreInput(Number(e.target.value))}
                            className="w-full accent-[#0d428c] mt-2"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Yorum</label>
                        <textarea
                          rows={2}
                          required
                          value={commentInput}
                          onChange={(e) => setCommentInput(e.target.value)}
                          placeholder="Aday hakkında değerlendirme notu..."
                          className="w-full border rounded p-2 text-sm focus:outline-none focus:border-[#0d428c]"
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button type="submit" variant="save" size="sm">
                          Değerlendirmeyi Kaydet
                        </Button>
                      </div>
                    </form>
                  </div>
                ),
              },
              {
                key: "meetings",
                label: "Toplantılar",
                content: (
                  <div className="bg-white p-4 rounded shadow-sm border border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-black uppercase">Aday Toplantıları</h3>
                      <Button variant="primary" size="sm" onClick={() => router.push("/meetings")}>
                        Toplantı Yönetimine Git
                      </Button>
                    </div>
                    {candidateMeetings.length > 0 ? (
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-100 text-xs font-semibold text-gray-600 border-b">
                          <tr>
                            <th className="p-3">Başlık</th>
                            <th className="p-3">Mülakatçı</th>
                            <th className="p-3">Tarih / Saat</th>
                            <th className="p-3">Durum</th>
                            <th className="p-3">Toplantı Linki</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {candidateMeetings.map((m) => (
                            <tr key={m.id}>
                              <td className="p-3 font-semibold">{m.notes || "Teknik Görüşme"}</td>
                              <td className="p-3">{m.interviewerName}</td>
                              <td className="p-3">{m.scheduledDate} • {m.scheduledTime}</td>
                              <td className="p-3">
                                <span className="px-2 py-0.5 text-xs rounded bg-blue-100 text-blue-800">
                                  {m.status}
                                </span>
                              </td>
                              <td className="p-3">
                                <a
                                  href={m.meetingLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#0d428c] hover:underline font-medium text-xs"
                                >
                                  Görüşmeye Katıl ↗
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-sm text-gray-500 italic">Planlanmış toplantı bulunmuyor.</p>
                    )}
                  </div>
                ),
              },
              {
                key: "comments",
                label: "Yorumlar",
                content: (
                  <div className="bg-white p-4 rounded shadow-sm border border-gray-200 space-y-3">
                    <h3 className="text-sm font-bold text-black uppercase">Tüm Yorum Geçmişi</h3>
                    {applicant.evaluations.length > 0 ? (
                      <div className="divide-y divide-gray-200">
                        {applicant.evaluations.map((ev) => (
                          <div key={ev.id} className="py-3">
                            <div className="flex justify-between text-xs text-gray-500 mb-1">
                              <span><b>{ev.evaluatedBy}</b> ({ev.evaluatorRole})</span>
                              <span>{ev.createdAt}</span>
                            </div>
                            <p className="text-sm text-gray-800">{ev.comment}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 italic">Yorum bulunmuyor.</p>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </main>
  );
}

export default function CandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <CandidateDetailContent params={params} />
    </Suspense>
  );
}
