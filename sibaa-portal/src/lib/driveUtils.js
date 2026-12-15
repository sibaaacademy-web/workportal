export function parseGoogleDrivePreview(url = "") {
  const cleanUrl = String(url || "").trim();
  if (!cleanUrl) return { canEmbed: false, embedUrl: "", kind: "external" };

  const sheetsMatch = cleanUrl.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetsMatch) {
    return {
      canEmbed: true,
      embedUrl: `https://docs.google.com/spreadsheets/d/${sheetsMatch[1]}/preview`,
      kind: "Google Sheets",
    };
  }

  const docsMatch = cleanUrl.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch) {
    return {
      canEmbed: true,
      embedUrl: `https://docs.google.com/document/d/${docsMatch[1]}/preview`,
      kind: "Google Docs",
    };
  }

  const slidesMatch = cleanUrl.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (slidesMatch) {
    return {
      canEmbed: true,
      embedUrl: `https://docs.google.com/presentation/d/${slidesMatch[1]}/preview`,
      kind: "Google Slides",
    };
  }

  const folderMatch = cleanUrl.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) {
    return {
      canEmbed: true,
      embedUrl: `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`,
      kind: "Folder Google Drive",
    };
  }

  const fileMatch =
    cleanUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    cleanUrl.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return {
      canEmbed: true,
      embedUrl: `https://drive.google.com/file/d/${fileMatch[1]}/preview`,
      kind: "File Google Drive",
    };
  }

  return { canEmbed: false, embedUrl: cleanUrl, kind: "Tautan Eksternal" };
}
