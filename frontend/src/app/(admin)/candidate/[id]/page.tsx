"use client";

import React, { useState, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";
import { StatusBadge } from "@/components/common/Badge";
import { ApplicantStatus } from "@/types";

type TabKey = "general" | "exams" | "evaluations" | "meetings" | "comments";

function CandidateDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const {
    applicants,
    updateApplicant,
    deleteApplicant,
    updateApplicantStatus,
    addPreInterviewNotes,
    addEvaluation,
    criteria,
    currentUser,
    currentRole,
    examAssignments,
    interviews,
  } = useAuth();

  const listPath = currentRole === "TEKNIK_SORUMLU" ? "/tech-candidate" : "/candidate";
  const applicant = applicants.find((a) => a.id === resolvedParams.id);

  const [activeTab, setActiveTab] = useState<TabKey>("general");
  const [isEditing, setIsEditing] = useState(false);

  const [firstName, setFirstName] = useState(applicant?.firstName || "");
  const [lastName, setLastName] = useState(applicant?.lastName || "");
  const [email, setEmail] = useState(applicant?.email || "");
  const [phone, setPhone] = useState(applicant?.phone || "");
  const [address, setAddress] = useState(applicant?.address || "");
  const [notes, setNotes] = useState(applicant?.preInterviewNotes || "");

  const [selectedCriteria, setSelectedCriteria] = useState(criteria[0]?.title || "Teknik Yeterlilik");
  const [scoreInput, setScoreInput] = useState(85);
  const [commentInput, setCommentInput] = useState("");

  if (!applicant) {
    return (
      <div className="p-8 text-center bg-surface-panel rounded-xl max-w-xl mx-auto mt-8 space-y-4">
        <h2 className="text-lg font-bold text-black">Aday bulunamadı</h2>
        <Button variant="primary" size="sm" onClick={() => router.push(listPath)}>
          ← Aday Listesine Dön
        </Button>
      </div>
    );
  }

  const candidateExams = examAssignments.filter((ea) => ea.applicantId === applicant.id);
  const candidateMeetings = interviews.filter((i) => i.applicantId === applicant.id);

  const handleSaveProfile = () => {
    updateApplicant(applicant.id, {
      firstName,
      lastName,
      email,
      phone,
      address,
      preInterviewNotes: notes,
    });
    addPreInterviewNotes(applicant.id, notes);
    setIsEditing(false);
    alert("Aday bilgileri güncellendi.");
  };

  const handleDelete = () => {
    if (confirm(`${applicant.firstName} ${applicant.lastName} adlı adayı silmek istediğinize emin misiniz?`)) {
      deleteApplicant(applicant.id);
      router.push(listPath);
    }
  };

  const handleStatusChange = (status: ApplicantStatus) => {
    updateApplicantStatus(applicant.id, status);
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

  const tabs: { key: TabKey; label: string }[] = [
    { key: "general", label: "Genel Bilgiler" },
    { key: "exams", label: "Sınavlar" },
    { key: "evaluations", label: "Değerlendirmeler" },
    { key: "meetings", label: "Toplantılar" },
    { key: "comments", label: "Yorumlar" },
  ];

  return (
    <div className="max-w-5xl mx-auto pt-2 pb-10 space-y-5">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(listPath)}
            className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-black">Aday Detayları</h1>
          <StatusBadge status={applicant.status} />
        </div>

        {currentRole === "ADMIN" && (
          <div className="flex items-center gap-2">
            <Button variant="add" size="sm" onClick={() => handleStatusChange("KABUL_EDILDI")}>
              ✓ Kabul Et
            </Button>
            <Button variant="danger" size="sm" onClick={() => handleStatusChange("REDDEDILDI")}>
              ✕ Reddet
            </Button>
          </div>
        )}
      </div>

      {/* Klasör Tipi Sekmeler */}
      <div>
        <div className="flex flex-wrap gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-2.5 text-xs font-bold rounded-t-lg transition-colors cursor-pointer ${
                  active
                    ? "bg-surface-panel text-black border-b-2 border-ui-primary"
                    : "bg-[#DCDCDC] text-gray-700 hover:bg-[#E5E5E5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sekme İçerik Paneli */}
        <div className="bg-surface-panel rounded-b-xl rounded-tr-xl p-6 min-h-[380px]">
          {activeTab === "general" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-black">Genel Bilgiler</h2>
                {currentRole === "ADMIN" && (
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <Button variant="save" size="sm" onClick={handleSaveProfile}>
                          Kaydet
                        </Button>
                        <Button variant="cancel" size="sm" onClick={() => setIsEditing(false)}>
                          İptal
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          <span>Düzenle</span>
                        </Button>
                        <Button variant="danger" size="sm" onClick={handleDelete}>
                          Sil
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Fotoğraf + 2 Kolon Form */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-6 items-start">
                <div className="w-[140px] h-[165px] bg-ui-cancel rounded flex flex-col items-center justify-center text-black font-bold text-sm select-none mx-auto md:mx-0">
                  <div className="w-16 h-16 rounded-full bg-ui-primary text-white flex items-center justify-center text-2xl font-bold mb-2">
                    {applicant.firstName.charAt(0)}
                    {applicant.lastName.charAt(0)}
                  </div>
                  <span className="text-xs text-gray-700 font-semibold">Fotoğraf</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">İsim</label>
                    <input
                      type="text"
                      readOnly={!isEditing}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Soyisim</label>
                    <input
                      type="text"
                      readOnly={!isEditing}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">E-posta</label>
                    <input
                      type="email"
                      readOnly={!isEditing}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Telefon</label>
                    <input
                      type="text"
                      readOnly={!isEditing}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-start gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0 pt-2">Adres</label>
                    <textarea
                      rows={3}
                      readOnly={!isEditing}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border resize-none ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-start gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0 pt-2">Notlar</label>
                    <textarea
                      rows={3}
                      readOnly={!isEditing}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border resize-none ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-500 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Form Durumu</label>
                    <div className="flex-1 px-3 py-1.5 text-xs text-center rounded border border-gray-400 bg-[#E8E8E8] text-gray-800 font-medium">
                      {applicant.kvkkApproved ? "Onaylandı" : "Bekliyor"}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">CV</label>
                    <Button
                      variant="details"
                      size="sm"
                      fullWidth
                      onClick={() => alert(`${applicant.firstName}_${applicant.lastName}_CV.pdf indiriliyor...`)}
                    >
                      İndir
                    </Button>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Form</label>
                    <Button
                      variant="details"
                      size="sm"
                      fullWidth
                      onClick={() => alert(`KVKK ve İş Başvuru Formu (${applicant.kvkkApproved ? "Onaylı" : "Bekliyor"})`)}
                    >
                      Görüntüle
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "exams" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-black">Sınavlar</h2>
                {currentRole === "ADMIN" && (
                  <Button variant="primary" size="sm" onClick={() => router.push("/exams")}>
                    Sınav Yönetimine Git
                  </Button>
                )}
              </div>
              {candidateExams.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-5 px-4 py-2 text-xs font-bold text-black text-center">
                    <span>Giriş Tarihi</span>
                    <span>Adı</span>
                    <span>Türü</span>
                    <span>Başarı Yüzdesi</span>
                    <span></span>
                  </div>
                  {candidateExams.map((ex) => (
                    <div
                      key={ex.id}
                      className="grid grid-cols-5 items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 text-center shadow-2xs"
                    >
                      <span>{ex.completedAt || ex.assignedAt}</span>
                      <span className="font-medium truncate">{ex.examTitle}</span>
                      <span>{ex.examType === "INGILIZCE" ? "İngilizce" : ex.examType === "TEKNIK" ? "Teknik" : "Karakter"}</span>
                      <span className="font-semibold">{ex.score !== undefined ? `%${ex.score}` : "-"}</span>
                      <button
                        type="button"
                        onClick={() => router.push(`/exams/${ex.examId}`)}
                        className="text-ui-primary font-bold hover:underline cursor-pointer"
                      >
                        Detaylar
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6 text-center">Adaya henüz sınav atanmamış.</p>
              )}
            </div>
          )}

          {activeTab === "evaluations" && (
            <div className="space-y-5">
              <h2 className="text-sm font-bold text-black">Değerlendirmeler</h2>
              {applicant.evaluations.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 px-4 py-2 text-xs font-bold text-black text-center">
                    <span>Değerlendirme Tarihi</span>
                    <span>Adı</span>
                    <span>Değerlendiren</span>
                    <span>Puan</span>
                  </div>
                  {applicant.evaluations.map((ev) => (
                    <div
                      key={ev.id}
                      className="grid grid-cols-4 items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 text-center shadow-2xs"
                    >
                      <span>{ev.createdAt}</span>
                      <span className="font-medium">{ev.criteriaTitle}</span>
                      <span>{ev.evaluatedBy}</span>
                      <span className="font-bold text-ui-primary">{ev.score} / {ev.maxScore}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">Henüz değerlendirme yapılmamış.</p>
              )}

              <form onSubmit={handleAddEvaluation} className="bg-white rounded-lg p-4 space-y-3 border border-gray-200">
                <h3 className="text-xs font-bold text-black">Yeni Değerlendirme Ekle ({currentUser.name})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={selectedCriteria}
                    onChange={(e) => setSelectedCriteria(e.target.value)}
                    className="border border-gray-300 rounded px-3 py-1.5 text-xs bg-white"
                  >
                    {criteria.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title} (Max: {c.maxScore}p)
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold">Puan: {scoreInput}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={scoreInput}
                      onChange={(e) => setScoreInput(Number(e.target.value))}
                      className="flex-1 accent-ui-primary"
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  required
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Değerlendirme yorumu..."
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="save" size="sm">
                    Kaydet
                  </Button>
                </div>
              </form>
            </div>
          )}

          {activeTab === "meetings" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-black">Toplantılar</h2>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => router.push(currentRole === "TEKNIK_SORUMLU" ? "/tech-meetings" : "/meetings")}
                >
                  Toplantı Yönetimine Git
                </Button>
              </div>
              {candidateMeetings.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 px-4 py-2 text-xs font-bold text-black text-center">
                    <span>Toplantı Tarihi</span>
                    <span>Adı</span>
                    <span>Türü</span>
                    <span></span>
                  </div>
                  {candidateMeetings.map((m) => (
                    <div
                      key={m.id}
                      className="grid grid-cols-4 items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 text-center shadow-2xs"
                    >
                      <span>{m.scheduledDate} • {m.scheduledTime}</span>
                      <span className="font-medium">{m.notes || "Ön Görüşme"}</span>
                      <span>Mülakat</span>
                      <a
                        href={m.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-ui-primary font-bold hover:underline"
                      >
                        Detaylar
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6 text-center">Planlanmış toplantı bulunmuyor.</p>
              )}
            </div>
          )}

          {activeTab === "comments" && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-black">Yorumlar</h2>
              {applicant.evaluations.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-[120px_160px_1fr] px-4 py-2 text-xs font-bold text-black">
                    <span>Yorum Tarihi</span>
                    <span>Yorum Sahibi</span>
                    <span>Yorum</span>
                  </div>
                  {applicant.evaluations.map((ev) => (
                    <div
                      key={ev.id}
                      className="grid grid-cols-[120px_160px_1fr] items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 shadow-2xs"
                    >
                      <span>{ev.createdAt}</span>
                      <span className="font-medium">
                        {ev.evaluatorRole === "ADMIN" ? "Admin" : "Teknik Sorumlu"} ({ev.evaluatedBy})
                      </span>
                      <span>{ev.comment}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6 text-center">Henüz yorum bulunmuyor.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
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
