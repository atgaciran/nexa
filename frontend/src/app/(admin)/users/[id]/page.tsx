"use client";

import React, { useState, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";
import { RoleBadge } from "@/components/common/Badge";
import { Role } from "@/types";

function UserDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { users, applicants, currentUser, updateUser, deleteUser } = useAuth();

  const user = users.find((u) => u.id === resolvedParams.id);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [role, setRole] = useState<Role>(user?.role || "ADAY");
  const [title, setTitle] = useState(user?.title || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [address, setAddress] = useState(user?.address || "");
  const [bio, setBio] = useState(user?.bio || "");

  if (!user) {
    return (
      <div className="p-8 text-center bg-surface-panel rounded-xl max-w-xl mx-auto mt-8 space-y-4">
        <h2 className="text-lg font-bold text-black">Kullanıcı bulunamadı</h2>
        <Button variant="primary" size="sm" onClick={() => router.push("/users")}>
          ← Kullanıcı Listesine Dön
        </Button>
      </div>
    );
  }

  const isSelf = user.id === currentUser.id;
  const matchedApplicant = applicants.find(
    (a) => a.email.toLowerCase() === user.email.toLowerCase()
  );

  const handleStartEdit = () => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone || "");
    setRole(user.role);
    setTitle(user.title || "");
    setDepartment(user.department || "");
    setAddress(user.address || "");
    setBio(user.bio || "");
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!name.trim() || !email.trim()) return;
    updateUser(user.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      title: title.trim(),
      department: department.trim(),
      address: address.trim(),
      bio: bio.trim(),
    });
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (isSelf) return;
    if (confirm(`"${user.name}" kullanıcısını silmek istediğinize emin misiniz?`)) {
      deleteUser(user.id);
      router.push("/users");
    }
  };

  const initials = user.name
    .trim()
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="max-w-5xl mx-auto pt-2 pb-10 space-y-5">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/users")}
            className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-black">Kullanıcı Detayları</h1>
          <RoleBadge role={user.role} />
          {isSelf && (
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-blue-50 text-ui-primary border border-ui-outline-border">
              Aktif Oturum
            </span>
          )}
        </div>

        {matchedApplicant && (
          <Button
            variant="details"
            size="sm"
            onClick={() => router.push(`/candidate/${matchedApplicant.id}`)}
          >
            Aday Başvuru Detayına Git →
          </Button>
        )}
      </div>

      {/* Ana Detay Paneli */}
      <div className="bg-surface-panel rounded-xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-black">Genel Bilgiler</h2>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Button variant="save" size="sm" onClick={handleSave}>
                  Kaydet
                </Button>
                <Button variant="cancel" size="sm" onClick={() => setIsEditing(false)}>
                  İptal
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={handleStartEdit}>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  <span>Düzenle</span>
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isSelf}
                  title={isSelf ? "Aktif oturum açtığınız kullanıcıyı silemezsiniz" : "Kullanıcıyı sil"}
                  onClick={handleDelete}
                >
                  Sil
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-6 items-start">
          {/* Avatar Kartı */}
          <div className="w-[140px] h-[165px] bg-ui-cancel rounded flex flex-col items-center justify-center select-none mx-auto md:mx-0">
            <div className="w-16 h-16 rounded-full bg-ui-primary text-white flex items-center justify-center text-2xl font-bold mb-2">
              {initials}
            </div>
            <span className="text-xs text-gray-700 font-semibold">Kullanıcı</span>
            <span className="text-[10px] text-gray-500 mt-0.5">{user.createdAt}</span>
          </div>

          {/* 2 Kolonlu Bilgi Alanları */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            <div className="flex items-center gap-3">
              <label className="w-24 text-xs font-bold text-black shrink-0">Ad Soyad</label>
              <input
                type="text"
                readOnly={!isEditing}
                value={isEditing ? name : user.name}
                onChange={(e) => setName(e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                  isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                }`}
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="w-24 text-xs font-bold text-black shrink-0">Rol</label>
              {isEditing ? (
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="flex-1 px-3 py-1.5 text-xs rounded border bg-white border-ui-primary text-gray-900"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="TEKNIK_SORUMLU">Teknik Sorumlu</option>
                  <option value="ADAY">Aday</option>
                </select>
              ) : (
                <div className="flex-1 px-3 py-1.5 text-xs rounded border bg-[#E8E8E8] border-gray-400 text-gray-800 font-medium">
                  {user.role === "ADMIN"
                    ? "Admin"
                    : user.role === "TEKNIK_SORUMLU"
                    ? "Teknik Sorumlu"
                    : "Aday"}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <label className="w-24 text-xs font-bold text-black shrink-0">E-posta</label>
              <input
                type="email"
                readOnly={!isEditing}
                value={isEditing ? email : user.email}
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
                value={isEditing ? phone : user.phone || "-"}
                onChange={(e) => setPhone(e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                  isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                }`}
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="w-24 text-xs font-bold text-black shrink-0">Ünvan</label>
              <input
                type="text"
                readOnly={!isEditing}
                value={isEditing ? title : user.title || "-"}
                onChange={(e) => setTitle(e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                  isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                }`}
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="w-24 text-xs font-bold text-black shrink-0">Departman</label>
              <input
                type="text"
                readOnly={!isEditing}
                value={isEditing ? department : user.department || "-"}
                onChange={(e) => setDepartment(e.target.value)}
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
                value={isEditing ? address : user.address || "-"}
                onChange={(e) => setAddress(e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs rounded border resize-none ${
                  isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                }`}
              />
            </div>

            <div className="flex items-start gap-3">
              <label className="w-24 text-xs font-bold text-black shrink-0 pt-2">Hakkında</label>
              <textarea
                rows={3}
                readOnly={!isEditing}
                value={isEditing ? bio : user.bio || "-"}
                onChange={(e) => setBio(e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs rounded border resize-none ${
                  isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                }`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <UserDetailContent params={params} />
    </Suspense>
  );
}
