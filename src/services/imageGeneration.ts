import {
  CharacterAnnotation,
  ImagePromptContext,
  ImageVariant,
  Page
} from "../types/models";

const base64ToBlob = (base64: string, mimeType: string) => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
};

export const generatePageImage = async (
  page: Page,
  variant: ImageVariant,
  globalImageDirection: string,
  promptContext: ImagePromptContext
) => {
  const response = await fetch("/api/generate-page-image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ page, variant, globalImageDirection, promptContext })
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(payload?.error ?? "Image generation request failed.");
  }

  const payload = (await response.json()) as {
    annotations?: CharacterAnnotation[];
    imageBase64: string;
    mimeType?: string;
  };

  return {
    annotations: Array.isArray(payload.annotations) ? payload.annotations : [],
    blob: base64ToBlob(payload.imageBase64, payload.mimeType ?? "image/png")
  };
};
