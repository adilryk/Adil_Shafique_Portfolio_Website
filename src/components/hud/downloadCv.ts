import { CV_FILENAME, profile } from "@/data/profile";

/** Saves the CV from a command, where there is no link to click. */
export function downloadCv(): void {
  const link = document.createElement("a");
  link.href = profile.cvPath;
  link.download = CV_FILENAME;
  document.body.append(link);
  link.click();
  link.remove();
}
