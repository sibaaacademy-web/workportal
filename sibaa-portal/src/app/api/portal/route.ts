import { NextRequest, NextResponse } from "next/server";
import { redis, isRedisConfigured, PORTAL_DATA_KEY } from "@/lib/redis";
import { DEFAULT_PORTAL_DATA } from "@/lib/defaultData";
import { getSessionRole } from "@/lib/auth";
import { PortalData } from "@/types/portal";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const role = getSessionRole();
  if (!role) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  if (!isRedisConfigured) {
    return NextResponse.json(
      {
        error:
          "Konfigurasi KV_REST_API_URL / KV_REST_API_TOKEN belum terbaca di server.",
      },
      { status: 500 }
    );
  }

  try {
    let data = await redis.get<PortalData>(PORTAL_DATA_KEY);

    if (!data || !Array.isArray(data.divisions)) {
      data = DEFAULT_PORTAL_DATA;
      await redis.set(PORTAL_DATA_KEY, data);
    }

    return NextResponse.json(
      { data, role },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Redis GET error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data dari Upstash Redis." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const role = getSessionRole();
  if (!role) {
    return NextResponse.json(
      { error: "Sesi habis atau tidak valid. Silakan login ulang." },
      { status: 401 }
    );
  }

  if (!isRedisConfigured) {
    return NextResponse.json(
      { error: "Database Redis belum dikonfigurasi." },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const action = body?.action as string;

    const currentData =
      (await redis.get<PortalData>(PORTAL_DATA_KEY)) || DEFAULT_PORTAL_DATA;

    const updatedData: PortalData = {
      divisions: [...(currentData.divisions || [])],
      links: [...(currentData.links || [])],
      logs: [...(currentData.logs || [])],
      reminders: [...(currentData.reminders || [])],
      lastUpdated: new Date().toISOString(),
    };

    const senderName = String(body?.senderName || (role === "admin" ? "Admin" : "Staf")).trim();
    const customNote = String(body?.note || "").trim();

    switch (action) {
      case "ADD_LINK": {
        const { title, url, divisionId, category, description } = body.payload;
        if (!title || !url || !divisionId) {
          return NextResponse.json(
            { error: "Judul, URL, dan Divisi wajib diisi." },
            { status: 400 }
          );
        }
        const now = new Date().toISOString();
        updatedData.links.unshift({
          id: `link-${Date.now()}`,
          title: String(title).trim(),
          url: String(url).trim(),
          divisionId: String(divisionId),
          category: category || "Lainnya",
          description: String(description || "").trim(),
          addedBy: senderName,
          createdAt: now,
          updatedAt: now,
        });
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message:
            customNote || `Menambahkan tautan baru "${String(title).trim()}"`,
          actionType: "add",
          timestamp: now,
        });
        break;
      }

      case "EDIT_LINK": {
        const { id, title, url, divisionId, category, description } = body.payload;
        const idx = updatedData.links.findIndex((l) => l.id === id);
        if (idx === -1) {
          return NextResponse.json(
            { error: "Tautan tidak ditemukan." },
            { status: 404 }
          );
        }
        const now = new Date().toISOString();
        updatedData.links[idx] = {
          ...updatedData.links[idx],
          title: String(title).trim(),
          url: String(url).trim(),
          divisionId: String(divisionId),
          category: category || updatedData.links[idx].category,
          description: String(description || "").trim(),
          updatedAt: now,
        };
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message:
            customNote || `Memperbarui tautan "${String(title).trim()}"`,
          actionType: "edit",
          timestamp: now,
        });
        break;
      }

      case "DELETE_LINK": {
        const { id } = body.payload;
        const target = updatedData.links.find((l) => l.id === id);
        if (!target) {
          return NextResponse.json(
            { error: "Tautan tidak ditemukan." },
            { status: 404 }
          );
        }
        updatedData.links = updatedData.links.filter((l) => l.id !== id);
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message: customNote || `Menghapus tautan "${target.title}"`,
          actionType: "delete",
          timestamp: new Date().toISOString(),
        });
        break;
      }

      // === MANAJEMEN DIVISI (KHUSUS ADMIN) ===
      case "ADD_DIVISION": {
        if (role !== "admin") {
          return NextResponse.json(
            { error: "Hanya Admin yang dapat menambah divisi." },
            { status: 403 }
          );
        }
        const { name, color, description } = body.payload;
        if (!name || !String(name).trim()) {
          return NextResponse.json(
            { error: "Nama divisi wajib diisi." },
            { status: 400 }
          );
        }
        const cleanName = String(name).trim();
        updatedData.divisions.push({
          id: `div-${Date.now()}`,
          name: cleanName,
          color: color || "#1D4ED8",
          description: String(description || "").trim(),
        });
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message: customNote || `Menambahkan divisi baru "${cleanName}"`,
          actionType: "division",
          timestamp: new Date().toISOString(),
        });
        break;
      }

      case "EDIT_DIVISION": {
        if (role !== "admin") {
          return NextResponse.json(
            { error: "Hanya Admin yang diizinkan mengedit nama divisi." },
            { status: 403 }
          );
        }
        const { id, name, color, description } = body.payload;
        const idx = updatedData.divisions.findIndex((d) => d.id === id);
        if (idx === -1) {
          return NextResponse.json(
            { error: "Divisi tidak ditemukan." },
            { status: 404 }
          );
        }
        const cleanName = String(name || "").trim();
        if (!cleanName) {
          return NextResponse.json(
            { error: "Nama divisi tidak boleh kosong." },
            { status: 400 }
          );
        }
        const oldName = updatedData.divisions[idx].name;
        updatedData.divisions[idx] = {
          ...updatedData.divisions[idx],
          name: cleanName,
          color: color || updatedData.divisions[idx].color,
          description:
            description !== undefined
              ? String(description).trim()
              : updatedData.divisions[idx].description,
        };
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message:
            customNote ||
            (oldName !== cleanName
              ? `Mengubah nama divisi "${oldName}" menjadi "${cleanName}"`
              : `Memperbarui detail divisi "${cleanName}"`),
          actionType: "division",
          timestamp: new Date().toISOString(),
        });
        break;
      }

      case "DELETE_DIVISION": {
        if (role !== "admin") {
          return NextResponse.json(
            { error: "Hanya Admin yang dapat menghapus divisi." },
            { status: 403 }
          );
        }
        const { id } = body.payload;
        if (updatedData.divisions.length <= 1) {
          return NextResponse.json(
            { error: "Minimal harus tersisa 1 divisi di portal." },
            { status: 400 }
          );
        }
        const targetDiv = updatedData.divisions.find((d) => d.id === id);
        if (!targetDiv) {
          return NextResponse.json(
            { error: "Divisi tidak ditemukan." },
            { status: 404 }
          );
        }
        const fallbackDivId = updatedData.divisions.find((d) => d.id !== id)!.id;
        updatedData.divisions = updatedData.divisions.filter((d) => d.id !== id);
        // Pindahkan link dari divisi yang dihapus ke divisi pertama yang tersisa agar tidak hilang
        updatedData.links = updatedData.links.map((link) =>
          link.divisionId === id ? { ...link, divisionId: fallbackDivId } : link
        );
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message:
            customNote ||
            `Menghapus divisi "${targetDiv.name}" (tautan dipindahkan otomatis)`,
          actionType: "division",
          timestamp: new Date().toISOString(),
        });
        break;
      }

      // === REMINDER & JADWAL ===
      case "ADD_REMINDER": {
        const { title, dueDate, divisionId, priority } = body.payload;
        if (!title || !dueDate) {
          return NextResponse.json(
            { error: "Judul pengingat dan tanggal tenggat wajib diisi." },
            { status: 400 }
          );
        }
        updatedData.reminders.unshift({
          id: `rem-${Date.now()}`,
          title: String(title).trim(),
          dueDate: String(dueDate),
          divisionId: divisionId || updatedData.divisions[0]?.id || "",
          priority: priority || "Sedang",
          completed: false,
          createdBy: senderName,
        });
        updatedData.logs.unshift({
          id: `log-${Date.now()}`,
          senderName,
          message:
            customNote || `Menambahkan pengingat "${String(title).trim()}"`,
          actionType: "reminder",
          timestamp: new Date().toISOString(),
        });
        break;
      }

      case "TOGGLE_REMINDER": {
        const { id } = body.payload;
        updatedData.reminders = updatedData.reminders.map((r) =>
          r.id === id ? { ...r, completed: !r.completed } : r
        );
        break;
      }

      case "DELETE_REMINDER": {
        const { id } = body.payload;
        updatedData.reminders = updatedData.reminders.filter((r) => r.id !== id);
        break;
      }

      // === BACKUP & RESTORE (KHUSUS ADMIN) ===
      case "RESTORE_BACKUP": {
        if (role !== "admin") {
          return NextResponse.json(
            { error: "Hanya Admin yang dapat memulihkan backup data." },
            { status: 403 }
          );
        }
        const restored = body.payload as PortalData;
        if (
          !restored ||
          !Array.isArray(restored.divisions) ||
          !Array.isArray(restored.links)
        ) {
          return NextResponse.json(
            { error: "Format file backup JSON tidak valid." },
            { status: 400 }
          );
        }
        updatedData.divisions = restored.divisions;
        updatedData.links = restored.links;
        updatedData.reminders = Array.isArray(restored.reminders)
          ? restored.reminders
          : [];
        updatedData.logs = [
          {
            id: `log-${Date.now()}`,
            senderName,
            message: "Memulihkan seluruh data portal dari file backup JSON.",
            actionType: "restore",
            timestamp: new Date().toISOString(),
          },
          ...(Array.isArray(restored.logs) ? restored.logs.slice(0, 49) : []),
        ];
        break;
      }

      default:
        return NextResponse.json(
          { error: "Aksi tidak dikenali." },
          { status: 400 }
        );
    }

    // Batasi log maksimal 60 entri terbaru agar hemat memori Redis
    updatedData.logs = updatedData.logs.slice(0, 60);

    // WAJIB await agar penulisan ke Upstash selesai sebelum serverless function berhenti
    await redis.set(PORTAL_DATA_KEY, updatedData);

    return NextResponse.json({ success: true, data: updatedData });
  } catch (error) {
    console.error("Redis POST error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan perubahan ke Upstash Redis." },
      { status: 500 }
    );
  }
}
